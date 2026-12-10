import { lines, inline, esc } from "../lib/markup.mjs";
import { renderVisual, SCHOOLS } from "../visuals/index.mjs";

const markSvg = `<svg class="mark" viewBox="-24 -24 48 48" aria-hidden="true">${[0, 45, 90, 135].map((r) => `<rect x="-3" y="-18" width="6" height="36" fill="#fb633e" transform="rotate(${r})"/>`).join("")}</svg>`;
const eyebrow = (s, top = 148) => s.eyebrow ? `<div class="eyebrow abs" style="left:88px;top:${top}px">${markSvg}<span>${esc(s.eyebrow)}</span></div>` : "";
const V = (s, ctx, defaults) => renderVisual(s.visual, { slideId: ctx.sid, theme: ctx.theme, defaults });

/** Hook: giant headline over a 3D hero visual. */
function hook(s, ctx) {
  return `${eyebrow(s)}<h1 class="h abs t-hook">${lines(s.title)}</h1>
  ${V(s, ctx, { x: 0, y: 690, w: 1080, h: 540 })}`;
}

/** Intro: product introduction with tilted real-UI cards. */
function intro(s, ctx) {
  return `${eyebrow(s)}<div class="stack"><h1 class="h t-intro">${lines(s.title)}</h1>
  <p class="body b-intro">${inline(s.body)}</p></div>
  ${V(s, ctx, { x: 0, y: 690, w: 1080, h: 546 })}`;
}

/** Stat: extruded hero number + school tiles. */
function stat(s, ctx) {
  const n = String(s.stat);
  const steps = 34;
  const sh = Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps, k = (i + 1) * 0.9;
    const c = `rgb(${Math.round(70 - 46 * t)},${Math.round(78 - 52 * t)},${Math.round(196 - 96 * t)})`;
    return `${k.toFixed(1)}px ${k.toFixed(1)}px 0 ${c}`;
  }).join(",");
  const chips = (s.chips || []).map((k) => {
    const sc = SCHOOLS[k] || { c: "#fff", label: k };
    return `<div class="tile" style="--c:${sc.c}"><i></i><span class="mono">${esc(sc.label)}</span></div>`;
  }).join("");
  return `${eyebrow(s)}
  <div class="abs stat-num" data-nocollide style="text-shadow:${sh},0 ${steps * 0.9 + 26}px 60px rgba(8,10,70,.55)">${esc(n)}</div>
  <div class="stack stack-stat"><h2 class="h t-stat">${lines(s.title)}</h2>
  <p class="body b-stat">${inline(s.body)}</p></div>
  <div class="tiles abs">${chips}</div>`;
}

/** Principle: struck-through old way, then the new way, over a staircase. */
function principle(s, ctx) {
  return `${eyebrow(s)}<div class="stack"><p class="h k-principle">${lines(s.kicker)}</p>
  <h2 class="h t-principle">${lines(s.title)}</h2></div>
  ${V(s, ctx, { x: 88, y: 690, w: 904, h: 540 })}`;
}

/** Statement: one large line of conviction over a globe. */
function statement(s, ctx) {
  return `${eyebrow(s)}<h2 class="h abs t-statement">${lines(s.title)}</h2>
  ${V(s, ctx, { x: 0, y: 610, w: 1080, h: 600 })}`;
}

/** CTA: hero mark, headline, button, URL. */
function cta(s, ctx) {
  return `${V(s, ctx, { x: 0, y: 110, w: 1080, h: 520 })}
  <div class="stack stack-cta"><h2 class="h t-cta">${lines(s.title)}</h2>
  <p class="lead l-cta">${inline(s.lead)}</p>
  <div class="btn-row"><span class="btn">${esc(s.button || "Link in bio")}<svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg></span></div>
  <div class="url mono">${esc(s.url || ctx.config.brand.url)}</div></div>`;
}

/** List: 3-5 numbered points. */
function list(s, ctx) {
  const items = (s.items || []).map((it, i) => `<li><span class="n mono">${String(i + 1).padStart(2, "0")}</span><div><h3>${inline(it.title)}</h3>${it.text ? `<p>${inline(it.text)}</p>` : ""}</div></li>`).join("");
  return `${eyebrow(s)}<div class="stack"><h2 class="h t-list">${lines(s.title)}</h2><ol class="items${s.compact ? " compact" : ""}">${items}</ol></div>`;
}


/** Diagram: headline + short body above a large diagram. Optional ghost number (s.num). */
function diagram(s, ctx) {
  return `${eyebrow(s)}${s.num ? `<div class="abs bignum" data-decor aria-hidden="true">${esc(s.num)}</div>` : ""}<div class="stack"><h2 class="h t-diagram">${lines(s.title)}</h2>
  ${s.body ? `<p class="body b-diagram">${inline(s.body)}</p>` : ""}</div>
  ${V(s, ctx, { x: 88, y: 620, w: 904, h: 610 })}`;
}

/** Cards: headline + 2-4 stacked colour-coded cards {tag,title,text,color}. */
function cards(s, ctx) {
  const items = (s.items || []).map((it) => `<li style="--c:${esc(cardColor(it.color))}"><span class="tag mono">${esc(it.tag || "")}</span><div><h3>${inline(it.title)}</h3>${it.text ? `<p>${inline(it.text)}</p>` : ""}</div></li>`).join("");
  return `${eyebrow(s)}<div class="stack"><h2 class="h t-cards">${lines(s.title)}</h2><ul class="cardlist${(s.items || []).length <= 2 ? " roomy" : (s.items || []).length === 3 ? " three" : ""}">${items}</ul></div>
  ${V(s, ctx, { x: 88, y: 940, w: 904, h: 290 })}`;
}
const CARD = { ai: "#ae9de9", programming: "#c7db7b", cs: "#8fb7ef", creative: "#f398aa", professional: "#f2c36b", education: "#7fd1b9", orange: "#fb633e", lavender: "#c0bbff" };
const cardColor = (c) => CARD[c] || c || "#c0bbff";

/** Myth: struck-through claim, then the precise reality. */
function myth(s, ctx) {
  return `${eyebrow(s)}<div class="stack stack-myth"><span class="pill pill-myth mono">${esc(s.mythLabel || "Myth")}</span>
  <p class="h myth-text">${lines(s.myth)}</p>
  <span class="pill pill-real mono">${esc(s.realLabel || "Reality")}</span>
  <h2 class="h t-real">${lines(s.title)}</h2>
  ${s.body ? `<p class="body b-real">${inline(s.body)}</p>` : ""}</div>
  ${V(s, ctx, { x: 88, y: 900, w: 904, h: 330 })}`;
}

/** Timeline: vertical rail of dated events {when,title,text}. */
function timeline(s, ctx) {
  const items = (s.items || []).map((it) => `<li><span class="when">${esc(it.when)}</span><div><h3>${inline(it.title)}</h3>${it.text ? `<p>${inline(it.text)}</p>` : ""}</div></li>`).join("");
  return `${eyebrow(s)}<div class="stack"><h2 class="h t-timeline">${lines(s.title)}</h2><ol class="rail${(s.items || []).length <= 3 ? " roomy" : ""}${(s.items || []).some((i) => String(i.when).length > 5) ? " wide" : ""}">${items}</ol></div>`;
}

/** Code: developer insight with a tilted editor window. */
function code(s, ctx) {
  return `${eyebrow(s)}<div class="stack"><h2 class="h t-code">${lines(s.title)}</h2>
  <p class="body b-code">${inline(s.body || "")}</p></div>
  ${V(s, ctx, { x: 0, y: 640, w: 1080, h: 596 })}`;
}

/** Quote: large serif pull quote. */
function quote(s, ctx) {
  return `${eyebrow(s)}<div class="abs qmark" aria-hidden="true" data-decor>\u201C</div><blockquote class="abs quote">${lines(s.title)}</blockquote>
  ${s.by ? `<div class="abs by mono">${esc(s.by)}</div>` : ""}`;
}

export const LAYOUTS = { hook, intro, stat, principle, statement, cta, list, code, quote, diagram, cards, myth, timeline };
