import { pal, col, T, panel, link, svgWrap, head, MONO } from "../lib/svg.mjs";

/** Draw one node (rect | circle | dot). Coordinates are the node centre. */
export function node(n, p, id) {
  const w = n.w || 200, h = n.h || 96, x = n.x - w / 2, y = n.y - h / 2;
  const fill = n.color ? col(n.color) : p.panel;
  const tx = n.color ? "#212023" : p.text, sub = n.color ? "#3a383d" : p.sub;
  const line = n.color && p.line === "#f7f2e4" ? "#212023" : p.line;
  let s = "";
  if (n.shape === "dot") return `<circle cx="${n.x}" cy="${n.y}" r="${n.r || 12}" fill="${fill}" stroke="${line}" stroke-width="2.5"/>`;
  if (n.shape === "circle") {
    const r = n.r || Math.min(w, h) / 2;
    s += `<circle cx="${n.x + 6}" cy="${n.y + 6}" r="${r}" fill="${p.hard}"/><circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${fill}" stroke="${line}" stroke-width="2.5"/>`;
  } else s += panel(x, y, w, h, { fill, line, hard: p.hard, off: n.off ?? 7 });
  if (n.sub) {
    s += T(n.x, n.y - 2, n.label, { size: n.size || 32, anchor: "middle", fill: tx });
    s += T(n.x, n.y + 30, n.sub, { size: 22, anchor: "middle", fill: sub, kind: "mono", track: 1.5 });
  } else if (n.label) {
    s += T(n.x, n.y + (n.kind === "code" ? 9 : 11), n.label, { size: n.size || 32, anchor: "middle", fill: tx, kind: n.kind || "sans" });
  }
  return s;
}

/** Point where the line from node n towards pt leaves n's box (+gap). */
export function edgePoint(n, pt, gap = 6) {
  const dx = pt[0] - n.x, dy = pt[1] - n.y;
  if (n.shape === "circle" || n.shape === "dot") { const r = (n.r || (n.shape === "dot" ? 12 : Math.min(n.w || 96, n.h || 96) / 2)) + gap; const L = Math.hypot(dx, dy) || 1; return [n.x + (dx / L) * r, n.y + (dy / L) * r]; }
  const hw = (n.w || 200) / 2 + gap, hh = (n.h || 96) / 2 + gap;
  const k = Math.min(hw / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6));
  return [n.x + dx * k, n.y + dy * k];
}

/** Render nodes + edges. edges: {from,to,label,dash,both,color,w}. */
export function render({ nodes, edges = [], packets = [], id }, p) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  let s = "";
  for (const e of edges) {
    const a = byId[e.from], b = byId[e.to];
    const A = edgePoint(a, [b.x, b.y], 4), B = edgePoint(b, [a.x, a.y], 8);
    const c = e.color ? col(e.color) : p.line;
    s += link(A, B, { color: c, w: e.w || 3.5, dash: e.dash, arrow: e.arrow !== false });
    if (e.both) s += head(A[0], A[1], Math.atan2(A[1] - B[1], A[0] - B[0]), c);
    for (const t of e.packets || []) {
      const x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t;
      s += `<rect x="${(x - 11).toFixed(1)}" y="${(y - 11).toFixed(1)}" width="22" height="22" rx="3" fill="${col(e.pcolor || "orange")}" stroke="#212023" stroke-width="2.5"/>`;
    }
    if (e.label) {
      const mx = (A[0] + B[0]) / 2 + (e.dx || 0), my = (A[1] + B[1]) / 2 + (e.dy ?? -22);
      s += T(mx, my, e.label, { size: 24, anchor: "middle", fill: p.sub, kind: "mono", track: 1.5 });
    }
    if (e.label2) s += T((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 46, e.label2, { size: 24, anchor: "middle", fill: p.sub, kind: "mono", track: 1.5 });
  }
  for (const n of nodes) s += node(n, p, id);
  return s;
}

/** Free-form diagram: spec.nodes / spec.edges in box pixels. */
export function diagram(spec, { box, theme }) {
  const p = pal(theme);
  const tx = (spec.texts || []).map((t) => T(t.x, t.y, t.t, { size: t.size || 24, anchor: t.anchor || "middle", fill: t.accent ? p.accent : p.text, kind: t.kind || "mono", weight: t.weight })).join("");
  return svgWrap(box.w, box.h, render({ nodes: spec.nodes, edges: spec.edges, id: spec.id }, p) + tx);
}

/** Auto-laid chain. dir: row | column | zigzag. items: [{label, sub, color}]. */
export function flow(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, items = spec.items, n = items.length, dir = spec.dir || "row";
  const padX = spec.pad ?? 110;
  const nodes = items.map((it, i) => {
    const o = { ...it, id: `n${i}`, size: it.size || spec.size };
    const NH = spec.nh;
    if (dir === "row") { const w = it.w || Math.min(220, (W - 2 * padX + 24 - 40 * (n - 1)) / n); o.w = w; o.h = it.h || NH || (it.sub ? 112 : 92); o.x = padX + w / 2 + i * ((W - 2 * padX - w) / (n - 1 || 1)); o.y = H / 2; }
    if (dir === "column") { o.w = it.w || 520; o.h = it.h || NH || (it.sub ? 108 : 92); o.x = W / 2; o.y = o.h / 2 + 10 + i * ((H - o.h - 20) / (n - 1 || 1)); }
    if (dir === "zigzag") { const w = it.w || 230; o.w = w; o.h = it.h || NH || (it.sub ? 112 : 96); o.x = padX + w / 2 + i * ((W - 2 * padX - w) / (n - 1 || 1)); const rows = spec.rows || 2; o.y = o.h / 2 + 24 + (i % rows) * (H - o.h - 48) / (rows - 1 || 1); }
    return o;
  });
  const edges = [];
  for (let i = 0; i < n - 1; i++) edges.push({ from: `n${i}`, to: `n${i + 1}`, dash: spec.dash, packets: (spec.packets || {})[i], label: (spec.edgeLabels || [])[i] });
  return svgWrap(W, H, render({ nodes, edges }, p));
}

/** Nodes on an ellipse with arrows between neighbours (a loop). */
export function cycle(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, items = spec.items, n = items.length;
  const rx = spec.rx || W / 2 - 180, ry = spec.ry || H / 2 - 70, cx = W / 2, cy = H / 2;
  const nodes = items.map((it, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return { ...it, id: `n${i}`, w: it.w || 240, h: it.h || spec.nh || 92, size: it.size || spec.size, x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }; });
  const edges = nodes.map((_, i) => ({ from: `n${i}`, to: `n${(i + 1) % n}` }));
  let s = render({ nodes, edges }, p);
  if (spec.center) s += T(cx, cy + 14, spec.center, { size: 44, anchor: "middle", fill: p.accent, kind: "sans" });
  return svgWrap(W, H, s);
}
