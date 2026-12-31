import { wipeStudio } from "./studio-privacy";
import { workspace } from "./studio-store";
import { byId, element as el } from "./dom";
import { brief, incoming, packet, type Line } from "./studio-handoff";
import {
  clearDocuments,
  filesPane,
  replacement,
  type Revision,
  fileSize,
  mediaFile,
  review,
} from "./studio-documents";
import {
  markdown,
  references,
  sourceList,
  type Source,
} from "./studio-markdown";
import { driveRequest, promptLink, stepFence } from "./studio-navigation";
import { browserData } from "./studio-drive";
import type { LiveStep } from "./studio-visual";
import { browserPane } from "./studio-browser";
import { readText } from "./studio-reader";
import { terrain } from "./studio-terrain";
import {
  actions,
  button,
  content,
  copy,
  defaults,
  dialog,
  download,
  error,
  field,
  icon,
  info,
  link,
  modelURL,
  openDialog,
  settings,
  tabs,
  type Kind,
  type Model,
  type Settings,
} from "./studio-ui";

type Catalog = {
  models: Model[];
  source: "offline" | "server" | "tab";
  warning: string;
  browser_app?: string;
};
type WebSearch = { scope: string; query: string };
export type Message = Line & {
  draft?: string;
  originals?: File[];
  sources?: Source[];
  search?: WebSearch;
  mediaPrompt?: boolean;
  note?: string;
  proposed?: boolean;
  research?: boolean;
  guided?: boolean;
  allowProposal?: boolean;
  job?: { model: string; request_id: string; kind: Kind };
  links?: string[];
};
export type Conversation = {
  fromBrowser?: boolean;
  lines: Message[];
  model: Model;
  draft: string;
  files: File[];
  search?: WebSearch;
};
const prompt = byId<HTMLTextAreaElement>("prompt"),
  send = byId<HTMLButtonElement>("send"),
  file = byId<HTMLInputElement>("file");
const query = byId<HTMLInputElement>("query"),
  scope = byId<HTMLSelectElement>("scope"),
  web = byId<HTMLButtonElement>("web-search");
const messages = byId("messages"),
  main = document.querySelector("main")!;
const conversations: Conversation[] = [],
  preferences = new Map<string, Settings>();
let catalog: Catalog,
  current: Conversation,
  csrf = "",
  key = "";
let task: AbortController | undefined;
let checking = false;
const textLimit = 500000;
const select = (m: Model) => preferences.get(m.id) || defaults(m);
const hideRail = () => document.body.classList.remove("open");
let local: Awaited<ReturnType<typeof workspace>> | undefined;
let leaving = false;
function warnBeforeLeaving(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}
function saving(writing: boolean) {
  if (leaving) return;
  if (writing) window.addEventListener("beforeunload", warnBeforeLeaving);
  else window.removeEventListener("beforeunload", warnBeforeLeaving);
  byId("save-state").textContent = writing ? "Saving…" : "Saved locally";
}
function storageNotice(note: string) {
  window.removeEventListener("beforeunload", warnBeforeLeaving);
  if (leaving) return;
  byId("save-state").textContent = note.startsWith("32 MiB")
    ? "Partially saved"
    : "Check storage";
  byId("privacy").textContent = note;
}
function persist() {
  if (!local || task || leaving || !current) return;
  current.draft = prompt.value;
  const files = filesTool.state(),
    browser = browserTool.state();
  const chats = [current, ...conversations.filter((c) => c !== current)];
  void local.save({
    chats,
    drafts: files.drafts,
    editor: files.editor,
    preferences,
    pane: files.visible ? "files" : browser.visible ? "browser" : "",
    address: browser.address,
  });
}
function leave() {
  if (leaving) return;
  leaving = true;
  window.removeEventListener("beforeunload", warnBeforeLeaving);
  local?.close();
  local = undefined;
  task?.abort();
  browserTool.clear();
  csrf = "";
  key = "";
  preferences.clear();
  filesTool.clear();
  clearDocuments();
  conversations.length = 0;
  if (current) {
    current.lines = [];
    current.files = [];
    current.draft = "";
  }
  document.body.replaceChildren();
}
async function clear() {
  leave();
  if (!(await wipeStudio()))
    window.alert(
      "Studio data deletion is pending or unavailable. Close other tabs and clear site data in this browser.",
    );
}
async function exit() {
  await clear();
  location.replace("/");
}
async function session() {
  try {
    const response = await fetch("/api/session", { cache: "no-store" });
    const s = await response.json();
    if (!s.is_owner || !s.csrf || (csrf && s.csrf !== csrf)) {
      await exit();
      return false;
    }
    csrf = s.csrf;
    return true;
  } catch {
    info("Unable to verify your session. Reconnect and reload.");
    return false;
  }
}
async function api(
  route: string,
  body: unknown = {},
  signal?: AbortSignal,
  credential = key,
) {
  const response = await fetch(
    route === "logout" ? "/api/auth/logout" : "/api/admin/studio/" + route,
    {
      method: "POST",
      signal: signal || AbortSignal.timeout(60000),
      keepalive: route === "browser" && !signal,
      headers: {
        "Content-Type": "application/json",
        "X-LandWolf-Client": "web",
        "X-CSRF-Token": csrf,
        ...(credential ? { "X-XField-Key": credential } : {}),
      },
      body: JSON.stringify(body),
    },
  );
  if (response.status === 401 || response.status === 403) {
    if (!leaving) await exit();
    throw new Error("Sign in again.");
  }
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.detail ||
        "Request failed. Check XField before retrying.",
    );
  return response;
}
function searchDisplay() {
  const chat = current.model.kind === "chat";
  web.hidden = !chat;
  const enabled = !!current.search && chat;
  web.setAttribute("aria-pressed", String(enabled));
  byId("search-box").hidden = !enabled;
  scope.value = current.search?.scope || "web";
  query.value = current.search?.query || "";
  byId("disclosure").textContent =
    "Only these terms go to " +
    (scope.value === "news" ? "Google News" : "Bing") +
    " for this message.";
}
web.onclick = () => {
  if (task || !current) return;
  const value = prompt.value.trim();
  current.search = current.search
    ? undefined
    : {
        scope: "web",
        query: value.length <= 300 ? value.replace(/\s+/g, " ") : "",
      };
  searchDisplay();
  if (current.search) query.select();
  else prompt.focus();
};
scope.onchange = () => {
  if (current.search) current.search.scope = scope.value;
  searchDisplay();
};
query.oninput = () => {
  info("");
  if (current.search) current.search.query = query.value;
};
query.onkeydown = (event) => {
  if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    if (!task) void submit();
  }
};
function modelChange(m: Model) {
  current.model = m;
  searchDisplay();
  byId("model-name").textContent = m.name;
  byId("picker").ariaLabel = m.name + " · Choose model";
  byId("model-logo").dataset.initial = m.name[0] || "B";
  byId("model-logo").classList.toggle("kimi", m.name.startsWith("Kimi"));
  byId("context").textContent = m.context
    ? m.context + " context"
    : m.kind === "chat"
      ? "Chat"
      : m.kind === "image"
        ? "Image"
        : "Video";
  document
    .querySelectorAll<HTMLButtonElement>("[data-mode]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(m.kind === b.dataset.mode)),
    );
  const ref = m.images
    ? (m.required ? " · Attach " : " · Optional ") +
      (m.images > 1 ? "1–" + m.images + " images" : "first frame")
    : "";
  prompt.placeholder =
    m.kind === "chat"
      ? "Message " + m.name + "…"
      : (m.kind === "image" ? "Describe your image" : "Describe the scene") +
        ref +
        "…";
  prompt.maxLength = m.kind === "chat" ? textLimit : 4000;
  const starters = byId("starters");
  starters.replaceChildren();
  function starter(symbol: string, name: string, action: () => void) {
    const b = button(name, action);
    b.prepend(icon(symbol));
    starters.append(b);
  }
  function fill(value: string) {
    prompt.value += value;
    prompt.focus();
  }
  if (m.kind === "chat") {
    starter("code", "Write code", () =>
      fill(
        "Help me implement the following feature. Include tests and explain how to verify it.\n\n",
      ),
    );
    starter("file", "Analyze a file", () => file.click());
    starter("globe", "Browse a repo", () =>
      fill("Use the browser to inspect this repository: "),
    );
    starter("bulb", "Brainstorm", () =>
      fill(
        "Give me three distinct approaches, the tradeoffs and a recommendation for ",
      ),
    );
    starter("swap", "From Codex", () => handoff("Import"));
  } else {
    if (m.images) starter("plus", "Add references", () => file.click());
    starter("spark", "Prompt starter", () =>
      fill(
        m.kind === "image"
          ? "A wide landscape at blue hour, soft natural light, "
          : "A slow tracking shot at dawn, gentle wind in the background, ",
      ),
    );
    starter("sliders", "Output settings", editSettings);
  }
}
function showLibrary(tab: Kind = current.model.kind) {
  openDialog("Model library");
  const q = el("input");
  q.type = "search";
  q.placeholder = "Search models";
  q.ariaLabel = "Search models";
  const list = el("div", "models");
  function render() {
    list.replaceChildren();
    for (const m of catalog.models) {
      if (
        m.kind !== tab ||
        !(m.name + " " + m.id + " " + m.description)
          .toLowerCase()
          .includes(q.value.toLowerCase())
      )
        continue;
      const row = el(
        "div",
        "model-row" + (m.id === current.model.id ? " selected" : ""),
      );
      const choose = button("", () => {
        modelChange(m);
        dialog.close();
        prompt.focus();
      });
      const label = el("span", "", m.name);
      label.append(
        el("small", "", m.description + (m.context ? " · " + m.context : "")),
      );
      choose.append(el("span", "initial", m.name[0]), label);
      const a = link("", modelURL(m));
      a.append(icon("go"));
      a.ariaLabel = m.name + " documentation";
      row.append(choose, a);
      list.append(row);
    }
    if (!list.childElementCount)
      list.append(
        el(
          "p",
          "",
          q.value
            ? "No matching models."
            : "No models of this type on this key.",
        ),
      );
  }
  q.oninput = render;
  content.append(
    q,
    tabs(
      ["Chat", "Image", "Video"],
      tab[0]!.toUpperCase() + tab.slice(1),
      (name) => showLibrary(name.toLowerCase() as Kind),
    ),
    list,
    el(
      "small",
      "",
      catalog.source === "offline"
        ? "Published catalog · Connect to see available models."
        : "Available on this key. Media access may require a card payment.",
    ),
    button(
      catalog.source === "offline" ? "Connect API" : "Refresh models",
      () => (catalog.source === "offline" ? connect() : loadModels(key)),
      "subtle",
    ),
  );
  render();
}
async function loadModels(next: string) {
  if (checking) return;
  checking = true;
  const submit = content.querySelector<HTMLButtonElement>(".primary");
  if (submit) submit.disabled = true;
  info("Checking available models…");
  try {
    const result: Catalog = await (
      await api("models", {}, undefined, next)
    ).json();
    catalog = result;
    key = result.source === "tab" ? next : "";
    if (!current) {
      await restoreWork();
      if (leaving) return;
    }
    byId("connection").textContent =
      result.source === "offline" ? "Connect API" : "API connected";
    byId("connect").classList.toggle("online", result.source !== "offline");
    if (!current) newChat();
    else
      modelChange(
        catalog.models.find(
          (m) => m.id === current.model.id || m.name === current.model.name,
        ) || preferred(),
      );
    dialog.close();
    content.replaceChildren();
    info(result.warning);
  } catch (e) {
    error(e);
  } finally {
    checking = false;
    if (submit) submit.disabled = false;
  }
}
function connect() {
  openDialog("XField connection");
  content.append(
    el(
      "p",
      "",
      "Only the L91 CRM owner can use this workspace. Sending a prompt shares its chat context and attachments with XField and can use prepaid credits.",
    ),
  );
  if (catalog?.source === "server") {
    content.append(
      el("p", "", "The server supplies XFIELD_API_KEY."),
      button("Refresh models", () => loadModels(""), "primary"),
    );
    return;
  }
  const input = el("input");
  input.type = "password";
  input.autocomplete = "off";
  input.maxLength = 256;
  input.placeholder = "XField API key";
  input.spellcheck = false;
  const submit = button(
    "Connect",
    () => {
      const value = input.value.trim();
      if (!value || /[^!-~]/.test(value)) {
        info("Enter your XField key.");
        return;
      }
      input.value = "";
      void loadModels(value);
    },
    "primary",
  );
  input.onkeydown = (e) => {
    if (e.key === "Enter") submit.click();
  };
  content.append(
    el(
      "p",
      "",
      "This key stays in memory for this tab. Reloading or leaving clears it. For persistent access, set XFIELD_API_KEY on the server.",
    ),
    field("API key", input),
    link("Open XField console ↗", "https://xfield.cloud.brutal.ai/sign-in"),
    submit,
  );
  if (key) content.append(button("Disconnect", () => loadModels(""), "subtle"));
  input.focus();
}
function preferred() {
  return (
    catalog.models.find((m) => m.id === "kimi-k3.1-pro-uncensored") ||
    catalog.models[0]!
  );
}
function editSettings() {
  const m = current.model;
  settings(m, select(m), (next) => {
    preferences.set(m.id, next);
    persist();
  });
}
function history(parent = byId("history"), query = "") {
  parent.replaceChildren();
  for (const chat of conversations) {
    const title = (
      chat.lines[0]?.content ||
      chat.draft ||
      chat.files[0]?.name ||
      chat.search?.query ||
      ""
    ).slice(0, 90);
    if (
      !title ||
      (!title.toLowerCase().includes(query.toLowerCase()) &&
        !chat.lines.some((l) =>
          l.content.toLowerCase().includes(query.toLowerCase()),
        ))
    )
      continue;
    const row = el("div", "row" + (current === chat ? " active" : ""));
    const remove = button("×", () => {
      if (task) {
        info("Stop the current run first.");
        return;
      }
      conversations.splice(conversations.indexOf(chat), 1);
      if (current === chat) {
        current.lines = [];
        current.draft = prompt.value = "";
        current.files = [];
        current.search = undefined;
        newChat();
      } else history();
      if (dialog.open) history(parent, query);
    });
    remove.ariaLabel = "Delete chat " + title;
    row.append(
      button(title, () => activate(chat)),
      remove,
    );
    parent.append(row);
  }
  if (!parent.childElementCount)
    parent.append(el("p", "", query ? "No matches." : "No chats yet"));
}
function activate(next: Conversation) {
  if (task) {
    info("Stop the current run first.");
    return;
  }
  if (current) {
    current.draft = prompt.value;
    if (
      current !== next &&
      !conversations.includes(current) &&
      (current.draft || current.files.length || current.search) &&
      conversations.length < 30
    )
      conversations.unshift(current);
  }
  const position = conversations.indexOf(next);
  if (position >= 0) {
    conversations.splice(position, 1);
    conversations.unshift(next);
  }
  current = next;
  filesTool.update(true);
  browserTool.update([], true);
  prompt.value = current.draft;
  resize();
  hideRail();
  dialog.close();
  modelChange(
    catalog.models.find((m) => m.id === current.model.id) || preferred(),
  );
  history();
  attachments();
  render();
  info("");
}
function newChat() {
  if (!catalog) return connect();
  activate({ lines: [], model: preferred(), draft: "", files: [] });
}
function search() {
  openDialog("Search chats");
  const input = el("input");
  input.type = "search";
  input.placeholder = "Search this session";
  input.ariaLabel = "Search this session";
  const list = el("div", "models");
  content.append(input, list);
  input.oninput = () => history(list, input.value);
  history(list);
  input.focus();
}
function transcript() {
  return current.lines.map((line) => ({
    ...line,
    content: line.content + references(line.sources),
  }));
}
function handoff(mode = "Export") {
  openDialog("Handoff");
  content.append(tabs(["Export", "Import"], mode, handoff));
  const text = el("textarea");
  text.rows = 6;
  if (mode === "Import") {
    text.placeholder =
      "Paste a ChatGPT response, Codex summary, code or patch…";
    const upload = el("input");
    upload.type = "file";
    upload.accept =
      ".pdf,.docx,.xlsx,.pptx,.odt,.ods,.odp,.md,.txt,.json,.diff,.patch,.js,.py,.ts,.html,.css,.csv";
    upload.onchange = async () => {
      try {
        const f = upload.files?.[0];
        if (!f) return;
        text.value = incoming(await readText(f));
      } catch (e) {
        error(e);
      }
    };
    content.append(
      field("From ChatGPT or Codex", text),
      field("Or load a file", upload),
      el(
        "small",
        "",
        "Imported text is added to your draft. Review it before sending.",
      ),
      button(
        "Add to draft",
        () => {
          try {
            const value = [prompt.value, incoming(text.value)]
              .filter(Boolean)
              .join("\n\n");
            if (value.length > prompt.maxLength)
              throw new Error(
                "This draft exceeds the current model’s input limit.",
              );
            prompt.value = value;
            dialog.close();
            resize();
            prompt.focus();
          } catch (e) {
            error(e);
          }
        },
        "primary",
      ),
    );
    return;
  }
  const target = el("select");
  target.add(new Option("Codex", "Codex"));
  target.add(new Option("ChatGPT", "ChatGPT"));
  const ask = el("input");
  ask.placeholder = "Optional next step for the recipient";
  function update() {
    text.value = brief(transcript(), prompt.value, target.value, ask.value);
  }
  update();
  ask.oninput = update;

  content.append(
    field("Continue in", target),
    field("Next step", ask),
    field("Editable handoff", text),
    el(
      "small",
      "",
      "Copy or attach the brief in your other chat. Document text and search citations are included. Media, generated result links, key settings and system instructions are excluded. Review before sharing.",
    ),
    actions(
      button("Copy brief", () => copy(text.value), "primary"),
      button("Save .md", () => download("handoff.md", text.value), "subtle"),
    ),
    actions(
      button("Save transcript .json", () =>
        download("conversation.json", packet(transcript(), prompt.value)),
      ),
      link("Open " + target.value + " ↗", "https://chatgpt.com/codex"),
    ),
  );
  target.onchange = () => {
    update();
    const a = content.querySelector("a")!;
    a.href =
      target.value === "Codex"
        ? "https://chatgpt.com/codex"
        : "https://chatgpt.com/";
    a.textContent = "Open " + target.value + " ↗";
  };
}
function attach(files: File[], replace?: File) {
  if (!current || task || !files.length) return false;
  const next = current.files.filter((f) => f !== replace).concat(files);
  if (next.length > 10 || next.reduce((n, f) => n + f.size, 0) > 20000000) {
    info("Attach up to 10 files, 20 MB total.");
    return false;
  }
  if (current.model.kind !== "chat" && files.some((f) => !mediaFile(f))) {
    const model = catalog.models.find((m) => m.kind === "chat");
    if (!model) {
      info("Choose a chat model to attach documents.");
      return false;
    }
    modelChange(model);
  }
  current.files = next;
  attachments();
  info("");
  persist();
  return true;
}
function attachOne(f: File) {
  return attach([f]);
}
function attachments() {
  filesTool.update();
  const row = byId("attachments");
  row.replaceChildren();
  current.files.forEach((f, i) => {
    const chip = el("div", "file-chip"),
      open = button("", () => review(f, (edited) => attach([edited], f), true)),
      remove = button("×", () => {
        current.files.splice(i, 1);
        attachments();
      });
    const size = fileSize(f);
    open.append(
      icon("file"),
      el("span", "", f.name),
      " ",
      el("small", "", size),
    );
    open.ariaLabel = `Preview ${f.name} ${size}`;
    remove.ariaLabel = "Remove " + f.name;
    chip.append(open, remove);
    row.append(chip);
  });
}
file.onchange = () => {
  const files = Array.from(file.files || []);
  file.value = "";
  if (attach(files) && dialog.open) dialog.close();
};
const checkPopup = () => {
  if (csrf) void session();
};
const revisions = new WeakMap<Message, Revision>();
const revisionChip = byId<HTMLButtonElement>("revision");
let revisionId: number | undefined;
function targetDocument(target?: Revision) {
  if (target && (task || current.model.kind !== "chat")) {
    info("Finish the current reply and select Chat to revise.");
    return;
  }
  revisionId = target?.id;
  revisionChip.hidden = !target;
  revisionChip.textContent = target ? "Revise · " + target.name + " ×" : "";
  if (target) {
    revisionChip.ariaLabel = "Remove revision target " + target.name;
    prompt.focus();
  }
}
revisionChip.onclick = () => targetDocument();
const filesTool = filesPane(
  checkPopup,
  () => ({
    pending: current.files,
    sent: [
      ...new Set(current.lines.flatMap((line) => line.originals || [])),
    ].filter((f) => !current.files.includes(f)),
    replies: current.lines
      .flatMap((line, i) =>
        line.role === "assistant" && line.content
          ? [
              new File(
                [line.content + references(line.sources)],
                "Reply " + (i + 1) + " · " + (line.model || "Studio") + ".md",
                { type: "text/markdown" },
              ),
            ]
          : [],
      )
      .reverse(),
  }),
  attach,
  targetDocument,
  persist,
);
byId("documents").onclick = filesTool.show;
const browserTool = browserPane(
  checkPopup,
  async (query, scope, signal) => {
    const response = await api("search", { query, scope }, signal, "");
    return (await response.json()).sources;
  },
  async (url, signal) => (await api("read", { url }, signal, "")).json(),
  (text) => {
    if (task || !current) return false;
    const value = [prompt.value, text].filter(Boolean).join("\n\n");
    if (value.length > prompt.maxLength) return false;
    prompt.value = value;
    current.fromBrowser = true;
    resize();
    return true;
  },
  attachOne,
  persist,
  async (body, signal) => (await api("browser", body, signal, "")).json(),
  () => {
    if (
      task ||
      leaving ||
      dialog.open ||
      current.search ||
      revisionId !== undefined ||
      current.files.length ||
      !current.model.images ||
      current.model.kind !== "chat"
    ) {
      info("Use a vision chat model with no other attachments or search.");
      return;
    }
    void submit(undefined, { step: { action: "look" } });
  },
);
messages.addEventListener("click", (event) => {
  const cite = event.target;
  if (
    !event.isTrusted ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(cite instanceof HTMLAnchorElement) ||
    !cite.classList.contains("citation") ||
    cite.protocol !== "https:"
  )
    return;
  event.preventDefault();
  browserTool.open({
    title: cite.title,
    url: cite.href,
    snippet: "",
    date: "",
  });
});
document.addEventListener("dragover", (e) => {
  if (e.target instanceof Element && e.target.closest(".studio-pane")) return;
  if (!e.dataTransfer?.types.includes("Files")) return;
  e.preventDefault();
  if (!task && !dialog.open) main.classList.add("dragging");
});
document.addEventListener("dragleave", (e) => {
  if (!e.relatedTarget) main.classList.remove("dragging");
});
document.addEventListener("drop", (e) => {
  main.classList.remove("dragging");
  if (!e.dataTransfer?.files.length) return;
  e.preventDefault();
  if (!dialog.open) attach(Array.from(e.dataTransfer.files));
});
prompt.addEventListener("paste", (e) => {
  if (e.clipboardData?.files.length) {
    e.preventDefault();
    attach(Array.from(e.clipboardData.files));
  }
});
async function prepare(m: Model, draft: string, files: File[]) {
  let content = draft.trim();
  const data: string[] = [];
  let videos = 0;
  for (const f of files) {
    const video = f.type.startsWith("video/");
    if (video || f.type.startsWith("image/")) {
      if (
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
          "video/mp4",
          "video/webm",
          "video/quicktime",
        ].includes(f.type)
      )
        throw new Error("Use PNG, JPEG, WebP, MP4, MOV or WebM.");
      if (video && (!m.video || ++videos > 1))
        throw new Error("Choose Kimi K3.1 Pro for one video up to 5 minutes.");
      data.push(
        await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("File read failed."));
          reader.readAsDataURL(f);
        }),
      );
    } else {
      if (m.kind !== "chat") throw new Error("Choose Chat to read documents.");
      const text = await readText(f);
      content += "\n\nFile " + f.name + "\n" + text;
    }
  }
  if (content.length > (m.kind === "chat" ? textLimit : 4000))
    throw new Error("Shorten the prompt or attached text.");
  if (data.length - videos > m.images || (m.required && !data.length))
    throw new Error(m.description + ". Check the number of images.");
  return {
    role: "user" as const,
    content: content || "Analyze the attached file.",
    files: data,
    originals: files,
    draft,
  };
}
function following() {
  return (
    messages.scrollHeight - messages.scrollTop - messages.clientHeight < 90
  );
}
function scroll() {
  messages.scrollTop = messages.scrollHeight;
}
function revisit(index: number, mode: "edit" | "fork" | "retry") {
  if (task) return;
  const input = current.lines[index];
  if (!input || input.role !== "user") return;
  const next: Conversation = {
    lines: current.lines.slice(0, index),
    files: [...(input.originals || [])],
    draft: input.draft ?? input.content,
    model: current.model,
    search: input.search && { ...input.search },
  };
  if (mode === "edit") {
    if (
      !window.confirm(
        "Replace your draft and remove this message and everything after it? You can edit the message before sending.",
      )
    )
      return;
    Object.assign(current, next);
    prompt.value = next.draft;
    activate(current);
  } else activate(next);
  prompt.focus();
  if (mode === "retry") void submit();
}
function proposeStep(line: Message, selected: Model, originals: File[]) {
  const navigate = (target: Navigation) => {
    if (!readyToContinue(line, selected)) return false;
    void submit(undefined, target);
    return true;
  };
  if (
    line.guided &&
    catalog.browser_app &&
    selected.images &&
    selected.kind === "chat"
  ) {
    const visual = browserTool.visual.proposal(
      line.content,
      catalog.browser_app,
      line,
      selected.name,
      (step) => navigate({ step }),
    );
    if (visual) return visual;
  }
  return browserTool.proposal(
    line.content,
    originals,
    selected.name,
    (file) => {
      if (!readyToContinue(line, selected) || !attachOne(file)) return false;
      prompt.value =
        "Review this updated browser view and continue my previous request. Stop when complete.";
      void submit();
      return true;
    },
    line.guided ? navigate : undefined,
  );
}
function render(preservePosition = false) {
  const top = preservePosition && !following() ? messages.scrollTop : undefined;
  const count = current.lines.length;
  const capacity = byId("capacity");
  capacity.textContent =
    count +
    " / 100 messages" +
    (count >= 100
      ? " · Full. Start a new chat."
      : count >= 90
        ? " · Almost full. Save a handoff."
        : "");
  capacity.classList.toggle("warning", count >= 90);
  filesTool.update();
  browserTool.update(
    current.lines
      .slice()
      .reverse()
      .flatMap((l) => l.sources || []),
  );
  const active = Boolean(current.lines.length);
  main.classList.toggle("started", active);
  messages.hidden = !active;
  messages.replaceChildren();
  for (const [index, line] of current.lines.entries()) {
    const item = el("article", line.role);
    if (line.role === "assistant") {
      item.append(el("b", "", line.model));
      const selected = current.model;
      const proposal =
        !task &&
        line.allowProposal &&
        !line.proposed &&
        line.content &&
        index === current.lines.length - 1
          ? proposeStep(
              line,
              selected,
              current.lines[index - 1]?.originals || [],
            )
          : undefined;
      if (proposal) line.proposed = true;
      const visible = line.proposed
        ? line.content.replace(stepFence, "").trim()
        : line.content;
      if (visible) item.append(markdown(visible, line.sources));
      if (line.sources?.length)
        item.append(
          sourceList(
            line.sources,
            line.search?.query || "Browser",
            browserTool.open,
          ),
        );
      if (line.job) {
        for (const url of line.links || []) {
          const preview = line.job.kind === "image" ? el("img") : el("video");
          if (preview instanceof HTMLVideoElement) preview.controls = true;
          else preview.alt = "Generated image";
          preview.src = url;
          item.append(preview, link("Open result ↗", url));
        }
        if (!task)
          item.append(button("Refresh result", () => resume(line), "subtle"));
      }
      if (line.note) item.append(el("small", "run-status", line.note));
      if (line.content) {
        if (proposal) item.append(proposal);
        else if (line.proposed)
          item.append(el("small", "", "Browser step closed"));
        const text = line.content + references(line.sources);
        const row = actions(
          button("Copy", () => copy(text)),
          button("Document", () => filesTool.response(text)),
          button("Handoff", () => handoff()),
        );
        if (!line.job) {
          const input = current.lines[index - 1];
          if (
            input?.role === "user" &&
            index === current.lines.length - 1 &&
            selected.kind === "chat"
          )
            row.append(button("Regenerate", () => submit(input)));
          row.append(
            button("Retry in new chat", () => revisit(index - 1, "retry")),
          );
        }
        const original = revisions.get(line);
        if (original && !task && index === current.lines.length - 1) {
          const next = replacement(line.content);
          if (next) {
            function dismiss() {
              revisions.delete(line);
              review.remove();
            }
            const review = actions(
              button(
                "Apply revision",
                () => {
                  if (!filesTool.apply(original, next))
                    info(
                      "The document changed or closed. Request a fresh revision.",
                    );
                  dismiss();
                },
                "primary",
              ),
              button("Dismiss revision", dismiss),
            );
            item.append(review);
          }
        }
        item.append(row);
      }
    } else {
      item.textContent = line.draft ?? line.content;
      if (line.search)
        item.append(
          el(
            "small",
            "",
            (line.search.scope === "news" ? "News" : "Web") +
              " · " +
              line.search.query,
          ),
        );
      for (const original of line.originals || []) {
        const open = button(
          original.name,
          () => review(original, attachOne),
          "attachment-link",
        );
        open.prepend(icon("file"));
        item.append(open);
      }
      item.append(
        el("br"),
        button("Edit here", () => revisit(index, "edit")),
        button("Edit in new chat", () => revisit(index, "fork")),
        button("Reuse text", () => {
          prompt.value = line.content;
          resize();
          prompt.focus();
        }),
      );
    }
    messages.append(item);
  }
  if (top === undefined) scroll();
  else messages.scrollTop = top;
}
function busy(controller?: AbortController) {
  task = controller;
  prompt.readOnly = query.readOnly = scope.disabled = Boolean(task);
  send.classList.toggle("busy", Boolean(task));
  send.ariaLabel = send.title = task ? "Stop generation" : "Send message";
  for (const node of document.querySelectorAll<HTMLButtonElement>(
    "button:not(#send,#logout,#expand,#collapse,#scrim,#close,#show-files,#show-browser,.studio-pane button)",
  ))
    node.disabled = Boolean(task);
}
async function stream(response: Response, line: Message) {
  let buffer = "",
    done = false;
  const reader = response
    .body!.pipeThrough(new TextDecoderStream())
    .getReader();
  let target = el("div");
  messages.lastElementChild!.append(target);
  // Coalesce token bursts. The final render also covers stopped and broken streams.
  let timer: number | undefined;
  function paint() {
    timer = undefined;
    const follow = following();
    const rich = markdown(line.content, line.sources);
    target.replaceWith(rich);
    target = rich;
    if (follow) scroll();
  }
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += chunk.value;
      const rows = buffer.split("\n");
      buffer = rows.pop()!;
      for (const row of rows) {
        const part = JSON.parse(row);
        if (part.error) throw new Error(part.error);
        if (part.sources) {
          line.sources = part.sources;
          if (line.note) line.note = quips[0];
          const status =
            messages.lastElementChild!.querySelector(".run-status");
          if (status) status.textContent = line.note || "";
        }
        if (part.text) {
          if (!line.content)
            messages.lastElementChild!.querySelector(".run-status")?.remove();
          line.content += part.text;
          timer ??= window.setTimeout(paint, 80);
        }
        if (part.truncated) line.note = "Output limit reached.";
        if (part.usage)
          line.note =
            (line.note === "Output limit reached." ? line.note + " " : "") +
            (part.usage.prompt_tokens || 0) +
            " input · " +
            (part.usage.completion_tokens || 0) +
            " output tokens";
        if (part.done) done = true;
      }
    }
  } finally {
    window.clearTimeout(timer);
  }
  if (!done) throw new Error("The response ended early.");
  if (line.note && quips.includes(line.note)) line.note = "";
}
async function poll(line: Message, signal: AbortSignal) {
  const job = line.job!;
  for (let i = 0; i < 240; i++) {
    if (signal.aborted) return;
    const result = await (
      await api(
        "job",
        { model: job.model, request_id: job.request_id, action: "poll" },
        signal,
      )
    ).json();
    if (result.status === "COMPLETED") {
      line.links = result.links;
      line.note =
        "Links expire in an hour. Refresh to renew." +
        (result.seed != null ? " Seed " + result.seed : "");
      return;
    }
    if (!["IN_PROGRESS", "IN_QUEUE"].includes(result.status)) {
      line.note = "Run " + result.status.toLowerCase() + ".";
      return;
    }
    line.note =
      result.status === "IN_QUEUE"
        ? "Waiting for a spot in the pack…"
        : "Generating " + job.kind + "…";
    render();
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  line.note = "Still running. Refresh to check again.";
}
async function failure(line: Message, e: unknown, signal: AbortSignal) {
  line.note = e instanceof Error ? e.message : "Request failed.";
  if (signal.aborted) {
    line.note = "Stopped locally. Check usage before retrying.";
    if (line.job) {
      const { model, request_id } = line.job;
      try {
        await api("job", { model, request_id, action: "cancel" });
        line.note = "Cancellation requested. Refresh to check.";
      } catch {
        line.note = "Cancellation unconfirmed. Check XField.";
      }
    }
  }
}
async function resume(line: Message) {
  if (task) return;
  const controller = new AbortController();
  busy(controller);
  try {
    await poll(line, controller.signal);
  } catch (e) {
    await failure(line, e, controller.signal);
  } finally {
    busy();
    render();
  }
}
const quips = [
  "Sniffing out the details…",
  "Romulus found a lead. Remus found a stick…",
  "Cross-checking the paw prints…",
  "Asking the pack for a second sniff…",
  "Checking the fine print. With a nose print…",
];
const tracking = [
  "Sniffing out sources…",
  "Checking the web for fresh tracks…",
  "Checking one last lead. Probably a squirrel…",
];
type Navigation = { url: string } | { query: string } | { step: LiveStep };
function readyToContinue(line: Message, selected: Model) {
  if (
    task ||
    leaving ||
    current.lines.at(-1) !== line ||
    current.model !== selected ||
    selected.kind !== "chat" ||
    current.files.length ||
    prompt.value ||
    current.search ||
    revisionId !== undefined ||
    dialog.open
  ) {
    info("The draft or chat changed. Send your instructions to continue.");
    return false;
  }
  return true;
}

function reviewConnectedTab() {
  const tab = browserTool.tabReview();
  if (!tab) return false;
  const model = current.model,
    chat = current,
    draft = prompt.value;
  openDialog("Share this connected tab?");
  const approve = button("Share and send", () => {}, "primary");
  approve.onclick = (event) => {
    if (
      !event.isTrusted ||
      !approve.isConnected ||
      !dialog.open ||
      current !== chat ||
      current.model !== model ||
      prompt.value !== draft ||
      task
    )
      return;
    const file = tab.take();
    if (!file) {
      info("The tab changed. Close this view and review it again.");
      return;
    }
    if (!attachOne(file)) return;
    dialog.close();
    void submit();
  };
  content.append(
    el(
      "p",
      "",
      "Review the page text and controls to share with " +
        model.name +
        " for one reply.",
    ),
    el("pre", "tab-review", tab.contents),
    actions(
      approve,
      button("Cancel", () => dialog.close()),
    ),
  );
  return true;
}

function reviewLink(url: URL) {
  const draft = prompt.value,
    chat = current,
    selected = current.model;
  const github = url.hostname === "github.com";
  const live = selected.images > 0 && url.href === catalog.browser_app;
  openDialog(
    live
      ? "Start desktop browser?"
      : github
        ? "Open public repository?"
        : "Open public page?",
  );
  const proceed = (read: boolean) => {
    if (
      task ||
      leaving ||
      !dialog.open ||
      current !== chat ||
      current.model !== selected ||
      prompt.value !== draft
    )
      return;
    dialog.close();
    void submit(
      undefined,
      read
        ? live
          ? { step: { action: "launch", url: url.href } }
          : { url: url.href }
        : false,
    );
  };
  const approve = button("Open and send", () => {}, "primary");
  approve.onclick = (event) => {
    if (event.isTrusted) proceed(true);
  };
  content.append(
    el("strong", "page-origin", url.href),
    el(
      "p",
      "",
      live
        ? "Launch the configured app in isolated Chromium. Share a screenshot with " +
            selected.name +
            " for one reply. Each further step needs your approval."
        : (github
            ? "Browser will read public GitHub files and the README when available. "
            : "Browser will read the public page without your sign-in. ") +
            "Send the result with your prompt to " +
            selected.name +
            " for one reply. Each further step needs your approval.",
    ),
    ...(github
      ? [
          el(
            "small",
            "",
            catalog.browser_app && selected.images
              ? "Interactive desktop available for " + catalog.browser_app
              : "Reader can inspect files. Running a visual app requires a configured desktop browser and vision model.",
          ),
        ]
      : []),
    actions(
      approve,
      button("Send text only", () => proceed(false)),
      button("Cancel", () => dialog.close()),
    ),
  );
}
async function submit(replay?: Message, navigation?: Navigation | false) {
  if (task) {
    task.abort();
    return;
  }
  if (!current || catalog.source === "offline") {
    connect();
    return;
  }
  if (
    replay &&
    (current.lines.at(-2) !== replay || current.model.kind !== "chat")
  )
    return;
  if (
    !replay &&
    navigation === undefined &&
    current.model.kind === "chat" &&
    !current.search &&
    revisionId === undefined &&
    !browserData(current.files).browser
  ) {
    const link = promptLink(prompt.value);
    const target = link && browserTool.destination(link);
    if (target) {
      reviewLink(target);
      return;
    }
    if (driveRequest(prompt.value) && reviewConnectedTab()) return;
  }
  const previous = replay ? current.lines.at(-1) : undefined;
  const search = replay
    ? replay.search
    : current.model.kind === "chat"
      ? current.search
      : undefined;
  if (search && !search.query.trim()) {
    const value = prompt.value.trim();
    if (value && value.length <= 300) {
      query.value = search.query = value.replace(/\s+/g, " ");
      info("Review the search terms above, then send again.");
    } else info("Enter the public search terms to use for this message.");
    query.focus();
    return;
  }
  if (
    !replay &&
    !navigation &&
    !prompt.value.trim() &&
    !current.files.length &&
    !search
  ) {
    prompt.focus();
    info("Enter a prompt or attach a file.");
    return;
  }
  const m = current.model,
    controller = new AbortController();
  const draft =
      prompt.value ||
      (navigation
        ? "Use this browser result to continue my previous request. Stop when complete."
        : ""),
    files = replay?.originals || [...current.files];
  const revision =
    replay || revisionId === undefined ? undefined : filesTool.snapshot();
  if (!replay && revisionId !== undefined) {
    if (
      m.kind !== "chat" ||
      !revision ||
      revision.id !== revisionId ||
      !revision.text.trim() ||
      !draft.trim()
    ) {
      info("Select Chat and enter an instruction for the open document.");
      return;
    }
    if (
      files.length >= 10 ||
      files.reduce((n, f) => n + f.size, 0) + new Blob([revision.text]).size >
        20000000
    ) {
      info("Make room for the document in the attachment limit.");
      return;
    }
    files.push(
      new File([revision.text], revision.name + ".md", {
        type: "text/markdown",
      }),
    );
  }
  const line: Message = {
    role: "assistant",
    model: m.name,
    content: "",
    note: search ? tracking[0] : quips[0],
    search,
  };
  let ticker: number | undefined;
  try {
    info("");
    busy(controller);
    let screen;
    if (navigation && current.lines.length >= 100)
      throw new Error("Start a new chat to continue.");
    if (navigation && "step" in navigation) {
      if (!m.images || files.some((f) => mediaFile(f)))
        throw new Error(
          "Use a vision model without other media for this step.",
        );
      info("Tracking the desktop view…");
      screen = await browserTool.visual.run(
        navigation.step,
        line,
        controller.signal,
      );
    } else if (navigation) {
      if (files.length >= 10)
        throw new Error("Make room for a browser attachment first.");
      info(
        "url" in navigation ? "Following the link…" : "Sniffing out sources…",
      );
      const result = await browserTool.explore(navigation, controller.signal);
      if (controller.signal.aborted || leaving) return;
      if (files.reduce((n, f) => n + f.size, result.size) > 20000000)
        throw new Error(
          "Make room for the browser result in your attachments.",
        );
      files.push(result);
    }
    if (!replay && files.length) info("Reading attachments in this tab…");
    const input =
      replay ??
      (await prepare(m, draft.trim() ? draft : search?.query || draft, files));
    info("");
    if (m.kind !== "chat" && !draft.trim())
      throw new Error("Describe the image or video first.");
    if (controller.signal.aborted) return;
    const lines =
      m.kind === "chat"
        ? [
            ...(replay ? current.lines.slice(0, -2) : current.lines).filter(
              (l) => l.content && !l.job && !l.mediaPrompt,
            ),
            input,
          ]
        : [input];
    const shared = browserData(files);
    const guided =
      m.kind === "chat" &&
      !!(
        navigation ||
        replay?.guided ||
        (!replay && navigation !== false && driveRequest(draft)) ||
        current.lines.some((l) => l.guided)
      );
    line.guided = guided;
    const research =
      m.kind === "chat" &&
      !!(
        guided ||
        search ||
        shared.browser ||
        (!replay && current.fromBrowser) ||
        lines.some((l: Message) => l.research || l.search || l.sources?.length)
      );
    const body = {
      model: m.id,
      ...select(m),
      search,
      ...shared,
      ...(research ? { browser: true } : {}),
      messages: lines.map((entry: Message) => ({
        role: entry.role,
        content:
          entry.content +
          references(entry.sources) +
          (revision && entry === input
            ? "\n\nFor a rewrite of the last document, return only the entire revised Markdown in a fenced document block. For discussion, answer normally."
            : ""),
        files: entry.files,
      })),
    };
    if (screen) {
      // Screen bytes and the worker revision stay out of durable history and exports.
      const latest = body.messages.at(-1)!;
      latest.content += "\n\n" + screen.label;
      latest.files = [screen.image];
    }
    if (lines.length > 100 || new Blob([JSON.stringify(body)]).size > 29000000)
      throw new Error(
        "This chat is full. Start a new chat with a shorter handoff.",
      );
    if (!conversations.includes(current)) {
      if (conversations.length >= 30)
        throw new Error("Remove a chat before starting another.");
      conversations.unshift(current);
    }
    if (previous) current.lines.splice(-1, 1, line);
    else {
      if (current.lines.length >= 100)
        throw new Error("Start a new chat to continue.");
      current.lines.push(
        { ...input, search, research, guided, mediaPrompt: m.kind !== "chat" },
        line,
      );
      prompt.value = "";
      resize();
      current.files = [];
      attachments();
    }
    history();
    render();
    busy(controller);
    let beat = 0;
    ticker = window.setInterval(() => {
      if (line.content || line.job) return;
      const words = search && !line.sources ? tracking : quips;
      line.note = words[++beat % words.length];
      const pending = messages.lastElementChild?.querySelector(".run-status");
      if (pending) pending.textContent = line.note || "";
    }, 3700);
    const response = await api("run", body, controller.signal);
    if (m.kind === "chat") await stream(response, line);
    else {
      const { request_id } = await response.json();
      line.job = { model: m.id, request_id, kind: m.kind };
      await poll(line, controller.signal);
    }
    if (!replay) current.fromBrowser = undefined;
    line.allowProposal =
      research && !line.note?.startsWith("Output limit reached.");
    if (revision && !line.note?.startsWith("Output limit reached."))
      revisions.set(line, revision);
  } catch (e) {
    if (current.lines.includes(line)) {
      await failure(line, e, controller.signal);
      if (previous) {
        current.lines.splice(-1, 1, previous);
        info(line.note || "Regeneration failed.");
      } else if (!line.content && !line.job) {
        current.lines.splice(-2);
        if (!current.lines.length)
          conversations.splice(conversations.indexOf(current), 1);
        if (!prompt.value) prompt.value = draft;
        current.files = revision ? files.slice(0, -1) : files;
        attachments();
        resize();
        history();
        info(line.note || "Request failed.");
      }
    } else if (!leaving) {
      if (controller.signal.aborted) info("Stopped. Your draft is unchanged.");
      else error(e);
    }
  } finally {
    window.clearInterval(ticker);
    if (!leaving) {
      if (revision && current.lines.includes(line)) targetDocument();
      if (!replay && search && current.lines.includes(line)) {
        current.search = undefined;
        searchDisplay();
      }
      busy();
      render(true);
      persist();
    }
  }
}
function resize() {
  prompt.style.height = "";
  if (prompt.scrollHeight > prompt.clientHeight)
    prompt.style.height = prompt.scrollHeight + "px";
}
byId("new").onclick = newChat;
byId("search").onclick = search;
byId("connect").onclick = connect;
byId("library").onclick = byId("picker").onclick = () => showLibrary();
byId("controls").onclick = editSettings;
byId("handoff").onclick = byId("exchange").onclick = () => handoff();
byId("close").onclick = () => dialog.close();
dialog.onclose = () => {
  if (!dialog.open) {
    content.replaceChildren();
    if (current) filesTool.update();
    persist();
  }
};
byId("expand").onclick = () => {
  document.body.classList.remove("closed");
  document.body.classList.add("open");
};
byId("collapse").onclick = () => {
  hideRail();
  document.body.classList.add("closed");
};
byId("scrim").onclick = hideRail;
byId("attach").onclick = () => file.click();
byId("logout").onclick = async () => {
  browserTool.visual.reset();
  try {
    await api("logout", {}, undefined, "");
    await exit();
  } catch (e) {
    error(e);
  }
};
byId("modes")
  .querySelectorAll("button")
  .forEach(
    (b) =>
      (b.onclick = () => {
        const kind = b.dataset.mode as Kind;
        if (kind === current.model.kind) return showLibrary(kind);
        const match = catalog.models.find((m) => m.kind === kind);
        if (match) {
          modelChange(match);
          info("");
          prompt.focus();
        } else showLibrary(kind);
      }),
  );
send.onclick = () => submit();
prompt.oninput = () => {
  resize();
  if (
    revisionId === undefined &&
    filesTool.visible() &&
    current.model.kind === "chat" &&
    /\b(?:revise|rewrite|shorten|edit|expand|redraft|reword|condense)\b[^.!?\n]{0,48}\b(?:document|draft|introduction|intro|conclusion|section|paragraph|report|letter)\b/i.test(
      prompt.value,
    )
  )
    targetDocument(filesTool.snapshot());
};
prompt.onkeydown = (e) => {
  if (
    e.key === "Enter" &&
    !e.shiftKey &&
    !e.isComposing &&
    !matchMedia("(pointer:coarse)").matches
  ) {
    e.preventDefault();
    if (!task && current) void submit();
  }
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hideRail();
  if (
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === "k" &&
    !task &&
    current &&
    !dialog.open
  ) {
    e.preventDefault();
    newChat();
    persist();
    prompt.focus();
  }
});
byId("clear-studio").onclick = async () => {
  if (
    !window.confirm(
      "Clear all Studio chats, drafts, files and preferences in this browser and disconnect this tab?",
    )
  )
    return;
  await clear();
  location.reload();
};
window.addEventListener("pagehide", leave);
for (const event of ["input", "change", "click"])
  document.addEventListener(event, (e) => {
    if (
      e.target instanceof Element &&
      !e.target.closest("a, .studio-pane, #dialog, #logout, #clear-studio")
    )
      persist();
  });
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && csrf) void session();
});
terrain(byId("terrain"));
async function restoreWork() {
  try {
    const grant = await (await api("storage", {}, undefined, "")).json();
    const store = await workspace(
      grant,
      catalog.models,
      () => {
        leave();
        location.reload();
      },
      storageNotice,
      saving,
    );
    if (leaving) {
      store.close();
      return;
    }
    const saved = store.work;
    if (saved) {
      for (const [id, s] of saved.preferences) preferences.set(id, s);
      conversations.push(
        ...saved.chats.filter(
          (c) => c.lines.length || c.draft || c.files.length || c.search,
        ),
      );
      if (saved.chats[0]) activate(saved.chats[0]);
      await filesTool.restore(saved);
      browserTool.restore(saved.address, saved.pane === "browser");
    }
    local = store;
  } catch {
    if (!leaving)
      storageNotice(
        "Browser storage unavailable. Work stays in this tab only. Export before leaving.",
      );
  }
}
async function init() {
  main.inert = true;
  byId("rail").inert = true;
  if (await session()) await loadModels("");
  if (leaving) return;
  const covered =
    document.body.classList.contains("docked") &&
    matchMedia("(max-width: 879px)").matches;
  main.inert = covered;
  byId("rail").inert = covered;
  if (!current && document.body.contains(main)) {
    openDialog("Studio unavailable");
    content.append(
      el("p", "", byId("notice").textContent || "Check your connection."),
      button("Retry", () => location.reload(), "primary"),
      link("Back to CRM", "/?open=crm"),
    );
    byId("close").hidden = true;
    dialog.oncancel = (e) => e.preventDefault();
    main.inert = true;
    byId("rail").inert = true;
  }
}
void init();
