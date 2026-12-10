import { pal, col, T, svgWrap } from "../lib/svg.mjs";

/**
 * Git-style commit graph. spec.lanes: [{name,color}] (top to bottom);
 * spec.commits: [{lane, x (0..n), parents:[commit index], tag?}] in order.
 */
export default function branches(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, lanes = spec.lanes, C = spec.commits;
  const maxX = Math.max(...C.map((c) => c.x)), x0 = 70, x1 = W - 70;
  const px = (c) => x0 + (maxX ? (c.x * (x1 - x0)) / maxX : 0);
  const gapY = spec.gapY || (H - 160) / Math.max(1, lanes.length - 1), top = spec.top ?? (H - (lanes.length - 1) * gapY) / 2;
  const py = (c) => top + c.lane * gapY;
  let s = "";
  C.forEach((c) => (c.parents || []).forEach((pi) => {
    const a = C[pi], x1_ = px(a), y1 = py(a), x2 = px(c), y2 = py(c);
    const color = col(lanes[Math.max(a.lane, c.lane) === a.lane ? c.lane : c.lane].color);
    const lc = col(lanes[c.lane === a.lane ? c.lane : c.lane].color);
    s += y1 === y2
      ? `<line x1="${x1_}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${lc}" stroke-width="8" stroke-linecap="round"/>`
      : `<path d="M${x1_} ${y1} C${x1_ + 90} ${y1} ${x2 - 90} ${y2} ${x2} ${y2}" fill="none" stroke="${lc}" stroke-width="8" stroke-linecap="round"/>`;
  }));
  C.forEach((c) => {
    s += `<circle cx="${px(c)}" cy="${py(c)}" r="22" fill="${p.panel}" stroke="${col(lanes[c.lane].color)}" stroke-width="8"/>`;
    if (c.tag) s += T(px(c), py(c) + (c.tagBelow ? 58 : -40), c.tag, { size: 22, anchor: "middle", fill: p.text, kind: "mono" });
  });
  lanes.forEach((l, i) => { s += T(x0 - 22, top + i * gapY - 40, l.name, { size: 24, fill: col(l.color) === "#3339a9" ? p.accent : theme === "paper" ? "#212023" : col(l.color), kind: "mono" }); });
  return svgWrap(W, H, s);
}
