import { sourceFor, restoreSource } from "./studio-drive";
import { fitChats } from "./studio-history";
import type { Conversation, Message } from "./studio";
import type { Model, Settings } from "./studio-ui";
import { studioDB } from "./studio-privacy";

const limit = 32 * 1024 * 1024;
const encoder = new TextEncoder();
const savedFiles = new WeakMap<File, Promise<string>>();
async function fileData(file: File) {
  // Browser attachments were just serialized here in the tab. Keep the known
  // text instead of starting another asynchronous FileReader before navigation.
  const source = sourceFor(file);
  if (source?.contents)
    return { name: file.name, type: file.type, data: "", source };
  let data = savedFiles.get(file);
  if (!data) {
    data = new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("File unavailable"));
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.readAsDataURL(file);
    });
    savedFiles.set(file, data);
  }
  return {
    name: file.name,
    type: file.type,
    data: await data,
    source,
  };
}
type StoredFile = Awaited<ReturnType<typeof fileData>>;
function unpack({ name, type, data, source }: StoredFile) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const file = new File([source?.contents ?? bytes], name, { type });
  savedFiles.set(file, Promise.resolve(data));
  restoreSource(file, source);
  return file;
}

// Allowlist the durable fields. A provider job is refreshable by ID. Neither its
// result links nor live browser controls, tool proposals or credentials are saved.
async function turn(line: Message) {
  const {
    role,
    content,
    model,
    draft,
    search,
    sources,
    mediaPrompt,
    job,
    originals = [],
  } = line;
  return {
    role,
    content,
    model,
    draft,
    search,
    sources,
    mediaPrompt,
    job,
    research: line.research,
    originals: await Promise.all(originals.map(fileData)),
  };
}
async function chat(value: Conversation) {
  const { draft, search, model, files, lines } = value;
  return {
    draft,
    search,
    model: model.id,
    fromBrowser: value.fromBrowser,
    files: await Promise.all(files.map(fileData)),
    lines: await Promise.all(lines.map(turn)),
  };
}

function setting([id, s]: [string, Settings]) {
  const { max_tokens, temperature, effort, options } = s;
  const safe = Object.fromEntries(
    Object.entries(options).filter(
      ([name, v]) =>
        [
          "image_size",
          "resolution",
          "duration",
          "audio",
          "num_inference_steps",
          "guidance_scale",
          "seed",
        ].includes(name) && ["number", "string", "boolean"].includes(typeof v),
    ),
  );
  return { id, max_tokens, temperature, effort, options: safe };
}
type DocumentState = {
  name: string;
  text: string;
  editing: boolean;
  draftIndex: number;
};
type Snapshot = {
  chats: Awaited<ReturnType<typeof chat>>[];
  drafts: StoredFile[];
  editor?: DocumentState;
  pane: string;
  address: string;
  settings: ReturnType<typeof setting>[];
};
export type Work = {
  chats: Conversation[];
  drafts: File[];
  editor?: DocumentState;
  pane: string;
  address: string;
  preferences: Map<string, Settings>;
};
function restore(data: Snapshot, models: Model[]): Work {
  const preferences = new Map<string, Settings>();
  for (const pref of data.settings) {
    const { id, max_tokens, temperature, effort, options } = pref;
    const model = models.find((m) => m.id === id);
    if (
      model &&
      (model.kind !== "chat" || (max_tokens > 0 && max_tokens <= model.output))
    )
      preferences.set(id, {
        max_tokens,
        temperature,
        effort,
        options,
        system: "",
      });
  }
  const chats = data.chats.map(
    ({ draft, search, files, model, lines, fromBrowser }) => ({
      fromBrowser,
      draft,
      search,
      files: files.map(unpack),
      model: models.find((m) => m.id === model) || models[0]!,
      lines: lines.map(({ originals, ...line }) => {
        const files = originals
          .filter((f) => /^(image|video)\//.test(f.type))
          .map((f) => "data:" + f.type + ";base64," + f.data);
        return {
          ...line,
          files,
          originals: originals.map(unpack),
          note: line.job
            ? "Result links expire in an hour. Refresh result to renew."
            : undefined,
        };
      }),
    }),
  );
  return {
    chats,
    preferences,
    drafts: data.drafts.map(unpack),
    editor: data.editor,
    pane: data.pane,
    address: data.address,
  };
}

type Envelope = { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer };
const table = "workspace";
function connect() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(studioDB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(table);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function load(db: IDBDatabase, owner: string) {
  return new Promise<Envelope | undefined>((resolve, reject) => {
    const request = db.transaction(table).objectStore(table).get(owner);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function workspace(
  grant: { owner: string; key: string },
  models: Model[],
  revoked: () => void,
  report: (note: string) => void,
  progress: (text: string) => void,
) {
  if (!/^[a-f0-9]{64}$/.test(grant.key) || !/^[a-f0-9]{64}$/.test(grant.owner))
    throw new Error();
  const owner = grant.owner;
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(grant.key.match(/../g)!, (v) => parseInt(v, 16)),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const db = await connect();
  let closed = false,
    version = 0;
  function close() {
    closed = true;
    db.close();
  }
  db.onversionchange = () => {
    close();
    revoked();
  };
  let work: Work | undefined;
  try {
    const saved = await load(db, owner);
    if (saved) {
      const plain = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: saved.iv },
        key,
        saved.data,
      );
      work = restore(JSON.parse(new TextDecoder().decode(plain)), models);
    }
  } catch {
    report(
      "Could not restore the previous session. Its local copy was cleared.",
    );
  }
  if (!work && !closed)
    db.transaction(table, "readwrite").objectStore(table).clear();
  async function save(value: Work) {
    if (closed) return;
    const ticket = ++version;
    progress("Saving…");
    try {
      const data: Snapshot = {
        chats: [],
        settings: Array.from(value.preferences, setting),
        pane: value.pane,
        address: value.address,
        editor: value.editor,
        drafts: await Promise.all(value.drafts.map(fileData)),
      };
      const space = limit - encoder.encode(JSON.stringify(data)).length;
      if (space < 0) throw new Error();
      const fit = await fitChats(
        value.chats,
        space,
        chat,
        (item) => item.lines[0]?.content || item.draft || "Current chat",
        () => !closed && ticket === version,
      );
      if (!fit || closed || ticket !== version) return;
      const { chats, omitted } = fit;
      data.chats = chats;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        encoder.encode(JSON.stringify(data)),
      );
      if (closed || ticket !== version) return;
      const tx = db.transaction(table, "readwrite");
      tx.objectStore(table).put({ iv, data: encrypted }, owner);
      tx.onabort = () => {
        if (ticket === version && !closed)
          report(
            "Studio could not save locally. Export your work before leaving.",
          );
      };
      tx.oncomplete = () => {
        if (closed || ticket !== version) return;
        if (!omitted.length) progress("Saved locally");
        else
          report(
            "32 MiB limit. Left out of local history: " + omitted.join(", "),
          );
      };
    } catch {
      if (!closed && ticket === version)
        report(
          "Studio could not save locally. Export your work before leaving.",
        );
    }
  }
  return { work, save, close };
}
