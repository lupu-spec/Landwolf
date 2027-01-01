import { build } from "esbuild";
import { unzipSync, zipSync } from "fflate";
import { copyFile, cp, mkdir, readFile, writeFile } from "node:fs/promises";
const output = "landwolf/static";
await mkdir(`${output}/assets`, { recursive: true });
await build({
  entryPoints: ["web/theme-init.ts"],
  bundle: true,
  format: "iife",
  target: "es2022",
  outfile: `${output}/assets/theme-init.js`,
  minify: true,
});
await build({
  entryPoints: ["web/public-theme.ts"],
  bundle: true,
  format: "iife",
  target: "es2022",
  outfile: `${output}/assets/public-theme.js`,
  minify: true,
});
await build({
  entryPoints: ["web/app.ts"],
  bundle: true,
  format: "esm",
  target: "es2022",
  outfile: `${output}/assets/app.js`,
  minify: true,
});
await build({
  entryPoints: ["web/lupuspec.ts"],
  bundle: true,
  format: "iife",
  target: "es2022",
  outfile: `${output}/assets/lupuspec.js`,
  minify: true,
});
await build({
  entryPoints: ["web/studio.ts"],
  alias: { "cadam-viewer": "./vendor/cadam/src/utils/coloredOffMesh.ts" },
  bundle: true,
  format: "esm",
  target: "es2022",
  outfile: `${output}/assets/studio.js`,
  minify: true,
});
await copyFile("web/studio.html", `${output}/studio.html`);
await copyFile("web/studio.css", `${output}/assets/studio.css`);
await copyFile("web/lupuspec.html", `${output}/lupuspec.html`);
await copyFile("web/lupuspec.css", `${output}/assets/lupuspec.css`);
await copyFile("web/index.html", `${output}/index.html`);
await copyFile("web/styles.css", `${output}/assets/styles.css`);
await copyFile("web/graphite.css", `${output}/assets/graphite.css`);
await copyFile("web/favicon.svg", `${output}/favicon.svg`);
await copyFile(
  "node_modules/leaflet/dist/leaflet.css",
  `${output}/assets/leaflet.css`,
);
await cp("web/assets", `${output}/assets`, { recursive: true });
// Keep the PDF reader off the initial Studio bundle and on the same origin.
for (const name of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
  await copyFile(
    "node_modules/pdfjs-dist/build/" + name,
    output + "/assets/" + name,
  );
}
await copyFile(
  "node_modules/pdfjs-dist/LICENSE",
  output + "/assets/pdfjs-LICENSE.txt",
);
const companion = {};
for (const file of [
  "manifest.json",
  "connect.html",
  "connect.css",
  "connect.js",
  "bridge.js",
  "worker.js",
]) {
  companion[file] = await readFile("web/companion/" + file);
}
companion["landwolf-logo.webp"] = await readFile(
  "web/assets/landwolf-logo.webp",
);
await writeFile(
  output + "/assets/landwolf-browser.zip",
  zipSync(companion, { mtime: new Date(2020, 0, 1) }),
);
// Safari packaging requires a Mac, Xcode and signing. Ship the converter input separately.
const safari = JSON.parse(companion["manifest.json"].toString("utf8"));
safari.background = { scripts: ["worker.js"], persistent: false };
await writeFile(
  output + "/assets/landwolf-safari-source.zip",
  zipSync(
    {
      ...companion,
      "manifest.json": Buffer.from(JSON.stringify(safari, null, 2)),
    },
    { mtime: new Date(2020, 0, 1) },
  ),
);

// CADAM is a source snapshot. Only the renderer, customizer, examples, font
// and bundled libraries are inputs to this build. Never boot its cloud app.
const cadam = "./vendor/cadam";
const cadBuild = {
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: true,
  alias: {
    "cadam-viewer": cadam + "/src/utils/coloredOffMesh.ts",
    "cadam-customizer": cadam + "/shared/parseParameters.ts",
  },
  loader: {
    ".scad": "text",
    ".zip": "binary",
    ".ttf": "binary",
    ".wasm": "binary",
  },
};
await build({
  ...cadBuild,
  entryPoints: ["web/cad.ts"],
  outfile: output + "/assets/cad.js",
});
await build({
  ...cadBuild,
  entryPoints: ["web/cad-engine.ts"],
  outfile: output + "/cad-engine.js",
});
await copyFile("web/cad.html", output + "/cad.html");
await copyFile("web/cad.css", output + "/assets/cad.css");
const notices = await Promise.all(
  [
    cadam + "/LICENSE",
    "vendor/Geist-OFL.txt",
    cadam + "/src/vendor/openscad-wasm/SOURCE-OFFER.txt",
    "node_modules/three/LICENSE",
    "node_modules/fflate/LICENSE",
  ].map((path) => readFile(path, "utf8")),
);
for (const name of ["BOSL", "BOSL2"]) {
  const files = unzipSync(
    await readFile(cadam + "/public/libraries/" + name + ".zip"),
  );
  notices.push(name + "\n" + new TextDecoder().decode(files.LICENSE));
}
await writeFile(
  output + "/assets/cad-notices.txt",
  [
    "LandWolf Local CAD • GPL-3.0 • based on Adam-CAD/CADAM b85f10f",
    "Source: https://github.com/lupu-spec/Landwolf/tree/main/app",
    "CADAM: https://github.com/Adam-CAD/CADAM/tree/b85f10fafecd52d90a1bc34e4658b6c220a68c0b",
    ...notices,
  ].join("\n\n"),
);
console.log("LandWolf browser bundle built");
