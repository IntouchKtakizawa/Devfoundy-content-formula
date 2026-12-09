import { shade, markBars } from "../lib/color.mjs";

/** The Academy asterisk, extruded in depth with a warm glow and contact shadow. */
export default function extrudedMark({ id, color = "#fb633e" }, { box }) {
  const W = box.w, H = box.h, cx = W / 2 - 16, cy = H / 2 - 18, k = Math.min(W, H) / 56;
  const N = 40, dx = 0.95, dy = 1.05;
  let g = `<defs>
    <radialGradient id="${id}-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${color}" stop-opacity=".55"/><stop offset=".55" stop-color="${color}" stop-opacity=".12"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
    <filter id="${id}-b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="30"/></filter>
    <linearGradient id="${id}-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a6e"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="#e2512c"/></linearGradient></defs>`;
  g += `<circle data-bleed cx="${cx + 50}" cy="${cy + 50}" r="${W * 0.5}" fill="url(#${id}-glow)"/>`;
  g += `<g transform="translate(${cx + N * dx * 0.5 + 40} ${cy + N * dy * 0.5 + 80}) scale(${k})" opacity=".55" filter="url(#${id}-b)">${markBars("#000")}</g>`;
  for (let i = N; i >= 1; i--) {
    const t = i / N;
    g += `<g transform="translate(${(cx + i * dx).toFixed(2)} ${(cy + i * dy).toFixed(2)}) scale(${k})">${markBars(shade(color, 0.3 + 0.6 * t))}</g>`;
  }
  g += `<g transform="translate(${cx} ${cy}) scale(${k})">${markBars(`url(#${id}-face)`)}</g>`;
  g += `<g transform="translate(${cx} ${cy}) scale(${k})" opacity=".55">${[0, 45, 90, 135].map((r) => `<line x1="-3" y1="-18" x2="-3" y2="18" stroke="#fff" stroke-width=".35" transform="rotate(${r})"/>`).join("")}</g>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}</svg>`;
}
