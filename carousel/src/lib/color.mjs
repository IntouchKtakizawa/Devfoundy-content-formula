// Colour + isometric helpers used by the 3D visuals.
export const hex = (h) => {
  const n = h.replace("#", "");
  const v = n.length === 3 ? n.split("").map((c) => c + c).join("") : n;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
};
export const toHex = (rgb) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const shade = (c, t) => mix(c, "#000000", t);   // t 0..1 darker
export const tint = (c, t) => mix(c, "#ffffff", t);    // t 0..1 lighter

// Isometric projection (screen y grows down). u = right-down axis, v = left-down axis, z = up.
export const iso = ({ cx = 0, cy = 0, sx = 0.866, sy = 0.5 } = {}) => ({
  p: (u, v, z = 0) => [cx + (u - v) * sx, cy + (u + v) * sy - z],
  // SVG matrix mapping a flat (u,v) plane onto the top face at height z
  top: (u0, v0, z = 0) => {
    const [e, f] = [cx + (u0 - v0) * sx, cy + (u0 + v0) * sy - z];
    return `matrix(${sx} ${sy} ${-sx} ${sy} ${e} ${f})`;
  },
});

const pts = (a) => a.map((p) => p.map((n) => +n.toFixed(2)).join(",")).join(" ");

/**
 * Isometric box with lit top, left and right faces.
 * Returns SVG markup (3 polygons + specular edges). id must be unique per page.
 */
export function isoBox({ id, proj, u = 0, v = 0, z = 0, w, d, h, color, edge = 0.5, gradient = true }) {
  const P = proj.p;
  const A = P(u, v, z + h), B = P(u + w, v, z + h), C = P(u + w, v + d, z + h), D = P(u, v + d, z + h);
  const a = P(u, v + d, z), b = P(u + w, v + d, z), c = P(u + w, v, z);
  const top = [A, B, C, D];
  const left = [D, C, b, a];     // faces the lower-left
  const right = [C, B, c, b];    // faces the lower-right
  const gid = `${id}-t`;
  const [tx0, ty0] = A, [tx1, ty1] = C;
  return `
  <defs>
    <linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${tx0}" y1="${ty0}" x2="${tx1}" y2="${ty1}">
      <stop offset="0" stop-color="${tint(color, 0.22)}"/><stop offset="1" stop-color="${shade(color, 0.06)}"/>
    </linearGradient>
    <linearGradient id="${id}-l" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(color, 0.22)}"/><stop offset="1" stop-color="${shade(color, 0.4)}"/>
    </linearGradient>
    <linearGradient id="${id}-r" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(color, 0.42)}"/><stop offset="1" stop-color="${shade(color, 0.6)}"/>
    </linearGradient>
  </defs>
  <polygon points="${pts(left)}" fill="url(#${id}-l)"/>
  <polygon points="${pts(right)}" fill="url(#${id}-r)"/>
  <polygon points="${pts(top)}" fill="${gradient ? `url(#${gid})` : color}"/>
  <polyline points="${pts([D, A, B])}" fill="none" stroke="#fff" stroke-opacity="${edge}" stroke-width="2" stroke-linejoin="round"/>
  <polyline points="${pts([D, a])}" fill="none" stroke="#fff" stroke-opacity="${edge * 0.35}" stroke-width="1.5"/>
  <polyline points="${pts([C, b])}" fill="none" stroke="#fff" stroke-opacity="${edge * 0.18}" stroke-width="1.5"/>`;
}

/** Footprint polygon (for soft contact shadows). */
export const footprint = (proj, u, v, w, d, z = 0) =>
  pts([proj.p(u, v, z), proj.p(u + w, v, z), proj.p(u + w, v + d, z), proj.p(u, v + d, z)]);

/** The Academy asterisk mark as 4 bars centred on 0,0 (viewBox -24..24). */
export const markBars = (fill, extra = "") =>
  [0, 45, 90, 135].map((r) => `<rect x="-3" y="-18" width="6" height="36" fill="${fill}" transform="rotate(${r})" ${extra}/>`).join("");
