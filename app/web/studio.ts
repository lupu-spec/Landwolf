import { byId, element as el } from "./dom";
import { brief, incoming, packet, type Line } from "./studio-handoff";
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
};
type Message = Line & {
  names?: string[];
  mediaPrompt?: boolean;
  note?: string;
  job?: { model: string; request_id: string; kind: Kind };
  links?: string[];
};
type Conversation = {
  lines: Message[];
  model: Model;
  draft: string;
  files: File[];
};
const prompt = byId<HTMLTextAreaElement>("prompt"),
  send = byId<HTMLButtonElement>("send"),
  file = byId<HTMLInputElement>("file");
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
function clear() {
  task?.abort();
  csrf = "";
  key = "";
  preferences.clear();
  conversations.length = 0;
  if (current) {
    current.lines = [];
    current.files = [];
    current.draft = "";
  }
  document.body.replaceChildren();
}
function exit() {
  clear();
  location.replace("/");
}
async function session() {
  try {
    const response = await fetch("/api/session", { cache: "no-store" });
    const s = await response.json();
    if (!s.is_owner || !s.csrf || (csrf && s.csrf !== csrf)) {
      exit();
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
    exit();
    throw new Error("Sign in again.");
  }
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.detail ||
        "Request failed. Check XField before retrying.",
    );
  return response;
}
function modelChange(m: Model) {
  current.model = m;
  byId("model-name").textContent = m.name;
  byId("model-logo").textContent = m.name[0] || "B";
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
      catalog.source === "offline" ? "Connect XField" : "Refresh models",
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
    byId("connection").textContent =
      result.source === "offline" ? "Connect XField" : "XField connected";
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
      "Only the L91 CRM owner can use this workspace. Sending a prompt shares its chat context and attachments with Brutal AI and can use prepaid credits.",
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
  settings(m, select(m), (next) => preferences.set(m.id, next));
}
function history(parent = byId("history"), query = "") {
  parent.replaceChildren();
  for (const chat of conversations) {
    const title = chat.lines[0]?.content.slice(0, 90);
    if (
      !title ||
      !chat.lines.some((l) =>
        l.content.toLowerCase().includes(query.toLowerCase()),
      )
    )
      continue;
    const row = el("div", "row" + (current === chat ? " active" : ""));
    const remove = button("×", () => {
      if (task) {
        info("Stop the current run first.");
        return;
      }
      conversations.splice(conversations.indexOf(chat), 1);
      if (current === chat) newChat();
      else history();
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
  if (current) current.draft = prompt.value;
  current = next;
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
    upload.accept = ".md,.txt,.json,.diff,.patch,.js,.py,.ts,.html,.css,.csv";
    upload.onchange = async () => {
      try {
        const f = upload.files?.[0];
        if (!f) return;
        if (f.size > 2000000) throw new Error("File too large.");
        text.value = incoming(await f.text());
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
    text.value = brief(current.lines, prompt.value, target.value, ask.value);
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
      "Copy or attach the brief in your other chat. Attached text and code are included. Media, result links, key settings and system instructions are excluded. Review before sharing.",
    ),
    actions(
      button("Copy brief", () => copy(text.value), "primary"),
      button("Save .md", () => download("handoff.md", text.value), "subtle"),
    ),
    actions(
      button("Save transcript .json", () =>
        download("conversation.json", packet(current.lines, prompt.value)),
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
function attachments() {
  const row = byId("attachments");
  row.replaceChildren();
  current.files.forEach((f, i) =>
    row.append(
      button(
        f.name + " ×",
        () => {
          current.files.splice(i, 1);
          attachments();
        },
        "subtle",
      ),
    ),
  );
}
file.onchange = () => {
  const next = current.files.concat(Array.from(file.files || []));
  file.value = "";
  if (next.length > 10 || next.reduce((n, f) => n + f.size, 0) > 20000000) {
    info("Attach up to 10 files, 20 MB total.");
    return;
  }
  current.files = next;
  attachments();
  info("");
};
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
      if (f.size > 2000000 || m.kind !== "chat")
        throw new Error("Use a small text or source file in Chat mode.");
      const text = await f.text();
      if (/[\uFFFD]/.test(text) || text.includes(String.fromCharCode(0)))
        throw new Error("Attach UTF-8 text or source code.");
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
    names: files.map((f) => f.name),
  };
}
function scroll() {
  messages.scrollTop = messages.scrollHeight;
}
function answer(node: HTMLElement, text: string) {
  const chunks = text.split("```");
  chunks.forEach((part, i) => {
    if (!(i % 2)) node.append(document.createTextNode(part));
    else {
      const code = part.replace(/^[a-zA-Z0-9+#.-]*\n/, "");
      node.append(
        el("pre", "", code),
        button("Copy code", () => copy(code)),
      );
    }
  });
}
function render() {
  const active = Boolean(current.lines.length);
  main.classList.toggle("started", active);
  messages.hidden = !active;
  messages.replaceChildren();
  for (const line of current.lines) {
    const item = el("article", line.role);
    if (line.role === "assistant") {
      item.append(el("b", "", line.model));
      if (line.content) answer(item, line.content);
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
      if (line.note) item.append(el("small", "", line.note));
      if (line.content)
        item.append(
          button("Copy", () => copy(line.content)),
          button("Handoff", () => handoff()),
        );
    } else {
      item.textContent = line.content;
      if (line.names?.length)
        item.append(el("small", "", line.names.join(" · ")));
      item.append(
        el("br"),
        button("Reuse text", () => {
          prompt.value = line.content;
          resize();
          prompt.focus();
        }),
      );
    }
    messages.append(item);
  }
  scroll();
}
function busy(controller?: AbortController) {
  task = controller;
  prompt.readOnly = Boolean(task);
  send.classList.toggle("busy", Boolean(task));
  send.ariaLabel = send.title = task ? "Stop generation" : "Send message";
  for (const node of document.querySelectorAll<HTMLButtonElement>(
    "button:not(#send,#logout,#expand,#collapse,#scrim,#close)",
  ))
    node.disabled = Boolean(task);
}
async function stream(response: Response, line: Message) {
  let buffer = "",
    done = false;
  const reader = response
    .body!.pipeThrough(new TextDecoderStream())
    .getReader();
  const target = el("div");
  messages.lastElementChild!.append(target);
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += chunk.value;
    const rows = buffer.split("\n");
    buffer = rows.pop()!;
    for (const row of rows) {
      const part = JSON.parse(row);
      if (part.error) throw new Error(part.error);
      if (part.text) {
        const follow =
          messages.scrollHeight - messages.scrollTop - messages.clientHeight <
          90;
        if (!line.content)
          messages.lastElementChild!.querySelector("small")?.remove();
        line.content += part.text;
        target.append(document.createTextNode(part.text));
        if (follow) scroll();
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
  if (!done) throw new Error("The response ended early.");
  if (line.note === "Waiting for XField…") line.note = "";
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
      result.status === "IN_QUEUE" ? "Queued…" : "Generating " + job.kind + "…";
    render();
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  line.note = "Still running. Refresh to check again.";
}
async function failure(line: Message, e: unknown, signal: AbortSignal) {
  line.note = e instanceof Error ? e.message : "Request failed.";
  if (signal.aborted) {
    line.note = "Stopped locally. Check XField for usage.";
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
async function submit() {
  if (task) {
    task.abort();
    return;
  }
  if (!current || catalog.source === "offline") {
    connect();
    return;
  }
  if (!prompt.value.trim() && !current.files.length) {
    prompt.focus();
    info("Enter a prompt or attach a file.");
    return;
  }
  const m = current.model,
    controller = new AbortController();
  const draft = prompt.value,
    files = [...current.files];
  const line: Message = {
    role: "assistant",
    model: m.name,
    content: "",
    note: "Waiting for XField…",
  };
  try {
    info("");
    busy(controller);
    const input = await prepare(m, draft, files);
    if (m.kind !== "chat" && !draft.trim())
      throw new Error("Describe the image or video first.");
    if (controller.signal.aborted) return;
    const lines =
      m.kind === "chat"
        ? [
            ...current.lines.filter(
              (l) => l.content && !l.job && !l.mediaPrompt,
            ),
            input,
          ]
        : [input];
    const body = {
      model: m.id,
      ...select(m),
      messages: lines.map(({ role, content, files }) => ({
        role,
        content,
        files,
      })),
    };
    if (lines.length > 100 || new Blob([JSON.stringify(body)]).size > 29000000)
      throw new Error(
        "This chat is full. Start a new chat with a shorter handoff.",
      );
    if (!conversations.includes(current)) {
      if (conversations.length >= 30)
        throw new Error("Remove a chat before starting another.");
      conversations.unshift(current);
    }
    if (current.lines.length >= 100)
      throw new Error("Start a new chat to continue.");
    current.lines.push({ ...input, mediaPrompt: m.kind !== "chat" }, line);
    prompt.value = "";
    resize();
    current.files = [];
    attachments();
    history();
    render();
    busy(controller);
    const response = await api("run", body, controller.signal);
    if (m.kind === "chat") await stream(response, line);
    else {
      const { request_id } = await response.json();
      line.job = { model: m.id, request_id, kind: m.kind };
      await poll(line, controller.signal);
    }
  } catch (e) {
    if (current.lines.includes(line)) {
      await failure(line, e, controller.signal);
      if (!line.content && !line.job) {
        current.lines.splice(-2);
        if (!current.lines.length)
          conversations.splice(conversations.indexOf(current), 1);
        if (!prompt.value) prompt.value = draft;
        current.files = files;
        attachments();
        resize();
        history();
        info(line.note || "Request failed.");
      }
    } else error(e);
  } finally {
    busy();
    render();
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
  if (!dialog.open) content.replaceChildren();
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
  try {
    await api("logout");
    exit();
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
send.onclick = submit;
prompt.oninput = resize;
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
    prompt.focus();
  }
});
window.addEventListener("pagehide", clear);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && csrf) void session();
});
terrain(byId("terrain"));
async function init() {
  main.inert = true;
  byId("rail").inert = true;
  if (await session()) await loadModels("");
  main.inert = false;
  byId("rail").inert = false;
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
