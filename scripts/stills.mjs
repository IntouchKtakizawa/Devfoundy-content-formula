// Render single frames of a Remotion composition to PNG (fast visual QA, ~1 s/frame after the first bundle).
// usage: node scripts/stills.mjs --entry <index.ts> --comp <CompositionId> --public-dir <dir> --out <dir> [--props '{"subsamples":1}'] <frame> <frame> ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "node:path";

const args = process.argv.slice(2);
const opt = { props: '{"subsamples":1,"overlay":true}', out: "out/stills" };
const frames = [];
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith("--")) opt[args[i].slice(2)] = args[++i];
  else frames.push(Number(args[i]));
}
if (!opt.entry || !opt.comp || !frames.length) {
  console.error("usage: node scripts/stills.mjs --entry <index.ts> --comp <id> [--public-dir <dir>] [--out <dir>] [--props <json>] <frame>...");
  process.exit(1);
}
const out = path.resolve(opt.out);
const serveUrl = await bundle({ entryPoint: path.resolve(opt.entry), publicDir: opt["public-dir"] ? path.resolve(opt["public-dir"]) : undefined, onProgress: () => {} });
const browser = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });
const inputProps = JSON.parse(opt.props);
const comp = await selectComposition({ serveUrl, id: opt.comp, inputProps, puppeteerInstance: browser });
for (const f of frames) {
  const t0 = Date.now();
  await renderStill({ composition: comp, serveUrl, frame: f, output: path.join(out, `f${String(f).padStart(4, "0")}.png`), inputProps, puppeteerInstance: browser, chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 120000 });
  console.log("frame", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
await browser.close({ silent: true });
