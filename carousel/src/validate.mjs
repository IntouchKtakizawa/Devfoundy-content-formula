import { LAYOUTS } from "./layouts/index.mjs";
import { VISUALS } from "./visuals/index.mjs";

const THEMES = ["night", "paper", "blue"];
const TYPES = ["educational", "showcase", "announcement", "insight", "promo"];

/** Returns a list of human-readable problems; empty means the config is usable. */
export function validate(c) {
  const p = [];
  if (!c.id || !/^[a-z0-9-]+$/.test(c.id)) p.push('"id" must be kebab-case (a-z, 0-9, -)');
  if (!c.topic) p.push('"topic" is required');
  if (c.type && !TYPES.includes(c.type)) p.push(`"type" must be one of ${TYPES.join(", ")}`);
  if (!c.brand || !c.brand.url) p.push('"brand.url" is required');
  if (!Array.isArray(c.slides) || c.slides.length < 2 || c.slides.length > 10) p.push('"slides" must hold 2-10 slides (Instagram carousel limit is 10)');
  (c.slides || []).forEach((s, i) => {
    const n = `slide ${i + 1}`;
    if (!LAYOUTS[s.layout]) p.push(`${n}: unknown layout "${s.layout}" (${Object.keys(LAYOUTS).join(", ")})`);
    if (s.theme && !THEMES.includes(s.theme)) p.push(`${n}: theme must be ${THEMES.join(" | ")}`);
    if (s.visual && !VISUALS[s.visual.type]) p.push(`${n}: unknown visual "${s.visual.type}" (${Object.keys(VISUALS).join(", ")})`);
    if (s.layout !== "list" && s.layout !== "quote" && s.layout !== "stat" && !s.title) p.push(`${n}: "title" is required`);
    if (s.title && s.title.replace(/[\n*~]/g, "").length > 80) p.push(`${n}: title is ${s.title.length} chars; keep it under 80 so it stays readable on a phone`);
    if (s.body && s.body.length > 140) p.push(`${n}: body is ${s.body.length} chars; keep it under 140`);
  });
  return p;
}
