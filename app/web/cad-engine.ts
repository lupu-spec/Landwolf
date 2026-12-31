// SPDX-License-Identifier: GPL-3.0-only
// A dedicated worker, with the same OpenSCAD runtime and library layout as CADAM.
import { unzipSync } from "fflate";
import openscad from "../vendor/cadam/src/vendor/openscad-wasm/openscad.js";
import wasmBinary from "../vendor/cadam/src/vendor/openscad-wasm/openscad.wasm";
import font from "../vendor/cadam/public/Geist-Regular.ttf";
import bosl from "../vendor/cadam/public/libraries/BOSL.zip";
import bosl2 from "../vendor/cadam/public/libraries/BOSL2.zip";
import mcad from "../vendor/cadam/public/libraries/MCAD.zip";
import parseParameters from "cadam-customizer";
import { MAX_SOURCE } from "./cad-model";

const libraries = {
  BOSL: unzipSync(bosl),
  BOSL2: unzipSync(bosl2),
  MCAD: unzipSync(mcad),
};
const MAX_OUTPUT = 16 * 1024 * 1024;
function parameters(source: string) {
  return parseParameters(source)
    .filter(
      (p) =>
        p.group !== "Hidden" &&
        ["number", "boolean", "string"].includes(p.type) &&
        !p.name.includes("["),
    )
    .slice(0, 64);
}
export type Controls = ReturnType<typeof parameters>;
export type Result =
  | { error: string }
  | {
      kind: "stl" | "dxf";
      preview: string;
      file: Uint8Array<ArrayBuffer>;
      controls: Controls;
      warning: string;
    };

async function render(source: string, flat = false): Promise<Result> {
  if (!source.trim() || source.length > MAX_SOURCE)
    throw Error("Use a nonempty OpenSCAD document up to 64 KiB.");
  let messages = "";
  const log = (line: string) => {
    if (
      messages.length < 4096 &&
      /WARNING:|ERROR:|not a 3D object|empty|Can't open/i.test(line)
    )
      messages += line.slice(0, 500) + "\n";
  };
  const options = { noInitialRun: true, wasmBinary, printErr: log, print: log };
  const { FS, callMain } = await openscad(options);
  FS.mkdir("/fonts");
  FS.writeFile(
    "/fonts/fonts.conf",
    "<fontconfig><dir>/fonts</dir></fontconfig>",
  );
  FS.writeFile("/fonts/Geist-Regular.ttf", font);
  // The inputs here are fixed archives from the checked-in snapshot, never uploads.
  const directories = new Set<string>();
  for (const [name, files] of Object.entries(libraries)) {
    FS.mkdir("/" + name);
    for (const [path, bytes] of Object.entries(files)) {
      if (!path.endsWith(".scad")) continue;
      const parts = path.split("/");
      if (parts.some((part) => !part || part === "." || part === ".."))
        throw Error("Invalid bundled library path.");
      let parent = "/" + name;
      for (const segment of parts.slice(0, -1)) {
        parent += "/" + segment;
        if (!directories.has(parent)) {
          FS.mkdir(parent);
          directories.add(parent);
        }
      }
      FS.writeFile("/" + name + "/" + path, bytes);
    }
  }
  FS.writeFile("/model.scad", source);
  const kind = flat ? "dxf" : "stl";
  const file = "/part." + kind;
  const preview = flat ? "/part.svg" : "/part.off";
  const code = callMain([
    "/model.scad",
    "-o",
    file,
    "-o",
    preview,
    "--backend=manifold",
    "--enable=roof",
  ]);
  if (!flat && messages.includes("not a 3D object"))
    return render(source, true);
  if (code !== 0 || messages.includes("ERROR:"))
    throw Error(
      messages.trim() || "No geometry was produced. Check the source.",
    );
  const data = FS.readFile(file, { encoding: "binary" });
  const visual = FS.readFile(preview, { encoding: "binary" });
  if (
    !data.length ||
    !visual.length ||
    data.length > MAX_OUTPUT ||
    visual.length > MAX_OUTPUT
  )
    throw Error(
      "Empty output or model over 16 MiB. Reduce the resolution or part count.",
    );
  const controls = parameters(source);
  return {
    kind,
    file: new Uint8Array(data),
    preview: new TextDecoder().decode(visual),
    controls,
    warning: messages.trim(),
  };
}
self.onmessage = async ({ data }: MessageEvent<string>) => {
  try {
    self.postMessage(await render(data));
  } catch (error) {
    self.postMessage({
      error:
        error instanceof Error
          ? error.message.slice(0, 4096)
          : "The engine could not render this model.",
    });
  }
};
