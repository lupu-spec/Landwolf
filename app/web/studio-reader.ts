/** Local document extraction. Never render embedded HTML, macros or external relationships. */
import { Unzip, UnzipInflate, strFromU8 } from "fflate";

const limit = 500000;
const oversize = "This document is too large. Attach a smaller excerpt.";
const invalid =
  "This file is damaged, encrypted or unsupported. Try a text export.";
const cache = new WeakMap<File, string>();

async function pdfText(bytes: Uint8Array<ArrayBuffer>) {
  const modulePath = "/assets/pdf.min.mjs";
  const pdf: typeof import("pdfjs-dist") = await import(modulePath);
  pdf.GlobalWorkerOptions.workerSrc = "/assets/pdf.worker.min.mjs";
  const task = pdf.getDocument({
    data: bytes,
    useWorkerFetch: false,
    useWasm: false,
    disableFontFace: true,
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
    enableXfa: false,
    maxImageSize: 0,
  });
  const timer = setTimeout(() => void task.destroy(), 45000);
  try {
    const doc = await task.promise;
    if (doc.numPages > 200) throw new Error(oversize);
    const pages: string[] = [];
    let n = 0;
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const text = await page.getTextContent();
      let value = "";
      for (const part of text.items) {
        if ("str" in part) value += part.str + (part.hasEOL ? "\n" : " ");
        if (n + value.length > limit) throw new Error(oversize);
      }
      page.cleanup();
      n += value.length;
      pages.push(value.trim());
    }
    if (!pages.some(Boolean))
      throw new Error(
        "No selectable PDF text. Attach a page image to a vision model or use OCR first.",
      );
    return pages
      .map((s, i) => "[Page " + (i + 1) + "]\n" + (s || "(No selectable text)"))
      .join("\n\n");
  } catch (e) {
    if (
      e instanceof Error &&
      (e.message === oversize || e.message.startsWith("No selectable"))
    )
      throw e;
    throw new Error(
      "Could not read this PDF. Try a smaller, unlocked file with selectable text.",
      { cause: e },
    );
  } finally {
    clearTimeout(timer);
    await task.destroy();
  }
}

// Enforce actual inflated bytes, not just sizes reported by the ZIP directory.
function parts(bytes: Uint8Array, wanted: RegExp) {
  const out = new Map<string, XMLDocument>();
  let size = 0,
    count = 0;
  const reader = new Unzip((file) => {
    if (++count > 3000 || out.size > 220) throw new Error(oversize);
    if (!wanted.test(file.name)) return;
    const chunks: Uint8Array[] = [];
    let total = 0;
    file.ondata = (err, block, last) => {
      if (err) throw new Error(invalid);
      size += block.byteLength;
      total += block.byteLength;
      if (size > 12000000 || total > 6000000) throw new Error(oversize);
      chunks.push(block);
      if (last) {
        const data = new Uint8Array(total);
        let pos = 0;
        for (const chunk of chunks) {
          data.set(chunk, pos);
          pos += chunk.length;
        }
        const text = strFromU8(data);
        if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error(invalid);
        const doc = new DOMParser().parseFromString(text, "application/xml");
        if (doc.querySelector("parsererror")) throw new Error(invalid);
        out.set(file.name, doc);
      }
    };
    file.start();
  });
  reader.register(UnzipInflate);
  for (let i = 0; i < bytes.length; i += 4096)
    reader.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
  return out;
}

function nodes(root: Document | Element, name: string) {
  return Array.from(root.getElementsByTagNameNS("*", name));
}
function textRuns(root: Element) {
  return nodes(root, "t")
    .map((t) => t.textContent || "")
    .join("");
}
function sheet(doc: Document, shared: string[]) {
  const lines: string[] = [];
  let size = 0;
  for (const row of nodes(doc, "row")) {
    const cells: string[] = [];
    for (const cell of nodes(row, "c")) {
      const col = cell.getAttribute("r")?.match(/^[A-Z]{1,3}/)?.[0];
      let number = 0;
      for (const c of col || "") number = number * 26 + c.charCodeAt(0) - 64;
      if (number > 16384) throw new Error(oversize);
      const type = cell.getAttribute("t"),
        value = nodes(cell, "v")[0]?.textContent || "";
      const result =
        type === "s"
          ? shared[Number(value)] || ""
          : type === "inlineStr"
            ? textRuns(cell)
            : value;
      size += result.length + 1;
      if (size > limit) throw new Error(oversize);
      cells[number ? number - 1 : cells.length] = result;
    }
    const line = cells.join("\t");
    size += Math.max(0, line.length - cells.filter(Boolean).join("").length);
    if (size > limit) throw new Error(oversize);
    if (line.trim()) lines.push(line);
  }
  return lines.join("\n");
}

function office(bytes: Uint8Array, ext: string) {
  const word = ext === "docx",
    slides = ext === "pptx",
    book = ext === "xlsx";
  const xml = parts(
    bytes,
    word
      ? /^word\/document\.xml$/
      : slides
        ? /^ppt\/slides\/slide\d+\.xml$/
        : book
          ? /^xl\/(?:sharedStrings|workbook|worksheets\/sheet\d+)\.xml$/
          : /^content\.xml$/,
  );
  const shared = xml.get("xl/sharedStrings.xml"),
    workbook = xml.get("xl/workbook.xml");
  const strings = shared ? nodes(shared, "si").map(textRuns) : [];
  const names = workbook
    ? nodes(workbook, "sheet").map((s) => s.getAttribute("name"))
    : [];
  const sections: string[] = [];
  let size = 0;
  for (const key of Array.from(xml.keys()).sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true }),
  )) {
    if (book && !key.startsWith("xl/worksheets/")) continue;
    const doc = xml.get(key)!;
    const text = book
      ? sheet(doc, strings)
      : nodes(doc, "p")
          .map((p) => (word || slides ? textRuns(p) : p.textContent || ""))
          .join("\n");
    size += text.length;
    if (size > limit) throw new Error(oversize);
    const i = sections.length;
    const label = book
      ? "[Sheet " + (i + 1) + (names[i] ? " · " + names[i] : "") + "]\n"
      : slides
        ? "[Slide " + (i + 1) + "]\n"
        : "";
    sections.push(label + text);
  }
  return sections.join("\n\n");
}

export async function readText(file: File): Promise<string> {
  const saved = cache.get(file);
  if (saved !== undefined) return saved;
  if (file.size > 20000000) throw new Error(oversize);
  const ext = file.name.toLowerCase().split(".").pop() || "";
  const bytes = new Uint8Array(await file.arrayBuffer());
  let value: string;
  if (ext === "pdf" || file.type === "application/pdf")
    value = await pdfText(bytes);
  else if (["docx", "xlsx", "pptx", "odt", "odp", "ods"].includes(ext)) {
    try {
      value = office(bytes, ext);
    } catch (e) {
      throw new Error(
        e instanceof Error && e.message === oversize ? oversize : invalid,
        { cause: e },
      );
    }
  } else {
    if (file.size > 2000000) throw new Error(oversize);
    value = new TextDecoder().decode(bytes);
    if (value.includes("\ufffd") || value.includes(String.fromCharCode(0)))
      throw new Error(
        "Use a PDF, DOCX, XLSX, PPTX, OpenDocument or UTF-8 text file.",
      );
  }
  if (!value.trim())
    throw new Error("No readable text found. Choose a different document.");
  if (value.length > limit) throw new Error(oversize);
  cache.set(file, value);
  return value;
}
