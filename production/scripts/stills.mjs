// Render stills of one film: node production/scripts/stills.mjs d03 <seconds...>  -> out/stills/dNN/tNN.NN.png (+ prints ms/frame)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { root, CHROME } from "./_env.mjs";
import { writeEntry } from "./_entry.mjs";

const [id, ...secs] = process.argv.slice(2);
const { entry } = writeEntry([id]);
const serveUrl = await bundle({ entryPoint: entry, publicDir: path.join(root, "production/public"), onProgress: () => {} });
const browser = await openBrowser("chrome", { browserExecutable: CHROME, chromiumOptions: { gl: "angle" } });
const comp = await selectComposition({ serveUrl, id, puppeteerInstance: browser });
for (const s of secs) {
  const f = Math.min(comp.durationInFrames - 1, Math.round(Number(s) * comp.fps));
  const t0 = Date.now();
  await renderStill({ composition: comp, serveUrl, frame: f, output: path.join(root, `out/stills/${id}/t${Number(s).toFixed(2)}.png`), puppeteerInstance: browser, browserExecutable: CHROME, chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 120000 });
  console.log(id, s + "s", ((Date.now() - t0) / 1000).toFixed(2) + "s");
}
await browser.close({ silent: true });
