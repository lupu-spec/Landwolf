import { strToU8, zipSync } from "fflate";
import { element as el } from "./dom";
import { markdown } from "./studio-markdown";
import {
  actions,
  button,
  content,
  copy,
  dialog,
  download,
  error,
  info,
  openDialog,
  tabs,
} from "./studio-ui";
import { readText } from "./studio-reader";

const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const types = "http://schemas.openxmlformats.org/package/2006/content-types";
const rel = "http://schemas.openxmlformats.org/package/2006/relationships";
const docxType =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const preamble = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function documentFile(value: string) {
  const body = value
    .split(/\r?\n/)
    .map((line) => {
      const heading = /^#{1,6} /.test(line);
      const text = line
        .replace(/^#{1,6} /, "")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/[\p{Cc}\p{Cs}]/gu, " ")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      const style = heading ? '<w:rPr><w:b/><w:sz w:val="32"/></w:rPr>' : "";
      return (
        "<w:p><w:r>" +
        style +
        '<w:t xml:space="preserve">' +
        text +
        "</w:t></w:r></w:p>"
      );
    })
    .join("");
  const zip = zipSync({
    "[Content_Types].xml": strToU8(
      preamble +
        '<Types xmlns="' +
        types +
        '"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="' +
        docxType +
        '.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      preamble +
        '<Relationships xmlns="' +
        rel +
        '"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      preamble +
        '<w:document xmlns:w="' +
        word +
        '"><w:body>' +
        body +
        "<w:sectPr/></w:body></w:document>",
    ),
  });
  return new Blob([new Uint8Array(zip)], { type: docxType });
}
const drafts: File[] = [];
export function clearDocuments() {
  drafts.length = 0;
}
export function mediaFile(f: File) {
  return f.type.startsWith("image/") || f.type.startsWith("video/");
}
export function fileSize(file: File) {
  return file.size < 1000000
    ? Math.max(1, Math.ceil(file.size / 1000)) + " KB"
    : (file.size / 1000000).toFixed(1) + " MB";
}
export function editor(
  title: string,
  initial: string,
  attach: (file: File) => boolean,
  original?: File,
  replace = false,
) {
  openDialog("Document");
  const root = el("section", "editor"),
    name = el("input"),
    body = el("textarea"),
    preview = el("div", "paper"),
    count = el("small");
  name.value = title.replace(/\.[^.]+$/, "").slice(0, 80);
  preview.tabIndex = 0;
  preview.setAttribute("role", "region");
  preview.ariaLabel = "Document preview";
  name.maxLength = 80;
  name.ariaLabel = "Document name";
  body.value = initial;
  body.ariaLabel = "Document text";
  body.spellcheck = true;
  const filename = () =>
    name.value.trim().replace(/[^\p{L}\p{N} _.()-]+/gu, "-") || "LandWolf";
  function stats() {
    const s = body.value;
    count.textContent =
      (s.match(/\S+/g)?.length || 0).toLocaleString() +
      " words · " +
      s.length.toLocaleString() +
      " characters";
  }
  stats();
  body.oninput = stats;
  const top = el("div", "editor-head");
  function switchView(view: string) {
    top.replaceChildren(tabs(["Edit", "Preview"], view, switchView), count);
    body.hidden = view !== "Edit";
    preview.hidden = !body.hidden;
    if (body.hidden) preview.replaceChildren(markdown(body.value));
  }
  switchView(initial ? "Preview" : "Edit");
  const format = el("select");
  format.ariaLabel = "Save format";
  for (const [v, label] of [
    ["docx", "Word (.docx)"],
    ["pdf", "Print / PDF"],
    ["md", "Markdown"],
    ["txt", "Plain text"],
    ["tab", "Keep in this tab"],
  ] as const)
    format.add(new Option(label, v));
  function save() {
    const text = body.value;
    if (!text.trim()) return info("Write some text first.");
    const base = filename();
    if (format.value === "tab") {
      if (text.length > 500000)
        return info("Keep drafts under 500,000 characters.");
      const index = original ? drafts.indexOf(original) : -1;
      if (index < 0 && drafts.length >= 20)
        return info("Remove a tab draft first. You can keep up to 20.");
      const draft = new File([text], base + ".md", { type: "text/markdown" });
      if (index >= 0) drafts.splice(index, 1, draft);
      else drafts.unshift(draft);
      original = draft;
      info("Saved to Documents in this tab until you leave.");
      return;
    }
    if (format.value === "pdf") {
      switchView("Preview");
      window.print();
    } else if (format.value === "docx")
      download(base + ".docx", documentFile(text));
    else download(base + "." + format.value, text);
  }
  const add = button(
    replace ? "Replace attachment" : "Attach to chat",
    () => {
      if (!body.value.trim() || body.value.length > 500000)
        return info("Attach between 1 and 500,000 characters.");
      const file = new File([body.value], filename() + ".md", {
        type: "text/markdown",
      });
      if (attach(file)) dialog.close();
    },
    "primary",
  );
  const tools = actions(
    format,
    button("Save", save, "subtle"),
    button("Copy", () => copy(body.value)),
    add,
  );
  const source = original;
  if (source)
    tools.append(button("Original", () => download(source.name, source)));
  root.append(name, top, body, preview, tools);
  if (original)
    root.append(
      el(
        "small",
        "",
        replace
          ? "Replacing sends only the edited text as Markdown. Your original file stays on your device."
          : "Only extracted text is attached. Check tables, dates and skipped images before sending.",
      ),
    );
  content.append(root);
  if (!initial) body.focus();
}
export async function review(
  file: File,
  attach: (file: File) => boolean,
  replace = false,
) {
  openDialog(file.name);
  if (mediaFile(file)) {
    const preview = file.type.startsWith("image/") ? el("img") : el("video");
    if (preview instanceof HTMLVideoElement) preview.controls = true;
    else preview.alt = file.name;
    preview.className = "file-preview";
    const url = URL.createObjectURL(file);
    dialog.addEventListener("close", () => URL.revokeObjectURL(url), {
      once: true,
    });
    preview.src = url;
    content.append(
      preview,
      button("Download original", () => download(file.name, file)),
    );
    return;
  }
  const notice = el("small", "", "Reading the document in this tab…");
  content.append(notice);
  try {
    const value = await readText(file);
    if (dialog.open && notice.isConnected)
      editor(file.name, value, attach, file, replace);
  } catch (e) {
    if (dialog.open && notice.isConnected) {
      notice.remove();
      error(e);
    }
  }
}

export function documents(
  files: File[],
  attach: (file: File) => boolean,
  choose: () => void,
  pending: File[],
  replace: (f: File, original: File) => boolean,
) {
  openDialog("Documents");
  content.append(
    actions(
      button("New document", () => editor("Untitled", "", attach), "primary"),
      button("Add files", choose, "subtle"),
    ),
    el(
      "small",
      "",
      "Drop files on the chat or paste from the clipboard. PDF, Word, Excel, PowerPoint, OpenDocument, CSV, text and source files are read in this tab. Up to 10 files and 20 MB per message.",
    ),
  );
  if (drafts.length) {
    const saved = el("div", "document-list");
    for (const f of drafts) {
      const row = el("div");
      const remove = button("×", () => {
        drafts.splice(drafts.indexOf(f), 1);
        documents(files, attach, choose, pending, replace);
      });
      remove.ariaLabel = "Delete tab draft " + f.name;
      row.append(
        button(f.name, () => review(f, attach)),
        button(
          "Attach",
          () => {
            if (attach(f)) dialog.close();
          },
          "subtle",
        ),
        remove,
      );
      saved.append(row);
    }
    content.append(el("h3", "", "Drafts in this tab"), saved);
  }
  const list = el("div", "document-list");
  for (const f of new Set(files)) {
    const row = el("div");
    const open = button(f.name, () =>
      pending.includes(f)
        ? review(f, (edited) => replace(edited, f), true)
        : review(f, attach),
    );
    open.append(el("small", "", fileSize(f)));
    row.append(
      open,
      pending.includes(f)
        ? el("small", "", "Attached")
        : button(
            "Attach",
            () => {
              if (attach(f)) dialog.close();
            },
            "subtle",
          ),
    );
    list.append(row);
  }
  if (list.childElementCount)
    content.append(el("h3", "", "Files in this chat"), list);
}
