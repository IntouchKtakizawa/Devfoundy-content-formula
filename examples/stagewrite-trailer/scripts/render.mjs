// Render the trailer with system Chrome (headless-shell fails on this machine) and ANGLE WebGL.
// node examples/stagewrite-trailer/scripts/render.mjs <comp> <out.mp4> [from-to]
// env: SUB (motion-blur subsamples, default 8), CONC (concurrency, default 4), CRF (default 16)
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const here = import.meta.dirname;
const [comp, out, range] = process.argv.slice(2);
if (!comp || !out) throw new Error("usage: render.mjs <comp> <out.mp4> [from-to]");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chromiumOptions = { gl: process.env.GL || "angle" };
const inputProps = { subsamples: Number(process.env.SUB || 8), overlay: true, audio: true };
const serveUrl = await bundle({ entryPoint: path.join(here, "../src/index.ts"), publicDir: path.join(here, "../public"), onProgress: () => {} });
const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions });
const composition = await selectComposition({ serveUrl, id: comp, inputProps, puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions });
const frameRange = range ? range.split("-").map(Number) : null;
const t0 = Date.now();
let last = -1;
await renderMedia({
  composition, serveUrl, codec: "h264", outputLocation: path.resolve(out), inputProps, frameRange,
  puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions,
  crf: Number(process.env.CRF || 16), pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "320k",
  concurrency: Number(process.env.CONC || 4), timeoutInMilliseconds: 240000,
  onProgress: ({ progress }) => {
    const p = Math.floor(progress * 20);
    if (p !== last) { last = p; console.log(`${(progress * 100).toFixed(0)}%  ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  },
});
console.log("done", ((Date.now() - t0) / 1000).toFixed(1) + "s");
await browser.close({ silent: true });
