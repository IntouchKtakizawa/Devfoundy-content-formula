import { iso, isoBox, footprint } from "../lib/color.mjs";
import { pal, col, T, svgWrap } from "../lib/svg.mjs";

/**
 * Isometric bars (sorting, binary search, roadmap steps).
 * spec.values: heights (any scale); spec.top: text on each top face (default: the value);
 * spec.colors: per-bar colour (name|hex) or one default; spec.dim: bar indexes drawn faded;
 * spec.below: {index: "LOW"} mono pointer labels under bars; spec.max: scale reference.
 */
export default function bars(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, id = spec.id;
  const v = spec.values, n = v.length;
  const stepX = Math.min(spec.stepX || 112, (W - 140) / (n - 1 || 1)), s = stepX / (2 * 0.866), fp = s - 12;
  const proj = iso({ cx: W / 2 - ((n - 1) * stepX) / 2, cy: H - (spec.below ? 120 : 80) - fp });
  const max = spec.max || Math.max(...v), hMax = spec.hMax || H - 250;
  let svg = "";
  for (let i = 0; i < n; i++) svg += `<polygon points="${footprint(proj, i * s - 4, -i * s - 4, fp + 8, fp + 8, -3)}" fill="#000" opacity="${theme === "paper" ? 0.16 : 0.45}" transform="translate(16 12)"/>`;
  for (let i = 0; i < n; i++) {
    const h = Math.max(28, (v[i] / max) * hMax), u = i * s, vv = -i * s;
    const c = Array.isArray(spec.colors) ? spec.colors[i] : spec.colors || "lavender";
    const dim = (spec.dim || []).includes(i);
    svg += `<g opacity="${dim ? 0.42 : 1}">${isoBox({ id: `${id}-b${i}`, proj, u, v: vv, z: 0, w: fp, d: fp, h, color: col(c), edge: 0.55 })}`;
    const label = spec.top ? spec.top[i] : String(v[i]);
    if (label !== "" && label != null) svg += `<g transform="${proj.top(u, vv, h)}">${T(fp / 2, fp / 2 + (spec.topSize ? spec.topSize * 0.38 : 14), label, { size: spec.topSize || 36, anchor: "middle", fill: "#212023", kind: spec.topKind || "sans", opacity: 0.9, track: spec.topKind ? 0 : -1 })}</g>`;
    svg += `</g>`;
  }
  for (const [i, t] of Object.entries(spec.below || {})) {
    const [x, y] = proj.p(i * s + fp / 2 + 4, -i * s + fp / 2 + 4, 0);
    svg += T(x, y + 74, t, { size: 24, anchor: "middle", fill: p.accent, kind: "mono" });
  }
  return svgWrap(W, H, svg);
}
