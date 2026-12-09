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
  <div class="abs stat-hl" aria-hidden="true" data-decor>${esc(n)}</div>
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
  return `${eyebrow(s)}<div class="stack"><h2 class="h t-list">${lines(s.title)}</h2><ol class="items">${items}</ol></div>`;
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

export const LAYOUTS = { hook, intro, stat, principle, statement, cta, list, code, quote };
