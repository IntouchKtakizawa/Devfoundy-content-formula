// Render Q1 films. usage: node q1/scripts/render.mjs <id> [<id>...] [--k=8] [--frames=a-b] [--out=dir] [--crf=16]
// Output: <out>/<date>_<slug>.mp4 (default q1/out). 60 fps, H.264 yuv420p bt709, AAC 192k. Needs q1/public/audio/<id>.wav (mix.mjs).
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const q1 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(q1, "..");
const CHROME = process.env.CHROME_PATH || undefined; // default: Remotion chrome-headless-shell (system Chrome gave black half-float MSAA frames)
const args = process.argv.slice(2);
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split("=")[1];
const ids = args.filter((a) => !a.startsWith("--"));
const K = Number(opt("k", 8)), outDir = path.resolve(opt("out", path.join(q1, "out"))), crf = Number(opt("crf", 16)), CONC = Number(opt("conc", process.env.CONC || 4));
const fr = opt("frames", ""); const frameRange = fr ? fr.split("-").map(Number) : null;
if (!ids.length) { console.error("no ids"); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(q1, "index.ts"), publicDir: path.join(q1, "public"), onProgress: () => {} });
const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions: { gl: "angle" } });
for (const id of ids) {
  const t0 = Date.now();
  const comp = await selectComposition({ serveUrl, id, puppeteerInstance: browser, inputProps: { subsamples: K, overlay: true, audio: !frameRange } });
  const meta = JSON.parse(fs.readFileSync(path.join(q1, "scripts", `${id}.json`), "utf8"));
  const reg = fs.readFileSync(path.join(q1, "generated/registry.ts"), "utf8");
  const file = path.join(outDir, frameRange ? `${id}_part.mp4` : (meta.fileName ?? `${id}.mp4`));
  let last = -1;
  await renderMedia({
    composition: comp, serveUrl, codec: "h264", outputLocation: file, puppeteerInstance: browser, browserExecutable: CHROME,
    chromiumOptions: { gl: "angle" }, crf, pixelFormat: "yuv420p", colorSpace: "bt709", audioCodec: "aac", audioBitrate: "192k",
    concurrency: CONC, imageFormat: "jpeg", jpegQuality: 94, overwrite: true, timeoutInMilliseconds: 180000, frameRange: frameRange ?? undefined,
    inputProps: { subsamples: K, overlay: true, audio: !frameRange },
    onProgress: ({ progress }) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; process.stdout.write(`\r${id} ${p * 5}%`); } },
  });
  console.log(`\n${id} -> ${path.relative(repo, file)} ${((Date.now() - t0) / 1000).toFixed(0)}s ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}
await browser.close({ silent: true });
