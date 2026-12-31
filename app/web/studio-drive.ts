import { stepFence } from "./studio-navigation";
import { element as el } from "./dom";
import type { Pane } from "./studio-pane";
import { actions, button } from "./studio-ui";

type Control = {
  id: number;
  kind: "fill" | "click";
  label: string;
  path: string;
};
type Page = {
  url: string;
  title: string;
  text: string;
  selection: string;
  items: Control[];
};
type Plan = {
  action: string;
  id?: number;
  direction?: string;
  text?: string;
  url?: string;
  query?: string;
};
type Extract = { title: string; url: string; text: string };
type BrowserContext = {
  contents?: string;
  page?: Page;
  url: string;
  title: string;
  snippet: string;
};
const contexts = new WeakMap<File, BrowserContext>();

// An attachment can survive reload. Authority over a helper tab cannot.
export function sourceFor(file: File) {
  const data = contexts.get(file);
  if (data)
    return {
      url: data.url,
      title: data.title,
      snippet: data.snippet,
      contents: data.contents,
    };
}
export function restoreSource(
  file: File,
  source: ReturnType<typeof sourceFor>,
) {
  if (source) contexts.set(file, source);
}

export function browserData(files: File[]) {
  const active = files.flatMap((f) => contexts.get(f) || []);
  if (!active.length) return {};
  return {
    browser: true,
    pages: active
      .filter((v) => v.url)
      .map((v) => ({ title: v.title, url: v.url, snippet: v.snippet })),
  };
}
function planFrom(reply: string): Plan | undefined {
  const raw = reply.match(stepFence)?.[1];
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    const fields = new Map([
      ["open", ["url"]],
      ["search", ["query"]],
      ["click", ["id"]],
      ["fill", ["id", "text"]],
      ["scroll", ["direction"]],
    ]).get(data.action);
    if (
      fields &&
      Object.keys(data).length === 1 + fields.length &&
      fields.every((key) => Object.hasOwn(data, key))
    )
      return data;
  } catch {
    /* Keep malformed suggestions as ordinary text. */
  }
}
function valid(page: Page) {
  if (
    !page ||
    typeof page.url !== "string" ||
    !/^https:\/\//.test(page.url) ||
    page.url.length > 2048
  )
    return false;
  try {
    const url = new URL(page.url);
    if (url.username || url.password || url.search || url.hash) return false;
  } catch {
    return false;
  }
  return (
    typeof page.title === "string" &&
    page.title.length <= 160 &&
    typeof page.text === "string" &&
    page.text.length <= 12000 &&
    typeof page.selection === "string" &&
    page.selection.length <= 12000 &&
    Array.isArray(page.items) &&
    page.items.length <= 40 &&
    page.items.every(
      (v, i) =>
        v?.id === i + 1 &&
        (v.kind === "click" || v.kind === "fill") &&
        typeof v.label === "string" &&
        v.label.length <= 100 &&
        typeof v.path === "string" &&
        v.path.length <= 160,
    )
  );
}
export function drive(
  pane: Pane,
  attach: (file: File) => boolean,
  context: () => { title: string; url: string; text: string },
  destination: (raw: string) => URL | undefined,
  open: (url: string) => void,
  search: (query: string) => void,
) {
  const panel = el("details", "drive-panel"),
    summary = el("summary", "", "Drive browser");
  const status = el("strong", "page-origin"),
    notes = el("textarea"),
    targets = el("details", "page-controls");
  const connection = el("div", "connection-tools");
  let page: Page | undefined;
  let step = 0;
  let timeout = 0;
  let follow: ((file: File) => boolean) | undefined;
  let requestId = "";
  let targetOrigin = "";
  const notice = (s: string) => (pane.note.textContent = s);
  const helper = el("a", "", "Download browser helper");
  helper.href = new URL("/assets/landwolf-browser.zip", location.href).href;
  helper.download = "landwolf-browser.zip";
  const safari = el("a", "", "Safari extension source");
  safari.href = new URL(
    "/assets/landwolf-safari-source.zip",
    location.href,
  ).href;
  safari.download = "landwolf-safari-source.zip";
  const help = el("details", "drive-help");
  help.append(
    el("summary", "", "Connect a signed-in tab"),
    el(
      "p",
      "",
      "On desktop Chrome or Edge, unzip the helper, open Extensions, enable Developer mode and choose Load unpacked. Select the extracted folder. Reload Studio, then use LandWolf Browser on the site you want to connect. Keep one Studio tab in this window.",
    ),
    helper,
    el(
      "p",
      "",
      "In Safari, paste selected text below or drop it here. Direct tab control requires packaging the Safari source with Xcode on a Mac.",
    ),
    safari,
  );
  notes.rows = 5;
  notes.ariaLabel = "Page text to share";
  notes.maxLength = 30000;
  notes.placeholder = "Paste or drop selected page text here…";
  function capture(extract?: Extract) {
    const active = extract || context();
    const tab = extract ? undefined : page;
    const title = tab
      ? tab.title || new URL(tab.url).hostname
      : active.title || "Browser";
    const url = tab?.url || active.url;
    const text = extract?.text || notes.value.trim();
    const controls = tab?.items || [];
    const data = JSON.stringify(
      { title, url, text, connected: !!tab, controls },
      null,
      2,
    );
    const file = new File(
      [data],
      (url ? new URL(url).hostname : "Browser") + ".json",
      { type: "application/json" },
    );
    contexts.set(file, {
      contents: data,
      page: tab,
      title: title.slice(0, 200),
      url,
      snippet: text.slice(0, 550),
    });
    return file;
  }
  function share(extract?: Extract, stay = false) {
    if (timeout) {
      notice("Wait for the updated view before sharing it.");
      return;
    }
    const file = capture(extract);
    if (attach(file)) {
      notice("Browser context attached. Enter your instructions in chat.");
      if (!page && !extract) notes.value = "";
      if (
        !stay &&
        matchMedia("(max-width: 879px)").matches &&
        pane.node.ownerDocument === document
      )
        pane.hide();
      if (!stay) document.getElementById("prompt")?.focus();
    } else notice("Finish the reply or check your attachment limit.");
  }
  const send = button("Use in chat", () => share(), "primary");
  function refresh() {
    status.textContent = page?.url || context().url || "Browser pane";
    connection.replaceChildren();
    targets.replaceChildren();
    targets.hidden = !page?.items.length;
    if (page) {
      const controls = page.items;
      targets.append(el("summary", "", controls.length + " controls included"));
      for (const c of controls)
        targets.append(
          el("div", "", c.id + " · " + c.kind + " · " + c.label + " " + c.path),
        );
      connection.append(
        button("Read tab", () => request({ action: "read" }), "subtle"),
        button("Disconnect", () => {
          disconnect();
          notice("Tab disconnected.");
        }),
      );
      if (page.selection)
        connection.append(
          button("Selection only", () => {
            notes.value = page?.selection || "";
          }),
        );
    }
    summary.textContent = page ? "Drive browser · Connected" : "Drive browser";
  }
  function disconnect() {
    if (page)
      document.dispatchEvent(
        new CustomEvent("landwolf-drive", {
          detail: JSON.stringify({ action: "stop" }),
        }),
      );
    reset();
  }
  function reset() {
    step++;
    follow = undefined;
    requestId = "";
    targetOrigin = "";
    clearTimeout(timeout);
    timeout = 0;
    page = undefined;
    notes.value = "";
    refresh();
  }
  function request(action: Plan) {
    if (timeout) return;
    step++;
    requestId = crypto.randomUUID();
    targetOrigin = page ? new URL(page.url).origin : "";
    notice("Following the trail…");
    timeout = window.setTimeout(() => {
      reset();
      notice("The tab did not respond. Reconnect to review it.");
    }, 12000);
    document.dispatchEvent(
      new CustomEvent("landwolf-drive", {
        detail: JSON.stringify({ ...action, requestId }),
      }),
    );
  }
  function receive(event: Event) {
    if (
      !(event instanceof CustomEvent) ||
      typeof event.detail !== "string" ||
      event.detail.length > 200000
    )
      return;
    let data;
    try {
      data = JSON.parse(event.detail);
    } catch {
      return;
    }
    if (data?.type === "end" || data?.error) {
      reset();
      notice(
        data.error
          ? "Page changed or unavailable. Reconnect to check the result."
          : "Tab disconnected.",
      );
      return;
    }
    if (data?.type !== "page" || !valid(data.page)) return;
    if (data.requestId && data.requestId !== requestId) return;
    const resume =
      follow &&
      requestId &&
      requestId === data.requestId &&
      targetOrigin === new URL(data.page.url).origin
        ? follow
        : undefined;
    reset();
    const snapshot: Page = data.page;
    page = snapshot;
    notes.value = snapshot.selection || snapshot.text;
    panel.open = true;
    refresh();
    pane.show();
    pane.body.scrollTop = 0;
    if (resume && resume(capture())) {
      notice("Updated view sent to chat. Further actions require approval.");
    } else notice("Review the text and controls before adding them to chat.");
  }
  document.addEventListener("landwolf-tab", receive);
  panel.ontoggle = () => {
    if (panel.open) {
      refresh();
      if (!page && !notes.value) notes.value = context().text.slice(0, 30000);
    }
  };
  panel.append(
    summary,
    status,
    connection,
    help,
    notes,
    targets,
    el(
      "small",
      "",
      "Use in chat attaches this text, page address and listed controls. The model sees them on Send. Review each proposed action before it runs.",
    ),
    actions(
      send,
      button("Clear text", () => {
        notes.value = "";
      }),
    ),
  );
  pane.body.append(panel);
  refresh();
  function proposal(
    reply: string,
    files: File[],
    model: string,
    continueChat: (file: File) => boolean,
    explore?: (target: { url: string } | { query: string }) => boolean,
  ) {
    const plan = planFrom(reply);
    const records = files.flatMap((f) => contexts.get(f) || []);
    if (!plan) return;
    const revision = step;
    let label = "";
    let run: (() => void) | undefined;
    let browse: (() => boolean) | undefined;
    if (
      plan.action === "open" &&
      typeof plan.url === "string" &&
      /^https:\/\//i.test(plan.url)
    ) {
      const target = destination(plan.url);
      if (target) {
        label = "Read and attach for your next Send · " + target.href;
        run = () => open(target.href);
        if (
          explore &&
          !target.search &&
          !target.hash &&
          target.href.length <= 2048
        ) {
          label = "Read " + target.href;
          browse = () => explore({ url: target.href });
        }
      }
    } else if (
      plan.action === "search" &&
      typeof plan.query === "string" &&
      plan.query.trim() &&
      plan.query.length <= 300 &&
      !/[\p{Cc}\p{Cf}]/u.test(plan.query)
    ) {
      const terms = plan.query;
      label = "Search Bing for “" + terms + "”";
      run = () => search(terms);
      if (explore) browse = () => explore({ query: terms });
    } else if (page && records.some((x) => x.page === page)) {
      const url = page.url;
      if (
        plan.action === "scroll" &&
        (plan.direction === "up" || plan.direction === "down")
      ) {
        const direction = plan.direction;
        label = "Scroll " + direction + " · " + url;
        run = () => request({ action: "scroll", direction, url });
      } else if (Number.isInteger(plan.id)) {
        const item = page.items.find(
          (i) => i.id === plan.id && i.kind === plan.action,
        );
        if (
          item &&
          (item.kind === "click" ||
            (typeof plan.text === "string" &&
              plan.text.length <= 240 &&
              !/[\r\n]/.test(plan.text)))
        ) {
          label =
            (item.kind === "click"
              ? "Click “" + item.label + "”"
              : "Fill “" + item.label + "” with “" + plan.text + "”") +
            " · " +
            url +
            " " +
            item.path;
          run = () =>
            request({
              ...item,
              action: item.kind,
              url,
              text: item.kind === "fill" ? plan.text : undefined,
            });
        }
      }
    }
    if (!run) return;
    const card = el("div", "drive-step");
    const approve = button("Approve step", () => {}, "primary");
    const resume = button("Approve and continue", () => {}, "subtle");
    const canContinue =
      !!browse || (!!page && ["click", "fill", "scroll"].includes(plan.action));
    approve.onclick = resume.onclick = (e: MouseEvent) => {
      if (!e.isTrusted || !card.isConnected) return;
      if (revision !== step || timeout) {
        card.textContent = "The page changed. Share a fresh view to continue.";
        return;
      }
      if (e.currentTarget === resume && browse) {
        if (browse()) {
          step++;
          card.textContent = "Opening in Browser…";
        }
        return;
      }
      step++;
      if (e.currentTarget === resume && canContinue) follow = continueChat;
      card.textContent = follow
        ? "Waiting for an updated view…"
        : "Review the result in Browser before continuing.";
      // Do not reload a previously hidden site as a side effect of approval.
      pane.show(false);
      run();
    };
    card.append(
      el("strong", "", "Browser action"),
      el("p", "", label),
      actions(
        approve,
        ...(canContinue ? [resume] : []),
        button("Dismiss", () => {
          step++;
          card.remove();
        }),
      ),
    );
    if (canContinue)
      card.append(
        el(
          "small",
          "",
          (browse
            ? "Approve step stops in Browser. Approve and continue sends the public result to "
            : "Approve and continue sends the next visible text and controls to ") +
            model +
            " for one more reply.",
        ),
      );
    return card;
  }
  return {
    proposal,
    capture,
    tabReview() {
      if (!page || timeout) return;
      const version = step,
        file = capture();
      return {
        contents: contexts.get(file)!.contents!,
        take: () => (version === step && !timeout ? file : undefined),
      };
    },
    share,
    changed() {
      if (!page) {
        notes.value = panel.open ? context().text.slice(0, 30000) : "";
        refresh();
      }
    },
    reset() {
      if (page) disconnect();
      else reset();
      panel.open = false;
    },
    clear() {
      document.removeEventListener("landwolf-tab", receive);
      disconnect();
    },
  };
}
