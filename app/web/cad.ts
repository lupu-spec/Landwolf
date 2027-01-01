// SPDX-License-Identifier: GPL-3.0-only
import type { Controls, Result } from "./cad-engine";
import { example, MAX_SOURCE, quickPart, setLiteral } from "./cad-model";
import { modelView } from "./cad-view";
import bracket from "../vendor/cadam/benchmarks/04-honeycomb-bracket.scad";
import vase from "../vendor/cadam/benchmarks/01-twisted-hex-vase.scad";
import bolt from "../vendor/cadam/benchmarks/03-hex-bolt-and-nut.scad";

if (window.self !== window.top) document.body.classList.add("embedded");

const models = new Map([
  ["block", quickPart(example)],
  ["bracket", bracket],
  ["vase", vase],
  ["bolt", bolt],
  [
    "plate",
    "width = 90;\nheight = 40;\nradius = 4;\n$fn = 64;\ndifference() {\n  square([width,height]);\n  translate([width/2,height/2]) circle(r=radius);\n}\n",
  ],
]);
const code = document.querySelector("textarea")!;
const canvas = document.querySelector("canvas")!;
const drawing = document.querySelector<HTMLImageElement>("#drawing")!;
const fit = document.querySelector<HTMLButtonElement>("#fit")!;
const sizes = document.querySelector("#size")!;
const hint = document.querySelector("#hint")!;
const command = document.querySelector<HTMLInputElement>("#command")!;
const file = document.querySelector<HTMLInputElement>("#file")!;
const templates = document.querySelector<HTMLSelectElement>("#example")!;
const controls = document.querySelector("#parameters")!;
const run = document.querySelector<HTMLButtonElement>("#render")!;
const output = document.querySelector("output")!;
const save = document.querySelector<HTMLButtonElement>("#save")!;
const download = document.querySelector<HTMLButtonElement>("#export")!;
let worker: Worker | undefined;
let timer: number | undefined;
let view: ReturnType<typeof modelView> | undefined;
let exported: Blob | undefined;
let filename = "part";
let extension = "stl";

function status(message: string, error = false) {
  output.textContent = message;
  output.classList.toggle("error", error);
}
function offer(blob: Blob, suffix: string) {
  // WebKit needs a top-level download when the editor is embedded in Studio.
  const a = window.parent.document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename + "." + suffix;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function finish(discard = false) {
  window.clearTimeout(timer);
  timer = undefined;
  run.textContent = "Render";
  if (discard) {
    worker?.terminate();
    worker = undefined;
  }
}
function invalidate() {
  if (timer !== undefined) finish(true);
  download.disabled = true;
  exported = undefined;
  fit.disabled = true;
  sizes.textContent = "";
  view?.clear();
  drawing.removeAttribute("src");
  drawing.hidden = true;
  canvas.hidden = false;
  hint.textContent = "";
  status("Render to update the preview.");
}
function inputs(params: Controls) {
  controls.replaceChildren();
  for (const p of params) {
    const label = document.createElement("label");
    label.textContent = p.displayName;
    const field = document.createElement(p.options.length ? "select" : "input");
    if (field instanceof HTMLSelectElement) {
      for (const o of p.options)
        field.add(new Option(o.label || String(o.value), String(o.value)));
    } else if (p.type === "boolean") {
      field.type = "checkbox";
      field.checked = p.value === true;
    } else if (p.type === "number") {
      field.type = "number";
      field.required = true;
      field.step = "any";
      if (Number.isFinite(p.range.min)) field.min = String(p.range.min);
      if (Number.isFinite(p.range.max)) field.max = String(p.range.max);
    } else field.maxLength = 160;
    field.value = String(p.value);
    field.oninput = () => {
      invalidate();
      try {
        if (!field.checkValidity() || (p.type === "number" && !field.value))
          throw Error("Check the parameter range.");
        const value =
          field instanceof HTMLInputElement && field.type === "checkbox"
            ? field.checked
            : p.type === "number"
              ? Number(field.value)
              : field.value;
        code.value = setLiteral(code.value, p.name, value);
      } catch (e) {
        status(String(e), true);
      }
    };
    label.append(field);
    controls.append(label);
  }
}
function show(result: Result) {
  finish();
  if ("error" in result) {
    status(result.error, true);
    return;
  }
  inputs(result.controls);
  extension = result.kind;
  exported = new Blob([result.file], {
    type: extension === "stl" ? "model/stl" : "application/dxf",
  });
  download.textContent = "Export " + extension.toUpperCase();
  download.disabled = false;
  status(
    result.warning ||
      "Ready · " + (result.file.length / 1024).toFixed(1) + " KiB",
    Boolean(result.warning),
  );
  if (result.kind === "dxf") {
    sizes.textContent = "2D · mm";
    canvas.hidden = true;
    drawing.hidden = false;
    drawing.src =
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(result.preview);
  } else {
    try {
      view ??= modelView(canvas);
      sizes.textContent = view.show(result.preview);
      fit.disabled = false;
      hint.textContent = "Drag to orbit · Scroll to zoom";
    } catch {
      status("3D view unavailable. Enable WebGL or download the STL.", true);
    }
  }
}
function fail(message: string) {
  finish(true);
  status(message, true);
}
function render() {
  if (timer !== undefined) {
    fail("Render canceled.");
    return;
  }
  invalidate();
  const invalid = controls.querySelector<HTMLInputElement>("input:invalid");
  if (invalid) {
    invalid.reportValidity();
    status("Check the parameter range.", true);
    return;
  }
  if (!code.value.trim() || new Blob([code.value]).size > MAX_SOURCE) {
    status("Use 1 to 65,536 bytes of OpenSCAD source.", true);
    return;
  }
  status("Rendering on this device…");
  run.textContent = "Cancel";
  try {
    worker ??= new Worker("/studio/cad/engine.js", { type: "module" });
    worker.onmessage = (e: MessageEvent<Result>) => show(e.data);
    worker.onerror = () =>
      fail(
        "Could not start the CAD engine. Reload and check your Studio session.",
      );
    timer = window.setTimeout(
      () =>
        fail(
          "Render stopped after 30 seconds. Reduce the complexity and retry.",
        ),
      30000,
    );
    worker.postMessage(code.value);
  } catch {
    fail("This browser could not start the CAD worker.");
  }
}
function load(source: string, stem = "part") {
  invalidate();
  inputs([]);
  code.value = source;
  filename = stem;
  render();
}
code.oninput = () => {
  invalidate();
  inputs([]);
};
code.onkeydown = (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    render();
  }
};
templates.onchange = () => {
  const source = models.get(templates.value);
  if (source) load(source, templates.value);
  templates.value = "";
};
document.querySelector<HTMLButtonElement>("#open")!.onclick = () =>
  file.click();
file.onchange = async () => {
  const chosen = file.files?.[0];
  if (!chosen) return;
  if (!/\.scad$/i.test(chosen.name) || chosen.size > MAX_SOURCE) {
    status("Choose a .scad file no larger than 64 KiB.", true);
    return;
  }
  try {
    load(
      await chosen.text(),
      chosen.name.slice(0, -5).replace(/[^\w-]/g, "_") || "part",
    );
  } catch {
    status(
      "Could not read this file. Paste the SCAD source into the editor.",
      true,
    );
  } finally {
    file.value = "";
  }
};
function create() {
  try {
    load(quickPart(command.value));
  } catch (error) {
    status(String(error), true);
  }
}
command.onkeydown = (e) => {
  if (e.key === "Enter") create();
};
document.querySelector<HTMLButtonElement>("#create")!.onclick = create;
fit.onclick = () => view?.fit();
run.onclick = render;
save.onclick = () =>
  offer(new Blob([code.value], { type: "text/plain" }), "scad");
download.onclick = () => {
  if (exported) offer(exported, extension);
};
command.value = example;
load(quickPart(example), "block");
