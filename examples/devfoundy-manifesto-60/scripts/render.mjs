// Render the manifesto with system Chrome (headless-shell fails on this machine) and ANGLE WebGL.
// node examples/devfoundy-manifesto-60/scripts/render.mjs <comp> <out.mp4> [from-to]
// env: CHUNK (frames per chunk, default 600; use 300 for 4K), RESUME=1 (reuse finished chunks), SUB (motion-blur subsamples, default 8), CONC (concurrency, default 4), CRF (default 16)
//
// A full render goes in 600-frame silent chunks, each retried up to 3 times with a fresh browser,
// then the chunks are joined without re-encoding and muxed with the master mix. Long single renders
// sometimes stall or lose the Chrome target on this machine; a chunk failure costs a chunk, not the film.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const here = import.meta.dirname;
const root = path.resolve(here, "../../..");
const [comp, out, range] = process.argv.slice(2);
if (!comp || !out) throw new Error("usage: render.mjs <comp> <out.mp4> [from-to]");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chromiumOptions = { gl: process.env.GL || "angle" };
const inputProps = { subsamples: Number(process.env.SUB || 8), overlay: true, audio: true };
const CHUNK = Number(process.env.CHUNK || 600);
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0) + "s";
const serveUrl = await bundle({ entryPoint: path.join(here, "../src/index.ts"), publicDir: path.join(here, "../public"), onProgress: () => {} });

async function render(frameRange, output, muted) {
  const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions });
  try {
    const composition = await selectComposition({ serveUrl, id: comp, inputProps, puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions });
    await renderMedia({
      composition, serveUrl, codec: "h264", outputLocation: output, inputProps, frameRange, muted,
      puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions,
      crf: Number(process.env.CRF || 16), pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "320k",
      concurrency: Number(process.env.CONC || 4), timeoutInMilliseconds: 240000,
    });
    return composition.durationInFrames;
  } finally {
    await browser.close({ silent: true });
  }
}

const ffmpeg = (args) => execFileSync(path.join(root, "node_modules/.bin/remotion"), ["ffmpeg", "-y", "-loglevel", "error", ...args], { cwd: root, stdio: "inherit" });

if (range) {
  await render(range.split("-").map(Number), path.resolve(out), false);
} else {
  const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions });
  const { durationInFrames } = await selectComposition({ serveUrl, id: comp, inputProps, puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions });
  await browser.close({ silent: true });
  const dir = path.join(path.dirname(path.resolve(out)), `.chunks-${comp}`);
  if (!process.env.RESUME) fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const parts = [];
  for (let a = 0; a < durationInFrames; a += CHUNK) {
    const b = Math.min(a + CHUNK, durationInFrames) - 1;
    const part = path.join(dir, `${String(a).padStart(5, "0")}.mp4`);
    if (process.env.RESUME && fs.existsSync(part)) { parts.push(part); continue; }
    for (let attempt = 1; ; attempt++) {
      try {
        await render([a, b], part, true);
        break;
      } catch (e) {
        console.log(`chunk ${a}-${b} attempt ${attempt} failed: ${String(e.message).split("\n")[0]}`);
        if (attempt === 3) throw e;
      }
    }
    parts.push(part);
    console.log(`${Math.round(((b + 1) / durationInFrames) * 100)}%  ${secs()}`);
  }
  const list = path.join(dir, "list.txt");
  fs.writeFileSync(list, parts.map((p) => `file '${p}'`).join("\n"));
  const audio = path.join(here, "../public/audio/devfoundy-manifesto-60.wav");
  ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String(durationInFrames / 60), "-movflags", "+faststart", path.resolve(out)]);
  fs.rmSync(dir, { recursive: true, force: true });
}
// each bundle is ~550 MB in the system temp folder and Remotion never removes it
fs.rmSync(serveUrl, { recursive: true, force: true });
console.log("done", secs());
