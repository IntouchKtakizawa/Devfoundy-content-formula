import { pal, col, T, panel, svgWrap } from "../lib/svg.mjs";

/** Rows of bit cells. spec.rows: [{bits:"01000001", label:"65", note:"letter A"}]. */
export default function bits(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, rows = spec.rows;
  const cell = spec.cell || 92, gap = 10, rowW = 8 * cell + 7 * gap, x0 = (W - rowW) / 2;
  const rh = H / rows.length;
  let s = "";
  rows.forEach((r, k) => {
    const y = k * rh + (rh - cell - 70) / 2;
    [...r.bits].forEach((b, i) => {
      const on = b === "1";
      s += panel(x0 + i * (cell + gap), y, cell, cell, { fill: on ? col(spec.on || "lavender") : p.panel, line: p.line === "#f7f2e4" && on ? "#212023" : p.line, hard: on ? p.hard : null, off: 6 });
      s += T(x0 + i * (cell + gap) + cell / 2, y + cell / 2 + 17, b, { size: 56, anchor: "middle", fill: on ? "#212023" : p.sub, kind: "code", weight: 600 });
    });
    s += T(W / 2, y + cell + 54, r.label, { size: 36, anchor: "middle", fill: p.text });
  });
  return svgWrap(W, H, s);
}
