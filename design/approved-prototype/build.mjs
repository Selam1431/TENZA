import * as esbuild from "esbuild";
import fs from "fs";
const r = await esbuild.build({ entryPoints: ["src/App.tsx"], bundle: true, minify: true, write: false, outdir: "out", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, nodePaths: ["/opt/npm-tools/node_modules"], logLevel: "warning" });
const js = r.outputFiles.find(f => f.path.endsWith(".js")).text;
const css = r.outputFiles.find(f => f.path.endsWith(".css")).text;
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TENZA — Come in from the rain</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..600,0..100;1,9..144,300..600,0..100&family=Instrument+Sans:wght@400;500;600;700&family=Noto+Serif+Ethiopic:wght@400;600&display=swap" rel="stylesheet">
<link rel="preload" as="image" href="photos/A.jpg"><link rel="preload" as="image" href="photos/G.jpg">
<style>${css}</style></head><body><div id="root"></div>
<script>${js.replace(/<\/script/g, "<\\/script")}</script></body></html>`;
fs.mkdirSync("dist/photos", { recursive: true });
fs.writeFileSync("dist/index.html", html);
for (const f of fs.readdirSync("photos")) fs.copyFileSync("photos/" + f, "dist/photos/" + f);
console.log("ok", (html.length / 1024).toFixed(0) + "KB");
