import { byId, element as el } from "./dom";
export type Kind = "chat" | "image" | "video";
export type Model = {
  id: string;
  name: string;
  kind: Kind;
  page: string;
  context: string;
  output: number;
  description: string;
  efforts: string[];
  temperature: boolean;
  images: number;
  required: boolean;
  video: boolean;
  sizes: string[];
  schema: Record<string, unknown> | null;
};
export type Settings = {
  system: string;
  max_tokens: number;
  effort: string;
  temperature?: number;
  options: Record<string, unknown>;
};
export function defaults(model: Model): Settings {
  const o: Record<string, unknown> = {};
  if (model.sizes.length)
    o[model.kind === "image" ? "image_size" : "resolution"] = model.sizes[0];
  if (model.kind === "video" && model.sizes.length) o.duration = 5;
  return {
    system: "",
    max_tokens: model.kind === "chat" ? Math.min(8192, model.output) : 1024,
    effort: "",
    options: o,
  };
}
export const dialog = byId<HTMLDialogElement>("dialog"),
  content = byId("content");
export function info(text: string) {
  byId(dialog.open ? "feedback" : "notice").textContent = text;
}
export function error(e: unknown) {
  info(e instanceof Error ? e.message : "Please try again.");
}
export function openDialog(name: string) {
  document.body.classList.remove("open");
  byId("dialog-title").textContent = name;
  byId("feedback").textContent = "";
  content.replaceChildren();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
export function button(name: string, fn: () => void, css = "") {
  const b = el("button", css, name);
  b.type = "button";
  b.onclick = fn;
  return b;
}
export function icon(id: string) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#i-" + id);
  svg.append(use);
  svg.setAttribute("aria-hidden", "true");
  return svg;
}
export function link(name: string, url: string) {
  const a = el("a", "", name);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
export function field(name: string, control: HTMLElement) {
  const label = el("label", "", name);
  label.append(control);
  return label;
}
export function tabs(
  values: string[],
  current: string,
  choose: (key: string) => void,
) {
  const row = el("div", "tabs");
  for (const name of values) {
    const b = button(name, () => choose(name));
    b.setAttribute("aria-pressed", String(name === current));
    row.append(b);
  }
  return row;
}
export function modelURL(model: Model) {
  return "https://brutal.ai/en/models/" + model.page;
}
export function actions(...nodes: HTMLElement[]) {
  const row = el("div", "actions");
  row.append(...nodes);
  return row;
}
export function download(filename: string, body: string | Blob) {
  const url = URL.createObjectURL(
    typeof body === "string"
      ? new Blob([body], { type: "text/plain;charset=utf-8" })
      : body,
  );
  const a = el("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    info("Copied to clipboard.");
  } catch {
    info(
      "Clipboard access is unavailable. Select the text or download a file.",
    );
  }
}
export function settings(
  model: Model,
  current: Settings,
  save: (next: Settings) => void,
) {
  openDialog(model.name);
  const form = el("form");
  const n = structuredClone(current),
    o = n.options;
  const readers: (() => void)[] = [];
  function pick(
    label: string,
    values: string[],
    selected: string,
    change: (s: string) => void,
  ) {
    const select = el("select");
    for (const v of values)
      select.add(new Option(v ? v.replaceAll("_", " ") : "Model default", v));
    select.value = selected;
    readers.push(() => change(select.value));
    form.append(field(label, select));
  }
  function number(
    label: string,
    value: unknown,
    min: number,
    max: number,
    step: number,
    required: boolean,
    change: (v: number | undefined) => void,
  ) {
    const control = el("input");
    control.type = "number";
    control.min = String(min);
    control.max = String(max);
    control.step = String(step);
    control.required = required;
    control.placeholder = "Model default";
    if (typeof value === "number") control.value = String(value);
    readers.push(() =>
      change(control.value ? control.valueAsNumber : undefined),
    );
    form.append(field(label, control));
  }
  const advanced = el("textarea");
  const desc = el(
    "p",
    "",
    model.description +
      (model.context ? " · " + model.context + " context" : ""),
  );
  content.append(
    desc,
    link((model.id || "View model") + " ↗", modelURL(model)),
  );
  if (model.kind === "chat") {
    number(
      "Max output tokens",
      n.max_tokens,
      1,
      model.output,
      1,
      true,
      (v) => (n.max_tokens = v!),
    );
    if (model.efforts.length)
      pick(
        "Reasoning effort",
        ["", ...model.efforts],
        n.effort,
        (v) => (n.effort = v),
      );
    if (model.temperature)
      number(
        "Temperature",
        n.temperature,
        0,
        2,
        0.01,
        false,
        (v) => (n.temperature = v),
      );
    const system = el("textarea");
    system.placeholder = "Optional instructions for this model";
    system.value = n.system;
    system.maxLength = 16000;
    form.append(field("System prompt", system));
    readers.push(() => (n.system = system.value));
    form.append(
      el(
        "small",
        "",
        "Output limits include reasoning tokens. Output settings apply to this model. System prompts stay in this tab.",
      ),
    );
  } else {
    const known = model.sizes.length > 0,
      wan = model.page.includes("wan");
    if (known) {
      const key = model.kind === "image" ? "image_size" : "resolution";
      pick("Output size", model.sizes, String(o[key]), (v) => (o[key] = v));
      if (model.kind === "video") {
        number(
          "Seconds",
          o.duration,
          model.page === "minimax-h3" ? 5 : 2,
          15,
          1,
          true,
          (v) => (o.duration = v),
        );
        if (wan)
          pick(
            "Audio",
            ["On", "Off"],
            o.audio === false ? "Off" : "On",
            (v) => (o.audio = v === "On"),
          );
      } else {
        const krea = model.page === "krea-2";
        number(
          "Inference steps",
          o.num_inference_steps,
          krea ? 4 : 10,
          krea ? 20 : 60,
          1,
          false,
          (v) => (o.num_inference_steps = v),
        );
        number(
          "Guidance",
          o.guidance_scale,
          0,
          krea ? 10 : 20,
          0.1,
          false,
          (v) => (o.guidance_scale = v),
        );
        if (krea)
          number(
            "Realism",
            o.realism_strength,
            0,
            2,
            0.1,
            false,
            (v) => (o.realism_strength = v),
          );
      }
      if (model.page !== "happywan-prime-pro")
        number("Seed", o.seed, 0, 4294967295, 1, false, (v) => (o.seed = v));
    }
    if (!wan) {
      const extras = [
        "negative_prompt",
        "negative_audio_prompt",
        "characters",
        "loras",
      ];
      const extra = Object.fromEntries(
        Object.entries(o).filter(([k]) => !known || extras.includes(k)),
      );
      advanced.value = JSON.stringify(extra, null, 2);
      form.append(
        field(
          known
            ? "Advanced JSON · negative prompts or adapters where supported"
            : "Model input JSON",
          advanced,
        ),
      );
      readers.push(() => {
        let values;
        try {
          values = JSON.parse(advanced.value || "{}");
        } catch {
          throw new Error("Enter valid JSON.");
        }
        if (
          !values ||
          Array.isArray(values) ||
          typeof values !== "object" ||
          (known && Object.keys(values).some((k) => !extras.includes(k)))
        )
          throw new Error("Check the model’s extra fields.");
        n.options = known
          ? {
              ...Object.fromEntries(
                Object.entries(o).filter(([k]) => !extras.includes(k)),
              ),
              ...values,
            }
          : values;
      });
    }
    if (model.schema) {
      const details = el("details");
      details.append(
        el("summary", "", "View XField input schema"),
        el("pre", "", JSON.stringify(model.schema, null, 2)),
      );
      form.append(details);
    }
  }
  form.append(
    actions(
      button("Reset", () => settings(model, defaults(model), save), "subtle"),
      button(
        "Save settings",
        () => {
          if (!form.reportValidity()) return;
          try {
            readers.forEach((read) => read());
            save(n);
            dialog.close();
          } catch (e) {
            error(e);
          }
        },
        "primary",
      ),
    ),
  );
  form.onsubmit = (e) => e.preventDefault();
  content.append(form);
}
