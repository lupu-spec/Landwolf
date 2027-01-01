// SPDX-License-Identifier: GPL-3.0-only
import { element as el } from "./dom";
import { button, download, link } from "./studio-ui";
import type { Design } from "./cad-description";
import type { Result } from "./cad-engine";
import { modelView } from "./cad-view";

type Solid = Extract<Result, { kind: string }>;
const canvas = el("canvas");
canvas.tabIndex = 0;
canvas.ariaLabel = "3D CAD model. Drag to rotate, scroll or pinch to zoom.";
let viewer: ReturnType<typeof modelView> | undefined;
let active:
  { design: Design; file: Blob; size: string; warning: string } | undefined;
let worker: Worker | undefined;

export function clearCad() {
  worker?.terminate();
  worker = undefined;
  active = undefined;
  viewer?.clear();
}

function compile(source: string, signal: AbortSignal) {
  // Studio serializes work with the same stop button as other replies.
  return new Promise<Solid>((resolve, reject) => {
    signal.throwIfAborted();
    const engine = (worker ??= new Worker("/studio/cad/engine.js", {
      type: "module",
    }));
    function finish() {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      engine.onmessage = null;
      engine.onerror = null;
    }
    function fail(message: string) {
      finish();
      engine.terminate();
      if (worker === engine) worker = undefined;
      reject(new Error(message));
    }
    function stop() {
      fail("CAD generation stopped.");
    }
    const timer = window.setTimeout(
      () => fail("The 30-second render limit was reached. Simplify the part."),
      30000,
    );
    signal.addEventListener("abort", stop, { once: true });
    engine.onerror = () =>
      fail(
        "The CAD engine could not load. Check your LandWolf connection and try again.",
      );
    engine.onmessage = ({ data }: MessageEvent<Result>) => {
      finish();
      if ("error" in data) reject(new Error(data.error.slice(0, 400)));
      else if (data.kind !== "stl")
        reject(
          new Error("The drawing has no solid geometry. Describe a 3D part."),
        );
      else resolve(data);
    };
    engine.postMessage(source);
  });
}

export async function renderCad(design: Design, signal: AbortSignal) {
  const solid = await compile(design.source, signal);
  signal.throwIfAborted();
  let size = "";
  let warning = solid.warning.slice(0, 200);
  try {
    viewer ??= modelView(canvas);
    size = viewer.show(solid.preview);
  } catch {
    warning =
      "Enable WebGL for interactive 3D. The STL and SCAD files are ready.";
  }
  active = {
    design,
    file: new Blob([solid.file], { type: "model/stl" }),
    size,
    warning,
  };
}

export function cadCard(design: Design, show: () => void) {
  const card = el("section", "cad-card");
  card.ariaLabel = "CAD result";
  const row = el("div", "cad-heading");
  row.append(el("strong", "", design.title));
  const tools = el("div", "cad-tools");
  const current = active;
  if (current?.design === design) {
    if (current.size) {
      row.append(el("span", "", current.size));
      const viewport = el("div", "cad-viewport");
      viewport.append(
        canvas,
        el("span", "", "Drag to orbit · Scroll or pinch to zoom"),
      );
      card.append(viewport);
      tools.append(button("Fit view", () => viewer?.fit()));
    }
    if (current.warning) card.append(el("small", "", current.warning));
    // Read the current export only on click. Old replies keep source, not mesh buffers.
    tools.append(
      button(
        "Export STL",
        () => {
          if (active?.design === design)
            download("studio-part.stl", active.file);
        },
        "primary",
      ),
    );
  } else tools.append(button("Show 3D", show, "subtle"));
  tools.append(
    button("Save SCAD", () => download("studio-part.scad", design.source)),
  );
  const details = el("details");
  details.append(
    el("summary", "", "OpenSCAD source"),
    el("pre", "", design.source),
    link("CADAM and OpenSCAD licenses", "/assets/cad-notices.txt"),
  );
  card.prepend(row);
  card.append(tools, details);
  return card;
}
