import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { plain, esc } from "./lib/markup.mjs";

export function writeCaption(config, out) {
  const c = config.caption;
  if (!c) return;
  const tags = (c.hashtags || []).map((t) => (t.startsWith("#") ? t : "#" + t)).join(" ");
  const post = [c.hook, ...(c.paragraphs || []), c.cta, tags].filter(Boolean).join("\n\n");
  fs.writeFileSync(path.join(out, "caption.txt"), post + "\n");
  const alt = config.slides.map((s, i) => `${i + 1}. ${plain(s.alt || [s.kicker, s.title, s.stat, s.body, s.lead].filter(Boolean).join(" "))}`).join("\n");
  fs.writeFileSync(path.join(out, "caption.md"), `# ${config.topic}: caption\n\n${post}\n\n---\n\n## Alt text (paste into Instagram's accessibility field)\n\n${alt}\n`);
}

/** preview.html (swipeable) + preview.png (contact sheet), both from the exported PNGs. */
export async function writePreview(config, out, browser, slideName) {
  const files = config.slides.map((_, i) => `${slideName(config, i)}.png`);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(config.topic)} · carousel preview</title>
<style>
  :root{color-scheme:dark} *{box-sizing:border-box;margin:0}
  body{background:#0d0c11;color:#f7f2e4;font:15px/1.4 "Helvetica Neue",Helvetica,Arial,sans-serif;padding:48px 32px 64px}
  h1{font-size:28px;letter-spacing:-.03em} .sub{color:#a39ea8;margin:6px 0 32px;font-family:ui-monospace,Menlo,monospace;font-size:13px;letter-spacing:.1em;text-transform:uppercase}
  .swipe{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:24px;max-width:480px;margin:0 auto 56px}
  .swipe img{flex:none;width:100%;scroll-snap-align:center;border-radius:4px;box-shadow:0 20px 60px -20px #000}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;max-width:1200px;margin:0 auto}
  .grid figure img{width:100%;display:block;border-radius:4px;box-shadow:0 14px 40px -18px #000} figcaption{margin-top:8px;color:#a39ea8;font:12px ui-monospace,Menlo,monospace;letter-spacing:.1em}
  h2{max-width:1200px;margin:0 auto 20px;font-size:13px;color:#a39ea8;font-family:ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;font-weight:500}
  .wrap{max-width:1200px;margin:0 auto}
</style></head><body><div class="wrap"><h1>${esc(config.topic)}</h1><p class="sub">${files.length} slides · 1080 × 1350 · swipe or scroll →</p></div>
<div class="swipe">${files.map((f, i) => `<img src="${f}" alt="Slide ${i + 1}">`).join("")}</div>
<h2>Contact sheet</h2><div class="grid">${files.map((f, i) => `<figure><img src="${f}" alt="Slide ${i + 1}"><figcaption>${String(i + 1).padStart(2, "0")} · ${esc(f.replace(/^\d+-|\.png$/g, ""))}</figcaption></figure>`).join("")}</div></body></html>`;
  fs.writeFileSync(path.join(out, "preview.html"), html);

  // flat contact sheet PNG (no UI chrome)
  const cols = Math.min(3, files.length), rows = Math.ceil(files.length / cols), cw = 540, gap = 28, pad = 48;
  const sheet = `<!doctype html><html><body style="margin:0;background:#0d0c11"><div style="box-sizing:border-box;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:${gap}px;padding:${pad}px;width:${cols * cw + (cols - 1) * gap + pad * 2}px">${files.map((f) => `<img src="${pathToFileURL(path.join(out, f)).href}" style="width:${cw}px;height:${cw * 1.25}px;display:block;border-radius:4px;box-shadow:0 14px 40px -18px #000">`).join("")}</div></body></html>`;
  const sp = path.join(out, "html", "_sheet.html");
  fs.writeFileSync(sp, sheet);
  const page = await browser.newPage({ viewport: { width: cols * cw + (cols - 1) * gap + pad * 2, height: rows * (cw * 1.25) + (rows - 1) * gap + pad * 2 } });
  await page.goto(pathToFileURL(sp).href);
  await page.waitForLoadState("load");
  await page.screenshot({ path: path.join(out, "preview.png"), fullPage: true });
  await page.close();
  fs.rmSync(sp);
}
