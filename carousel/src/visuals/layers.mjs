import { iso, isoBox, footprint } from "../lib/color.mjs";
import { pal, col, T, svgWrap } from "../lib/svg.mjs";

/** Stacked isometric slabs with labels on the right. spec.layers: top to bottom [{label,color}]. */
export default function layers(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, id = spec.id, L = spec.layers, n = L.length;
  const size = 300, th = 22, gap = spec.gap || 46;
  const zTop = (n - 1) * (th + gap) + th, total = zTop + size * 2 * 0.42;
  const proj = iso({ cx: 330, cy: Math.max(zTop + 10, (H - total) / 2 + zTop), sy: 0.42 });
  let s = `<defs><filter id="${id}-bl"><feGaussianBlur stdDeviation="22"/></filter></defs>`;
  s += `<polygon points="${footprint(proj, -10, -10, size + 20, size + 20, -6)}" fill="#000" opacity="${theme === "paper" ? 0.2 : 0.55}" filter="url(#${id}-bl)" transform="translate(40 30)"/>`;
  const ys = [];
  [...L].reverse().forEach((l, i) => {
    const z = i * (th + gap);
    s += isoBox({ id: `${id}-l${i}`, proj, u: 0, v: 0, z, w: size, d: size, h: th, color: col(l.color), edge: 0.55 });
    const [rx, ry] = proj.p(size, size / 2, z + th / 2);
    ys.push([rx, ry, l]);
  });
  ys.reverse().forEach(([rx, ry, l]) => {
    s += `<line x1="${rx + 14}" y1="${ry}" x2="${600}" y2="${ry}" stroke="${p.line}" stroke-opacity=".55" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round"/>`;
    s += T(620, ry + 10, l.label, { size: 30, fill: p.text, kind: "sans" });
    if (l.sub) s += T(620, ry + 44, l.sub, { size: 22, fill: p.sub, kind: "mono", track: 1.5 });
  });
  return svgWrap(W, H, s);
}
