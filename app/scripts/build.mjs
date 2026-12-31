import { build } from "esbuild";
import { zipSync } from "fflate";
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
console.log("LandWolf browser bundle built");
