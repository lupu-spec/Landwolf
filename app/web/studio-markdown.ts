/** Construct inert DOM from a small Markdown allowlist. Never inject model HTML. */
import { marked, type Token, type Tokens } from "marked";
import { spreadsheet } from "./studio-sheets";
import { element as el } from "./dom";
import { button, copy, download, link } from "./studio-ui";

export type Source = {
  title: string;
  url: string;
  date: string;
  snippet: string;
};
export function references(sources: Source[] = []) {
  return sources.length
    ? "\n\n### Sources\n\n" +
        sources
          .map((s, i) => "[" + (i + 1) + "] " + s.title + " — " + s.url)
          .join("\n")
    : "";
}

function safeURL(url: string) {
  try {
    const u = new URL(url);
    if (["https:", "http:"].includes(u.protocol) && !u.username && !u.password)
      return u.href;
  } catch {
    /* Only absolute public web links. */
  }
  return "";
}
function text(parent: HTMLElement, body: string, sources: Source[]) {
  for (const piece of body.split(/(\[\d{1,2}\])/g)) {
    const found = piece.match(/^\[(\d+)\]$/);
    const source = found ? sources[Number(found[1]) - 1] : undefined;
    const href = source ? safeURL(source.url) : "";
    if (source && href) {
      const a = link(piece, href);
      a.className = "citation";
      a.title = source.title;
      a.ariaLabel = "Source " + piece + " " + source.title;
      parent.append(a);
    } else parent.append(piece);
  }
}
function table(
  node: HTMLElement,
  token: Tokens.Table,
  sources: Source[],
  depth: number,
) {
  const scroll = el("div", "table-scroll"),
    table = el("table");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.ariaLabel = "Response table";
  for (const [i, row] of [token.header, ...token.rows].entries()) {
    const tr = el("tr");
    for (const item of row) {
      const td = el(i ? "td" : "th");
      render(td, item.tokens, sources, depth + 1);
      tr.append(td);
    }
    table.append(tr);
  }
  scroll.append(table);
  const rows = [token.header, ...token.rows].map((row) =>
    row.map((c) => c.text),
  );
  const csv = rows
    .map((row) =>
      row
        .map((v) => {
          const safe = /^\s*[=+@-]/.test(v) ? "'" + v : v;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  node.append(
    scroll,
    button(
      "Save Excel",
      () => download("table.xlsx", spreadsheet(rows)),
      "mini",
    ),
    button("Save CSV", () => download("table.csv", csv), "mini"),
  );
}

function render(
  parent: HTMLElement,
  tokens: Token[],
  sources: Source[],
  depth = 0,
) {
  if (depth > 22) throw new Error("Nested markup");
  for (const t of tokens) {
    switch (t.type) {
      case "space":
        break;
      case "br":
        parent.append(el("br"));
        break;
      case "hr":
        parent.append(el("hr"));
        break;
      case "code": {
        const pre = el("pre", "", t.text);
        const ext =
          String(t.lang || "txt").match(/^[a-z0-9]{1,12}$/i)?.[0] || "txt";
        parent.append(
          pre,
          button("Copy code", () => copy(t.text), "mini"),
          button("Save code", () => download("snippet." + ext, t.text), "mini"),
        );
        break;
      }
      case "codespan":
        parent.append(el("code", "", t.text));
        break;
      case "link": {
        const href = safeURL(t.href);
        if (href) {
          const a = link(t.text, href);
          a.title = href;
          parent.append(a);
        } else parent.append(t.text);
        break;
      }
      case "list": {
        const list = el(t.ordered ? "ol" : "ul");
        for (const item of t.items) {
          const li = el("li");
          if (item.task) li.append(item.checked ? "☑ " : "☐ ");
          render(li, item.tokens, sources, depth + 1);
          list.append(li);
        }
        parent.append(list);
        break;
      }
      case "table":
        table(parent, t as Tokens.Table, sources, depth);
        break;
      case "paragraph":
      case "heading":
      case "blockquote":
      case "strong":
      case "em":
      case "del": {
        const tag =
          t.type === "heading"
            ? t.depth === 1
              ? "h2"
              : "h3"
            : t.type === "paragraph"
              ? "p"
              : t.type;
        const child = el(tag);
        render(child, t.tokens || [], sources, depth + 1);
        parent.append(child);
        break;
      }
      case "text":
        if (t.tokens) render(parent, t.tokens, sources, depth + 1);
        else text(parent, t.text, sources);
        break;
      default:
        parent.append(t.raw);
    }
  }
}
export function markdown(value: string, sources: Source[] = []) {
  const root = el("div", "rich");
  if (value.length > 180000) {
    root.textContent = value;
    root.classList.add("plain");
    return root;
  }
  try {
    render(root, marked.lexer(value, { gfm: true, breaks: true }), sources);
  } catch {
    root.textContent = value;
    root.classList.add("plain");
  }
  return root;
}
export function sourceList(
  sources: Source[],
  query: string,
  preview: (s: Source) => void,
) {
  const list = el("details", "sources");
  list.append(
    el(
      "summary",
      "",
      sources.length +
        (sources.length === 1 ? " source · " : " sources · ") +
        query,
    ),
  );
  for (const [i, s] of sources.entries()) {
    const href = safeURL(s.url);
    if (!href) continue;
    const item = el("div");
    item.append(
      link("[" + (i + 1) + "] " + s.title, href),
      el(
        "small",
        "",
        [new URL(href).hostname, s.date].filter(Boolean).join(" · "),
      ),
    );
    if (s.snippet) item.append(el("p", "", s.snippet));
    if (href.startsWith("https:"))
      item.append(button("View in Browser", () => preview(s), "mini"));
    list.append(item);
  }
  return list;
}
