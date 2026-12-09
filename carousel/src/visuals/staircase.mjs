import { iso, isoBox, footprint } from "../lib/color.mjs";

/** Three ascending isometric blocks; numerals are mapped onto the lit top faces. */
export default function staircase({ id, steps = ["01", "02", "03"], colors = ["#c7db7b", "#fb633e", "#c0bbff"] }, { box }) {
  const W = box.w, H = box.h;
  const fp = 176, s = 138, heights = [76, 184, 292];
  const stepX = 2 * 0.866 * s;
  const totalW = stepX * (steps.length - 1) + 2 * fp * 0.866;
  const proj = iso({ cx: (W - totalW) / 2 + fp * 0.866, cy: H - fp - 36 });
  let svg = `<defs><filter id="${id}-b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="22"/></filter></defs>`;
  steps.forEach((_, i) => {
    svg += `<polygon points="${footprint(proj, i * s - 6, -i * s - 6, fp + 12, fp + 12, -4)}" fill="#000" opacity=".5" filter="url(#${id}-b)" transform="translate(44 30)"/>`;
  });
  steps.forEach((label, i) => {
    const u = i * s, v = -i * s, h = heights[i];
    svg += isoBox({ id: `${id}-c${i}`, proj, u, v, z: 0, w: fp, d: fp, h, color: colors[i], edge: 0.6 });
    svg += `<g transform="${proj.top(u, v, h)}"><text x="${fp / 2}" y="${fp / 2 + 20}" text-anchor="middle" data-decor font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="700" font-size="76" letter-spacing="-3" fill="#212023" fill-opacity=".82">${label}</text></g>`;
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>`;
}
