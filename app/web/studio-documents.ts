import { strToU8, zipSync } from "fflate";
import { element as el } from "./dom";
import { Pane } from "./studio-pane";
import type { Work } from "./studio-store";
import { markdown } from "./studio-markdown";
import {
  actions,
  button,
  content,
  copy,
  dialog,
  download,
  error,
  info as dialogInfo,
  icon,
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
export type Revision = { id: number; name: string; text: string };

export function replacement(value: string) {
  const raw = value.trim();
  const wrapped = raw.match(
    /^```(?:document|markdown|md)\r?\n([\s\S]+)\r?\n```$/i,
  );
  const result = wrapped
    ? wrapped[1]
    : /^#{1,3} [^\n]+\n+\S/.test(raw)
      ? raw
      : "";
  return result?.trim() && result.length <= 500000 ? result : "";
}

type EditorTarget = {
  revise: () => void;
  host: HTMLElement;
  note: (text: string) => void;
  done: () => void;
};
export function editor(
  title: string,
  initial: string,
  attach: (file: File) => boolean,
  original?: File,
  replace = false,
  target?: EditorTarget,
) {
  const info = target?.note || dialogInfo;
  if (!target) openDialog("Document");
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
    ["tab", "Keep in Documents"],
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
        return info("Remove a document draft first. You can keep up to 20.");
      const draft = new File([text], base + ".md", { type: "text/markdown" });
      if (index >= 0) drafts.splice(index, 1, draft);
      else drafts.unshift(draft);
      original = draft;
      if (target) {
        name.defaultValue = name.value;
        body.defaultValue = body.value;
      }
      info("Saved to Documents.");
      return;
    }
    if (format.value === "pdf") {
      switchView("Preview");
      root.ownerDocument.defaultView?.print();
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
      if (attach(file)) {
        if (target) target.done();
        else dialog.close();
      } else if (target)
        info("Finish the reply or check the attachment limits.");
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
  (target?.host || content).append(root);
  if (!initial) body.focus();
  let previous: string | undefined;
  function replaceText(text: string) {
    body.value = text;
    stats();
    switchView("Preview");
  }
  const undo = button("Undo", () => {
    if (previous === undefined) return;
    replaceText(previous);
    resetUndo();
    info("Previous document restored.");
  });
  function resetUndo() {
    previous = undefined;
    undo.hidden = true;
  }
  resetUndo();
  if (target)
    tools.append(button("Revise with chat", target.revise, "subtle"), undo);
  return {
    snapshot: () => ({
      name: filename(),
      text: body.value,
      editing: !body.hidden,
      draftIndex: original ? drafts.indexOf(original) : -1,
    }),
    edit: () => switchView("Edit"),
    resetUndo,
    apply(text: string) {
      previous = body.value;
      replaceText(text);
      undo.hidden = false;
    },
  };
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

type FileSet = {
  pending: File[];
  sent: File[];
  replies: File[];
};
export function filesPane(
  check: () => void,
  files: () => FileSet,
  attach: (list: File[], original?: File) => boolean,
  targetDocument: (revision?: Revision) => void,
  save: () => void,
) {
  const pane = new Pane("Files", check);
  const body = pane.body;
  for (const event of ["click", "input", "paneopen", "paneclose"])
    pane.node.addEventListener(event, () => queueMicrotask(save));
  const input = el("input");
  input.type = "file";
  input.multiple = true;
  input.hidden = true;
  let opened: ReturnType<typeof editor> | undefined;
  let serial = 0;
  function snapshot() {
    if (opened) return { id: serial, ...opened.snapshot() };
  }
  function canLeave() {
    const text = body.querySelector("textarea"),
      title = body.querySelector("input");
    return (
      !text ||
      (text.value === text.defaultValue &&
        title?.value === title?.defaultValue) ||
      body.ownerDocument.defaultView?.confirm(
        "Return to Files and discard unsaved edits?",
      )
    );
  }
  function closeRevision() {
    serial++;
    opened?.resetUndo();
    targetDocument();
  }
  pane.node.addEventListener("paneclose", closeRevision);
  let active = false;
  let objectURL = "";
  let current: File | undefined;
  const tell = (s: string) => {
    pane.note.textContent = s;
  };
  const add = (items: File[], original?: File) => {
    if (attach(items, original)) {
      tell("Attached to the chat draft.");
      return true;
    }
    tell("Finish the reply or check the limit of 10 files and 20 MB.");
    return false;
  };
  input.onchange = () => {
    if (input.files?.length) add(Array.from(input.files));
    input.value = "";
  };
  pane.node.append(input);
  pane.node.ondragover = (e) => {
    if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
  };
  pane.node.ondrop = (e) => {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault();
    e.stopPropagation();
    add(Array.from(e.dataTransfer.files));
  };
  function clear() {
    closeRevision();
    opened = undefined;
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = "";
    current = undefined;
    body.replaceChildren();
  }
  function list() {
    clear();
    active = false;
    const set = files();
    const create = button("New document", () => openFile(), "subtle");
    const upload = button("Add files", () => input.click(), "primary");
    upload.prepend(icon("plus"));
    body.append(actions(upload, create));
    const group = (label: string, items: File[], pending = false) => {
      if (!items.length) return;
      const section = el("div", "pane-files");
      section.append(el("h3", "", label));
      for (const file of items) {
        const row = el("div", "pane-file");
        const open = button("", () => openFile(file, pending));
        const details = el("span", "pane-filename");
        details.append(
          el("span", "", file.name),
          el("small", "", fileSize(file)),
        );
        open.append(icon("file"), details);
        open.title = file.name;
        row.append(open);
        if (!pending) row.append(button("Attach", () => add([file]), "mini"));
        if (items === drafts) {
          const remove = button("×", () => {
            const index = drafts.indexOf(file);
            if (index >= 0) drafts.splice(index, 1);
            list();
          });
          remove.ariaLabel = "Delete document draft " + file.name;
          row.append(remove);
        }
        section.append(row);
      }
      body.append(section);
    };
    group("Attached", set.pending, true);
    group("Documents", drafts);
    group("Files in this chat", set.sent);
    group("Replies", set.replies);
    if (!body.querySelector(".pane-files")) {
      const empty = el("div", "browse-empty");
      empty.append(
        icon("file"),
        el("h3", "", "Drop files here"),
        el(
          "p",
          "",
          "Read a PDF, edit a document or start a new draft beside your chat.",
        ),
      );
      body.append(empty);
    }
    body.append(
      el(
        "small",
        "file-help",
        "PDF, Word, Excel, PowerPoint, OpenDocument, CSV, text and code. Up to 10 files and 20 MB per message. Download drafts before signing out.",
      ),
    );
  }
  async function openFile(
    file?: File,
    replace = false,
    restored?: Work["editor"],
  ) {
    clear();
    active = true;
    current = file;
    tell("");
    const back = button(
      "← All files",
      () => {
        if (canLeave()) list();
      },
      "file-back",
    );
    body.append(back);
    if (file && mediaFile(file)) {
      objectURL = URL.createObjectURL(file);
      const media = file.type.startsWith("video/") ? el("video") : el("img");
      if (media instanceof HTMLVideoElement) media.controls = true;
      else media.alt = file.name;
      media.className = "file-preview";
      media.src = objectURL;
      body.append(
        el("h3", "", file.name),
        media,
        button("Download original", () => download(file.name, file), "subtle"),
      );
      return;
    }
    try {
      const notice = el("small", "", "Reading in this tab…");
      body.append(notice);
      const value = restored?.text ?? (file ? await readText(file) : "");
      if (!body.contains(notice)) return;
      notice.remove();
      opened = editor(
        restored ? restored.name + ".md" : file?.name || "Untitled",
        value,
        (f) => add([f], replace ? file : undefined),
        file,
        replace,
        {
          host: body,
          revise: () => {
            if (!opened?.snapshot().text.trim())
              return tell("Write some text first.");
            if (
              matchMedia("(max-width:879px)").matches &&
              pane.node.ownerDocument === document
            )
              pane.hide(false);
            targetDocument(snapshot());
          },
          note: tell,
          done: () => {
            list();
            tell("Attached to the chat draft.");
          },
        },
      );
      if (restored?.editing) opened.edit();
      const input = body.querySelector("input")!;
      input.defaultValue = input.value;
      const textarea = body.querySelector("textarea")!;
      textarea.defaultValue = restored ? "" : textarea.value;
      save();
    } catch (e) {
      if (current === file) {
        body.querySelector("small")?.remove();
        tell(e instanceof Error ? e.message : "Could not read this file.");
      }
    }
  }
  pane.node.addEventListener("paneopen", () => {
    if (!active) list();
  });
  return {
    state() {
      return {
        drafts: [...drafts],
        editor: opened?.snapshot(),
        visible: !pane.node.hidden,
      };
    },
    async restore(work: Work) {
      drafts.splice(0, drafts.length, ...work.drafts);
      if (work.editor)
        await openFile(drafts[work.editor.draftIndex], false, work.editor);
      if (work.pane === "files") pane.show();
    },
    response(text: string) {
      if (active && !canLeave()) return;
      pane.show();
      void openFile(new File([text], "Response.md", { type: "text/markdown" }));
    },
    snapshot,
    visible: () => !pane.node.hidden && !!opened,
    apply(original: Revision, text: string) {
      const now = snapshot();
      if (
        !opened ||
        !now ||
        now.id !== original.id ||
        now.name !== original.name ||
        now.text !== original.text
      )
        return false;
      opened.apply(text);
      pane.show();
      tell("Revision applied. Undo restores your previous text.");
      return true;
    },
    show() {
      pane.show();
    },
    update(reset = false) {
      if (reset) targetDocument();
      if (reset && active && current && !drafts.includes(current)) {
        const text = body.querySelector("textarea");
        if (text && text.value !== text.defaultValue) {
          tell("Chat changed. Attach will use the current chat.");
          return;
        }
        clear();
        active = false;
      }
      if (!active && !pane.node.hidden) list();
    },
    clear() {
      clear();
      pane.destroy();
    },
  };
}
