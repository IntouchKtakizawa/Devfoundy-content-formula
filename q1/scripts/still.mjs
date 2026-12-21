// Stills for authoring: node q1/scripts/still.mjs <id> <t-seconds...>   -> q1/work/stills/<id>/<t>.png  (K=1 fast; add --k=8)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs"; import { fileURLToPath } from "node:url";
const q1 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = process.env.CHROME_PATH || undefined; // default: Remotion chrome-headless-shell (system Chrome gave black half-float MSAA frames)
const a = process.argv.slice(2); const k = Number((a.find((x) => x.startsWith("--k=")) ?? "--k=1").slice(4));
const [id, ...ts] = a.filter((x) => !x.startsWith("--"));
const out = path.join(q1, "work/stills", id); fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(q1, "index.ts"), publicDir: path.join(q1, "public"), onProgress: () => {} });
const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions: { gl: "angle" } });
const inputProps = { subsamples: k, overlay: true, audio: false };
const comp = await selectComposition({ serveUrl, id, puppeteerInstance: browser, inputProps });
for (const t of ts) {
  const frame = Math.min(comp.durationInFrames - 1, Math.round(Number(t) * comp.fps));
  await renderStill({ composition: comp, serveUrl, frame, output: path.join(out, `${String(t).padStart(6, "0")}.png`), puppeteerInstance: browser, chromiumOptions: { gl: "angle" }, inputProps, timeoutInMilliseconds: 180000, onBrowserLog: (l) => console.log("[browser]", l.type, l.text.slice(0, 300)) });
}
await browser.close({ silent: true });
console.log(`${ts.length} stills -> ${path.relative(process.cwd(), out)}  (${comp.durationInFrames} frames, ${(comp.durationInFrames / comp.fps).toFixed(1)}s)`);
