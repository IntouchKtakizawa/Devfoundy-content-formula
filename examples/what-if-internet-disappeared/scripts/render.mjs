// Chunked, resumable render with system Chrome + ANGLE.
// node examples/what-if-internet-disappeared/scripts/render.mjs <Film|FilmPreview> <out.mp4> [fromFrame-toFrame]
// env: CHUNK (frames/chunk, default 450 = 15 s), RESUME=1 (reuse finished chunks), SUB (motion-blur subsamples, default 8),
//      CONC (concurrency, default 3), CRF (default 16), AUDIO (path to the master wav; default public/audio/what-if-internet-disappeared_master.wav),
//      FROM/TO (chapter-style frame limits for partial renders), NOMUX=1 (silent video only)
// Chunk files live in <outdir>/.chunks-<comp>/ so a failed render resumes from the last good chunk (RESUME=1).
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const here = import.meta.dirname;
const root = path.resolve(here, "../../..");
const [comp, out, range] = process.argv.slice(2);
if (!comp || !out) throw new Error("usage: render.mjs <Film|FilmPreview> <out.mp4> [from-to]");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chromiumOptions = { gl: process.env.GL || "angle" };
const inputProps = { subsamples: Number(process.env.SUB || 8), overlay: process.env.OVERLAY !== "0", audio: false, variant: comp === "Lab" ? "lab" : "film", quality: comp === "Film" ? "final" : "preview", only: process.env.ONLY ? process.env.ONLY.split(",") : undefined };
const CHUNK = Number(process.env.CHUNK || 450);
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
      concurrency: Number(process.env.CONC || 3), timeoutInMilliseconds: 240000,
    });
    return composition;
  } finally {
    await browser.close({ silent: true });
  }
}

const ffmpeg = (args) => execFileSync(path.join(root, "node_modules/.bin/remotion"), ["ffmpeg", "-y", "-loglevel", "error", ...args], { cwd: root, stdio: "inherit" });
try {
  const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions });
  const { durationInFrames, fps } = await selectComposition({ serveUrl, id: comp, inputProps, puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions });
  await browser.close({ silent: true });
  const [r0, r1] = range ? range.split("-").map(Number) : [0, durationInFrames - 1];
  const dir = path.join(path.dirname(path.resolve(out)), `.chunks-${comp}`);
  if (!process.env.RESUME) fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const parts = [];
  for (let a = r0; a <= r1; a += CHUNK) {
    const b = Math.min(a + CHUNK - 1, r1);
    const part = path.join(dir, `${String(a).padStart(5, "0")}.mp4`);
    if (process.env.RESUME && fs.existsSync(part)) { parts.push(part); continue; }
    for (let attempt = 1; ; attempt++) {
      try { await render([a, b], part, true); break; }
      catch (e) { console.log(`chunk ${a}-${b} attempt ${attempt} failed: ${String(e.message).split("\n")[0]}`); if (attempt === 3) throw e; }
    }
    parts.push(part);
    console.log(`${Math.round(((b - r0 + 1) / (r1 - r0 + 1)) * 100)}%  frame ${b}  ${secs()}`);
  }
  const list = path.join(dir, "list.txt");
  fs.writeFileSync(list, parts.map((p) => `file '${p}'`).join("\n"));
  const audio = process.env.AUDIO || path.join(here, "../public/audio/what-if-internet-disappeared_master.wav");
  const dur = (r1 - r0 + 1) / fps; // duration derives from the composition fps (30), never a hard-coded rate
  if (process.env.NOMUX || !fs.existsSync(audio)) {
    ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-c:v", "copy", "-movflags", "+faststart", path.resolve(out)]);
  } else {
    ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-ss", String(r0 / fps), "-t", String(dur), "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String(dur), "-movflags", "+faststart", path.resolve(out)]);
  }
  fs.rmSync(dir, { recursive: true, force: true });
} finally {
  // each bundle is ~550 MB in the system temp folder and Remotion never removes it
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
console.log("done", secs());
