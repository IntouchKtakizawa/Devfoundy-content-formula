// Render films to out/videos/<date>_<slug>.mp4 (1080x1920, 30 fps, H.264 yuv420p bt709, AAC 192k).
// usage: node production/scripts/render-videos.mjs d03 [d04 ...] | all     (generates the registry and the score first)
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { root, CHROME } from "./_env.mjs";
import { writeEntry } from "./_entry.mjs";
const want = process.argv.slice(2);

const vdir = path.join(root, "production/src/videos");
const metas = fs.readdirSync(vdir).filter((f) => f.endsWith(".meta.json")).map((f) => JSON.parse(fs.readFileSync(path.join(vdir, f), "utf8"))).sort((a, b) => a.day - b.day);
const todo = metas.filter((m) => want.includes("all") || want.includes(m.id));
if (!todo.length) { console.error("no matching films"); process.exit(1); }
const { entry } = writeEntry(todo.map((m) => m.id));
execFileSync("node", [path.join(root, "production/scripts/audio.mjs"), ...todo.map((m) => m.id)], { stdio: "inherit" });
const serveUrl = await bundle({ entryPoint: entry, publicDir: path.join(root, "production/public"), onProgress: () => {} });
const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions: { gl: "angle" } });
fs.mkdirSync(path.join(root, "out/videos"), { recursive: true });
for (const m of todo) {
  const t0 = Date.now();
  const comp = await selectComposition({ serveUrl, id: m.id, puppeteerInstance: browser });
  const file = path.join(root, "out/videos", `${m.date}_${m.slug}.mp4`);
  let last = -1;
  await renderMedia({
    composition: comp, serveUrl, codec: "h264", outputLocation: file, puppeteerInstance: browser, browserExecutable: CHROME,
    chromiumOptions: { gl: "angle" }, crf: 20, pixelFormat: "yuv420p", colorSpace: "bt709", audioCodec: "aac", audioBitrate: "192k",
    concurrency: Number(process.env.CONC || 4), imageFormat: "jpeg", jpegQuality: 92, overwrite: true, timeoutInMilliseconds: 120000,
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; process.stdout.write(`\r${m.id} ${p * 10}%`); } },
  });
  console.log(`\n${m.id} -> ${path.relative(root, file)}  ${((Date.now() - t0) / 1000).toFixed(0)}s  ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}
await browser.close({ silent: true });
