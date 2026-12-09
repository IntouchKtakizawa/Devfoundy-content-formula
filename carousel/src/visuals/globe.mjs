import { shade, tint } from "../lib/color.mjs";

// Wireframe globe: meridians/parallels, glowing nodes, arcs and an orbit ring with satellite chips.
export default function globe({ id, ink = "#3339a9" }, { box, theme }) {
  const W = box.w, H = box.h, cx = W / 2, cy = H / 2 - 22, R = Math.min(H * 0.4, 240);
  const tilt = 0.34, axis = -22;
  const line = theme === "night" ? "#c0bbff" : ink;
  let g = "";
  g += `<defs>
    <radialGradient id="${id}-sph" cx="34%" cy="28%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e6e5f8"/><stop offset="1" stop-color="#a9a5ee"/></radialGradient>
    <radialGradient id="${id}-term" cx="32%" cy="26%" r="95%"><stop offset=".55" stop-color="#14177a" stop-opacity="0"/><stop offset="1" stop-color="#14177a" stop-opacity=".5"/></radialGradient>
    <radialGradient id="${id}-halo" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="#fb633e" stop-opacity=".0"/><stop offset=".8" stop-color="#fb633e" stop-opacity=".25"/><stop offset="1" stop-color="#fb633e" stop-opacity="0"/></radialGradient>
    <filter id="${id}-b" x="-60%" y="-400%" width="220%" height="900%"><feGaussianBlur stdDeviation="22"/></filter>
    <clipPath id="${id}-clip"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>`;
  g += `<ellipse cx="${cx + 24}" cy="${cy + R + 22}" rx="${R * 0.8}" ry="26" fill="#14177a" opacity=".38" filter="url(#${id}-b)"/>`;
  // orbit ring, back half
  const ro = R * 1.42, rv = R * 0.34, ra = -18;
  g += `<g transform="rotate(${ra} ${cx} ${cy})"><path d="M ${cx - ro} ${cy} A ${ro} ${rv} 0 0 1 ${cx + ro} ${cy}" fill="none" stroke="${line}" stroke-opacity=".5" stroke-width="2.5" stroke-dasharray="3 12" stroke-linecap="round"/></g>`;
  // sphere body
  g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#${id}-sph)"/>`;
  g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#${id}-term)"/>`;
  // wireframe (rotated by axis tilt)
  let wf = "";
  for (let k = 1; k < 6; k++) { // meridians
    const a = (k / 6) * Math.PI;
    wf += `<ellipse cx="${cx}" cy="${cy}" rx="${(R * Math.abs(Math.cos(a))).toFixed(2)}" ry="${R}" />`;
  }
  wf += `<line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}"/>`;
  for (let k = -2; k <= 2; k++) { // parallels
    const lat = (k / 3) * (Math.PI / 2) * 0.95, r = R * Math.cos(lat), y = cy + R * Math.sin(lat) * 0.97;
    wf += `<ellipse cx="${cx}" cy="${y.toFixed(2)}" rx="${r.toFixed(2)}" ry="${(r * tilt).toFixed(2)}" />`;
  }
  g += `<g clip-path="url(#${id}-clip)"><g transform="rotate(${axis} ${cx} ${cy})" fill="none" stroke="${ink}" stroke-opacity=".5" stroke-width="1.8">${wf}</g></g>`;
  g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${ink}" stroke-opacity=".75" stroke-width="2.5"/>`;
  // nodes (lon/lat on the visible hemisphere) + arcs
  const nodes = [[-62, 18], [-18, 42], [24, 12], [58, -20], [-30, -32], [8, -52], [72, 34]];
  const P = nodes.map(([lo, la]) => {
    const l = (lo * Math.PI) / 180, p = (la * Math.PI) / 180;
    return [cx + R * Math.cos(p) * Math.sin(l), cy - R * Math.sin(p)];
  });
  const arcs = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [5, 3], [3, 6], [2, 6]];
  g += arcs.map(([a, b]) => {
    const [x1, y1] = P[a], [x2, y2] = P[b], mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 52;
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#212023" stroke-width="2.6" stroke-linecap="round"/>`;
  }).join("");
  g += P.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === 2 ? 17 : 11}" fill="${i === 2 ? "#fb633e" : "#fffdf6"}" stroke="#212023" stroke-width="3"/>`).join("");
  g += `<circle cx="${P[2][0].toFixed(1)}" cy="${P[2][1].toFixed(1)}" r="46" fill="url(#${id}-halo)"/>`;
  // specular rim
  g += `<path d="M ${cx - R * 0.86} ${cy - R * 0.36} A ${R} ${R} 0 0 1 ${cx - R * 0.2} ${cy - R * 0.97}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`;
  // orbit ring, front half + satellites
  const sat = [["#c7db7b", 0.18], ["#f398aa", 0.52], ["#f2c36b", 0.86]];
  g += `<g transform="rotate(${ra} ${cx} ${cy})"><path d="M ${cx - ro} ${cy} A ${ro} ${rv} 0 0 0 ${cx + ro} ${cy}" fill="none" stroke="${line}" stroke-width="3"/>`;
  sat.forEach(([c, t]) => {
    const ang = Math.PI * t, x = cx - ro * Math.cos(ang), y = cy + rv * Math.sin(ang);
    g += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${-ra})"><rect x="-22" y="-22" width="44" height="44" rx="4" fill="${c}" stroke="#212023" stroke-width="3" transform="translate(6 6)" opacity=".28"/><rect x="-22" y="-22" width="44" height="44" rx="4" fill="${c}" stroke="#212023" stroke-width="3"/></g>`;
  });
  g += `</g>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}</svg>`;
}
