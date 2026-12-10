import { pal, col, T, panel, svgWrap } from "../lib/svg.mjs";

/** Tree (e.g. a page's DOM). spec.root = {label,color,children:[...]}. Code-style labels. */
export function tree(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h;
  const levels = [];
  let leaf = 0;
  (function walk(n, d) { (levels[d] ??= []).push(n); n.d = d; if (n.children?.length) n.children.forEach((c) => walk(c, d + 1)); else n.leafIdx = leaf++; })(spec.root, 0);
  const nl = leaf, D = levels.length, nh = spec.nh || 64;
  (function pos(n) { if (n.children?.length) { n.children.forEach(pos); n.cx = (n.children[0].cx + n.children[n.children.length - 1].cx) / 2; } else n.cx = 70 + (nl === 1 ? (W - 140) / 2 : (n.leafIdx * (W - 140)) / (nl - 1)); })(spec.root);
  const ys = (d) => 40 + (D === 1 ? 0 : (d * (H - 80 - nh)) / (D - 1));
  let lines = "", nodes = "";
  (function draw(n) {
    const w = Math.max(96, n.label.length * 19 + 36), y = ys(n.d);
    n.w = w;
    for (const c of n.children || []) {
      const cy = ys(c.d), my = (y + nh + cy) / 2;
      lines += `<path d="M${n.cx} ${y + nh} V${my} H${c.cx} V${cy}" fill="none" stroke="${p.line}" stroke-opacity=".75" stroke-width="3" stroke-linejoin="round"/>`;
      draw(c);
    }
    const fill = n.color ? col(n.color) : p.panel, tx = n.color ? "#212023" : p.text, line = n.color && p.line === "#f7f2e4" ? "#212023" : p.line;
    nodes += panel(n.cx - w / 2, y, w, nh, { fill, line, hard: p.hard, off: 6 }) + T(n.cx, y + nh / 2 + 9, n.label, { size: 28, anchor: "middle", fill: tx, kind: "code", weight: 600 });
  })(spec.root);
  return svgWrap(W, H, lines + nodes);
}

/** Layered neural network. spec.layers: [3,5,5,2]; spec.names: ["input","hidden","output"] (shown under the net). */
export function neural(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, L = spec.layers, r = spec.r || 27;
  const top = 30, bot = H - (spec.names ? 86 : 30), lx = (i) => 100 + (i * (W - 200)) / (L.length - 1);
  const ly = (n, j) => (n === 1 ? (top + bot) / 2 : top + r + (j * (bot - top - 2 * r)) / (n - 1));
  let e = "", d = "";
  const hi = spec.path || []; // highlighted path: node index per layer
  for (let i = 0; i < L.length - 1; i++) for (let a = 0; a < L[i]; a++) for (let b = 0; b < L[i + 1]; b++) {
    const on = hi[i] === a && hi[i + 1] === b;
    if (!on) e += `<line x1="${lx(i)}" y1="${ly(L[i], a)}" x2="${lx(i + 1)}" y2="${ly(L[i + 1], b)}" stroke="${p.line}" stroke-opacity=".28" stroke-width="2"/>`;
  }
  for (let i = 0; i < L.length - 1; i++) if (hi.length) e += `<line x1="${lx(i)}" y1="${ly(L[i], hi[i])}" x2="${lx(i + 1)}" y2="${ly(L[i + 1], hi[i + 1])}" stroke="#fb633e" stroke-width="5" stroke-linecap="round"/>`;
  const cols = spec.colors || ["cs", "ai", "ai", "programming"];
  for (let i = 0; i < L.length; i++) for (let j = 0; j < L[i]; j++) {
    const on = hi[i] === j;
    d += `<circle cx="${lx(i) + 4}" cy="${ly(L[i], j) + 4}" r="${r}" fill="${p.hard}"/><circle cx="${lx(i)}" cy="${ly(L[i], j)}" r="${r}" fill="${on ? "#fb633e" : col(cols[Math.min(i, cols.length - 1)])}" stroke="${p.line === "#f7f2e4" ? "#212023" : p.line}" stroke-width="2.5"/>`;
  }
  let nm = "";
  (spec.names || []).forEach((t, k) => { const x = k === 0 ? lx(0) : k === spec.names.length - 1 ? lx(L.length - 1) : (lx(1) + lx(L.length - 2)) / 2; nm += T(x, H - 20, t, { size: 24, anchor: "middle", fill: p.sub, kind: "mono" }); });
  return svgWrap(W, H, e + d + nm);
}
