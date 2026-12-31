import { element as el } from "./dom";
import { visualBrowser } from "./studio-visual";
import { drive } from "./studio-drive";
import { Pane } from "./studio-pane";
import { actions, button, link, icon } from "./studio-ui";
import type { Source } from "./studio-markdown";

type Site = {
  url: string;
  title: string;
  readerOnly?: boolean;
  article?: Extract;
};
type Visit = Site | { query: string; sources: Source[]; scope: string };
type Lookup = (
  query: string,
  scope: string,
  signal: AbortSignal,
) => Promise<Source[]>;

type Extract = {
  title: string;
  url: string;
  text: string;
  excerpt: string;
  frame_allowed: boolean;
};
// The server independently verifies the site and all redirect targets.
function destination(input: string) {
  try {
    if (!input || input.length > 4096 || /[\\\s]/.test(input)) return;
    const url = new URL(
      /^https:\/\//i.test(input) ? input : "https://" + input,
    );
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.hostname === location.hostname ||
      /(^|\.)landwolf\.ai$/i.test(url.hostname) ||
      /@/.test(input.replace(/^https:\/\//i, "").split(/[/?#]/)[0] || "") ||
      !/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname) ||
      /\.(local|localhost|internal|lan|home|arpa|onion)$/i.test(url.hostname)
    )
      return;
    return url;
  } catch {
    return;
  }
}
function browserName() {
  const ua = navigator.userAgent;
  if (/Edg(e|A|iOS)?\//.test(ua)) return "Edge";
  if (/(Chrome|CriOS)\//.test(ua)) return "Chrome";
  if (/Version\/.+Safari\//.test(ua)) return "Safari";
  return "browser";
}
export function browserPane(
  check: () => void,
  lookup: Lookup,
  read: (url: string, signal: AbortSignal) => Promise<Extract>,
  add: (text: string) => boolean,
  attach: (f: File) => boolean,
  save: () => void,
  live: Parameters<typeof visualBrowser>[1],
  refreshView: () => void,
) {
  const pane = new Pane("Browser", check);
  const address = el("input"),
    scope = el("select"),
    view = el("div", "browse-view");
  const name = browserName();
  for (const event of ["click", "paneopen", "paneclose"])
    pane.node.addEventListener(event, () => queueMicrotask(save));
  address.placeholder = "Search or enter an HTTPS address";
  address.ariaLabel = "Search or enter an HTTPS address";
  address.autocomplete = "off";
  address.spellcheck = false;
  address.maxLength = 4096;
  address.enterKeyHint = "go";
  scope.ariaLabel = "Browser search index";
  scope.add(new Option("Web", "web"));
  scope.add(new Option("News", "news"));
  let pending: AbortController | undefined;
  let sources: Source[] = [];
  const history: Visit[] = [];
  let pos = -1;
  const back = button("←", () => {
    if (pos >= 0) {
      pos--;
      paint();
    }
  });
  const next = button("→", () => {
    if (pos + 1 < history.length) {
      pos++;
      paint();
    }
  });
  const refresh = button("↻", () => {
    const item = history[pos];
    if (item && "query" in item) void search(item.query, item.scope, true);
    else {
      if (item) delete item.article;
      paint();
    }
  });
  back.title = back.ariaLabel = "Back";
  next.title = next.ariaLabel = "Forward";
  refresh.title = refresh.ariaLabel = "Reload";
  const go = button("Go", navigate, "primary");
  const controls = actions(
    back,
    next,
    refresh,
    button("Chat sources", () => {
      pos = -1;
      paint();
    }),
    scope,
  );
  controls.classList.add("browser-controls");
  const bar = el("div", "browse-address");
  bar.append(address, go);
  address.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) navigate();
  };
  pane.body.append(controls, bar);
  const controller = drive(
    pane,
    attach,
    () => {
      const item = history[pos];
      if (item && "url" in item) {
        const url = new URL(item.url);
        return { title: item.title, url: url.origin + url.pathname, text: "" };
      }
      return {
        title: item?.query || "Chat sources",
        url: "",
        text: (item?.sources || sources)
          .map((s) => [s.title, s.url, s.snippet].join("\n"))
          .join("\n\n"),
      };
    },
    destination,
    (url) =>
      visit(
        { url, title: new URL(url).hostname, readerOnly: true },
        false,
        true,
      ),
    (terms) => {
      address.value = terms;
      scope.value = "web";
      disclose();
      void search(terms, "web");
    },
  );
  const visual = visualBrowser(pane, live, refreshView);
  pane.body.append(view);
  function stop() {
    pending?.abort();
    pending = undefined;
    pane.note.textContent = "";
  }
  function visit(item: Visit, replace = false, attachAfter = false) {
    if (!replace) {
      history.splice(pos + 1);
      history.push(item);
      if (history.length > 30) history.shift();
      pos = history.length - 1;
    } else history[pos] = item;
    paint(true, attachAfter);
    save();
  }
  async function search(query: string, scope: string, replace = false) {
    if (!query || query.length > 300) {
      pane.note.textContent =
        "Enter up to 300 characters of public search terms.";
      return;
    }
    stop();
    const request = new AbortController();
    pending = request;
    pane.note.textContent = "Sniffing out sources…";
    try {
      const results = await lookup(query, scope, request.signal);
      if (pending === request)
        visit({ query, scope, sources: results }, replace);
    } catch {
      if (pending === request)
        pane.note.textContent = "No usable results. Try another search.";
    }
  }
  function navigate() {
    const value = address.value.trim();
    const url = destination(value);
    if (url) visit({ url: url.href, title: url.hostname });
    else if (
      /^[a-z][a-z0-9+.-]*:|^\/|^[^\s]*[.@\\]|^localhost\b/i.test(value)
    ) {
      pane.note.textContent =
        "Enter a public HTTPS address without sign-in details or a custom port.";
    } else void search(value, scope.value);
  }
  function preview(source: Source) {
    const url = destination(source.url);
    if (!url) {
      pane.note.textContent = "Only public HTTPS sites can be previewed.";
      return;
    }
    visit({ url: url.href, title: source.title });
  }
  function showSite(item: Site, attachAfter: boolean) {
    const frame = el("iframe");
    frame.title = "Website preview";
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("sandbox", "allow-scripts");
    const request = new AbortController();
    pending = request;
    const reader = el("section", "reader");
    const body = el("div", "reader-body");
    let article: Extract | undefined;
    let blocked = false,
      chosen = false;
    const preview = button("Preview", () => {
      if (!frame.hasAttribute("src")) frame.src = item.url;
      chosen = true;
      display(false);
    });
    const show = button("Reader", () => {
      chosen = true;
      display(true);
    });
    show.disabled = true;
    function display(reading: boolean) {
      reader.hidden = !reading;
      frame.hidden = reading;
      preview.setAttribute("aria-pressed", String(!reading));
      show.setAttribute("aria-pressed", String(reading));
    }
    function fallback() {
      if (pending !== request || chosen) return;
      blocked = true;
      if (article) display(true);
    }
    const timer = window.setTimeout(fallback, 6000);
    request.signal.addEventListener("abort", () => window.clearTimeout(timer), {
      once: true,
    });
    frame.onload = () => window.clearTimeout(timer);
    frame.onerror = fallback;
    display(false);
    if (item.readerOnly) {
      frame.hidden = true;
      pane.note.textContent = "Sniffing out the page text…";
    } else frame.src = item.url;
    function ask(selection: boolean, stay = false) {
      if (!article || pending !== request) return;
      let text = article.text;
      if (selection) {
        const range = body.ownerDocument.getSelection();
        if (
          !range ||
          range.rangeCount !== 1 ||
          !body.contains(range.getRangeAt(0).commonAncestorContainer) ||
          !range.toString().trim()
        ) {
          pane.note.textContent = "Select text inside Reader first.";
          return;
        }
        text = range.toString().trim();
      }
      const url = new URL(article.url);
      controller.share(
        {
          title: article.title,
          url: url.origin + url.pathname,
          text,
        },
        stay,
      );
    }
    const selected = button("Ask about selection", () => ask(true));
    // Keep the text range when a pointer presses the toolbar.
    selected.onmousedown = (e) => e.preventDefault();
    reader.append(
      actions(
        button("Ask about this page", () => ask(false)),
        selected,
      ),
      body,
    );
    void (
      item.article
        ? Promise.resolve(item.article)
        : read(item.url, request.signal)
    )
      .then((data) => {
        if (pending !== request) return;
        const final = destination(data.url);
        if (
          !final ||
          !data.text?.trim() ||
          (final.origin + final.pathname).length > 2048
        )
          throw new Error();
        article = data;
        reader.prepend(
          el("h3", "", data.title),
          el("small", "", final.origin + final.pathname),
        );
        body.textContent = data.text;
        show.disabled = false;
        if (item.readerOnly) {
          pane.note.textContent = "";
          if (!chosen) display(true);
          if (attachAfter && !pane.node.hidden) ask(false, true);
        } else if (!data.frame_allowed || blocked) fallback();
      })
      .catch(() => {
        if (pending === request)
          pane.note.textContent =
            "Reader unavailable for this page. Try another source or open it in " +
            name +
            ".";
      });
    const external = link("Open in " + name, item.url);
    external.className = "primary";
    external.append(icon("go"));
    const cite = button(
      "Add link to chat",
      () => {
        if (add([item.title, item.url].join("\n")))
          pane.note.textContent = "Link added to the chat draft.";
        else
          pane.note.textContent =
            "Finish the current reply or shorten the draft first.";
      },
      "subtle",
    );
    const source = el("strong", "site-name", new URL(item.url).hostname);
    view.append(
      source,
      actions(external, cite),
      actions(preview, show),
      frame,
      reader,
    );
  }
  pane.node.addEventListener("paneopen", () => {
    const item = history[pos];
    if (item && "url" in item && !view.querySelector("iframe")) paint(false);
  });
  pane.node.addEventListener("paneclose", stop);
  function paint(navigated = true, attachAfter = false) {
    stop();
    const item = history[pos];
    back.disabled = pos < 0;
    next.disabled = pos + 1 >= history.length;
    refresh.disabled = !item;
    view.replaceChildren();
    if (navigated) controller.changed();
    if (item && "url" in item) {
      address.value = item.url;
      showSite(item, attachAfter);
      return;
    }
    address.value = item?.query || "";
    if (item) scope.value = item.scope;
    view.append(el("h3", "", item ? "Search results" : "Chat sources"));
    const rows = item?.sources || sources;
    if (!rows.length) {
      const start = el("div", "browse-empty");
      start.append(
        icon("globe"),
        el("h3", "", "Browse beside your chat"),
        el(
          "p",
          "",
          "Search or open an HTTPS site. Preview shows the live site when it allows framing.",
        ),
        el(
          "p",
          "",
          "Reader shows public text. Attach the page or a selection for your next message.",
        ),
        el(
          "p",
          "",
          "For a signed-in tab, open in " +
            name +
            " and connect the optional Drive browser helper.",
        ),
      );
      view.replaceChildren(start);
    }
    for (const entry of rows) {
      const url = destination(entry.url);
      if (!url) continue;
      const row = el("div", "browse-result");
      const open = button(entry.title, () => preview(entry));
      open.title = url.href;
      row.append(
        el("small", "", [url.hostname, entry.date].filter(Boolean).join(" · ")),
        open,
      );
      if (entry.snippet) row.append(el("p", "", entry.snippet));
      row.append(
        link("Open in " + name + " ↗", url.href),
        button("Add to chat", () => {
          pane.note.textContent = add(
            [entry.title, entry.snippet, entry.url].filter(Boolean).join("\n"),
          )
            ? "Source added to the chat draft."
            : "Finish the current reply or shorten the draft first.";
        }),
      );
      view.append(row);
    }
  }
  const privacy = el("small", "browse-privacy");
  function disclose() {
    privacy.textContent =
      "Search terms go to " +
      (scope.value === "news" ? "Google News" : "Bing") +
      ". Reader requests public pages through LandWolf without your sign-in.";
  }
  scope.onchange = disclose;
  disclose();
  bar.after(privacy);
  paint();
  return {
    state() {
      const url = destination(address.value);
      return {
        visible: !pane.node.hidden,
        address: url ? url.origin + url.pathname : "",
      };
    },
    restore(url: string, visible: boolean) {
      if (visible) pane.show();
      const safe = destination(url);
      if (safe) {
        address.value = safe.href;
        pane.note.textContent = "Press Go to reopen this public page.";
      }
    },
    visual,
    proposal: controller.proposal,
    tabReview: controller.tabReview,
    destination,
    async explore(
      target: { url: string } | { query: string },
      signal: AbortSignal,
    ) {
      stop();
      const request = new AbortController();
      pending = request;
      const cancel = () => request.abort();
      signal.addEventListener("abort", cancel, { once: true });
      const check = () => {
        if (request.signal.aborted || signal.aborted || pending !== request)
          throw new Error(
            "Browser navigation stopped. Your draft is unchanged.",
          );
      };
      const show = () => {
        if (!matchMedia("(max-width: 879px)").matches) pane.show(false);
      };
      try {
        check();
        if ("query" in target) {
          const rows = await lookup(target.query, "web", request.signal);
          check();
          if (!rows.length)
            throw new Error("No usable results. Try another search.");
          show();
          visit({ query: target.query, scope: "web", sources: rows });
          return controller.capture({
            title: "Web search",
            url: "",
            text: JSON.stringify(rows),
          });
        }
        const safe = destination(target.url);
        if (!safe || safe.search || safe.hash || safe.href.length > 2048)
          throw new Error(
            "Check the public address. Remove private links and query strings.",
          );
        const article = await read(safe.href, request.signal);
        check();
        const final = destination(article.url);
        if (
          !final ||
          !article.text?.trim() ||
          (final.origin + final.pathname).length > 2048
        )
          throw new Error("No public text available. Try a different source.");
        article.url = final.origin + final.pathname;
        show();
        visit({
          url: article.url,
          title: article.title,
          readerOnly: true,
          article,
        });
        return controller.capture(article);
      } finally {
        signal.removeEventListener("abort", cancel);
        if (pending === request) pending = undefined;
      }
    },
    open(source: Source) {
      pane.show(false);
      preview(source);
    },
    update(rows: Source[], reset = false) {
      sources = rows.slice(0, 30);
      if (reset) {
        visual.reset();
        controller.reset();
        pos = -1;
        history.length = 0;
        paint();
      } else if (pos === -1 && !pending && !address.value) paint(false);
    },
    clear() {
      visual.reset();
      controller.clear();
      stop();
      history.length = 0;
      sources = [];
      pane.destroy();
    },
  };
}
