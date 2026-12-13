// Stills for QA: node examples/what-if-internet-disappeared/scripts/stills.mjs <Film|FilmPreview> <outDir> <seconds...>
// env: SUB (motion-blur subsamples, default 1), GL (default angle), OVERLAY=0 for the 3D plate only
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const here = import.meta.dirname;
const [comp, outDir, ...secs] = process.argv.slice(2);
if (!comp || !outDir || !secs.length) throw new Error("usage: stills.mjs <Film|FilmPreview> <outDir> <seconds...>");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const gl = process.env.GL || "angle";
const serveUrl = await bundle({ entryPoint: path.join(here, "../src/index.ts"), publicDir: path.join(here, "../public"), onProgress: () => {} });
try {
  const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions: { gl } });
  const inputProps = { subsamples: Number(process.env.SUB || 1), overlay: process.env.OVERLAY !== "0", audio: false, variant: comp === "Lab" ? "lab" : "film", quality: comp === "Film" ? "final" : "preview", only: process.env.ONLY ? process.env.ONLY.split(",") : undefined };
  const composition = await selectComposition({ serveUrl, id: comp, inputProps, puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions: { gl } });
  fs.mkdirSync(path.resolve(outDir), { recursive: true });
  for (const s of secs) {
    const f = Math.round(Number(s) * 30);
    const t0 = Date.now();
    await renderStill({ composition, serveUrl, frame: f, output: path.resolve(outDir, `s${String(Number(s).toFixed(2)).padStart(6, "0")}.png`), inputProps, puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions: { gl }, timeoutInMilliseconds: 180000 });
    console.log("t", s, ((Date.now() - t0) / 1000).toFixed(1) + "s");
  }
  await browser.close({ silent: true });
} finally {
  // each bundle is ~550 MB in the system temp folder and Remotion never removes it
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
