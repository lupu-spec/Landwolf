import { build } from "esbuild";
import { copyFile, cp, mkdir } from "node:fs/promises";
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
console.log("LandWolf browser bundle built");
