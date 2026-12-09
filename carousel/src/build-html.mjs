import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LAYOUTS } from "./layouts/index.mjs";
import { esc, plain } from "./lib/markup.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const css = ["system.css", "layouts.css"].map((f) => fs.readFileSync(path.join(here, "styles", f), "utf8")).join("\n");

const arrow = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>`;

export function slideHtml(config, index) {
  const total = config.slides.length;
  const s = config.slides[index];
  const layout = LAYOUTS[s.layout];
  if (!layout) throw new Error(`Slide ${index + 1}: unknown layout "${s.layout}". Available: ${Object.keys(LAYOUTS).join(", ")}`);
  const theme = s.theme || config.direction?.theme || "night";
  const sid = `s${index + 1}`;
  const last = index === total - 1;
  const ctx = { sid, theme, index, total, config };
  const ticks = Array.from({ length: total }, (_, i) => `<span class="tick ${i === index ? "on" : i < index ? "done" : ""}"></span>`).join("");
  const accent = s.accent ? `--accent:${s.accent};` : "";
  const body = layout(s, ctx);
  const n2 = (n) => String(n).padStart(2, "0");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(config.topic)} · ${n2(index + 1)}</title><style>${css}</style></head>
<body><section class="slide theme-${theme} layout-${s.layout}" style="${accent}" data-slide="${index + 1}" aria-label="${esc(plain(s.alt || s.title || s.stat || ""))}">
  <div class="bg"></div>
  <header class="chrome-top"><div class="lockup"><span class="wordmark">DevFoundy<i>.</i></span>${config.brand.badge ? `<span class="badge">${esc(config.brand.badge)}</span>` : ""}</div><div class="counter"><b>${n2(index + 1)}</b> / ${n2(total)}</div></header>
  ${body}
  <footer class="chrome-bottom"><div class="ticks">${ticks}</div>${last ? `<div class="swipe final">${esc(config.brand.finalCue || "Link in bio")}</div>` : `<div class="swipe">Swipe<span class="arrow">${arrow}</span></div>`}</footer>
  <div class="grain"></div>
</section></body></html>`;
}

export const slideName = (config, i) => `${String(i + 1).padStart(2, "0")}-${config.slides[i].id || config.slides[i].layout}`;
