import { iso, isoBox, footprint, markBars } from "../lib/color.mjs";
import { shade, tint } from "../lib/color.mjs";

const SCHOOLS = ["#7fd1b9", "#f2c36b", "#f398aa", "#8fb7ef", "#c7db7b", "#ae9de9"]; // bottom -> top

/** Six school-coloured slabs, topped by a floating, glowing Academy mark. */
export default function slabStack({ id }, { box }) {
  const W = box.w, H = box.h;
  const size = 300, th = 20, gap = 22;
  const proj = iso({ cx: W / 2, cy: H - 262, sy: 0.42 });
  let svg = "";
  // contact shadow
  svg += `<defs><filter id="${id}-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26"/></filter>
    <radialGradient id="${id}-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fb633e" stop-opacity=".9"/><stop offset="1" stop-color="#fb633e" stop-opacity="0"/></radialGradient></defs>`;
  svg += `<polygon points="${footprint(proj, -10, -10, size + 20, size + 20, -6)}" fill="#000" opacity=".6" filter="url(#${id}-blur)" transform="translate(60 40)"/>`;
  SCHOOLS.forEach((c, i) => {
    const z = i * (th + gap);
    const j = i % 2 ? 14 : -14; // gentle stagger so the stack reads as separate plates
    svg += isoBox({ id: `${id}-s${i}`, proj, u: j, v: -j * 0.6, z, w: size, d: size, h: th, color: c, edge: 0.55 });
  });
  const zTop = (SCHOOLS.length - 1) * (th + gap) + th;
  // glow pooled on the top plate
  const cu = size / 2 - 7, cv = size / 2 + 4;
  const [gx, gy] = proj.p(cu, cv, zTop + 1);
  svg += `<ellipse cx="${gx}" cy="${gy}" rx="190" ry="84" fill="url(#${id}-glow)" opacity=".55"/>`;
  // floating extruded mark
  const lift = 88, scale = 4.2;
  const m = proj.p(cu, cv, zTop + lift);
  const layers = 14;
  for (let k = layers; k >= 0; k--) {
    const f = k / layers;
    const col = k === 0 ? "#fb633e" : shade("#fb633e", 0.25 + 0.55 * f);
    const z = zTop + lift - k * 1.8;
    const [px, py] = proj.p(cu, cv, z);
    svg += `<g transform="matrix(${0.866 * scale} ${0.5 * 0.84 * scale} ${-0.866 * scale} ${0.5 * 0.84 * scale} ${px} ${py})">${markBars(col)}</g>`;
  }
  // soft shadow of the mark on the plate
  const [sx, sy] = proj.p(cu + 14, cv + 14, zTop + 1);
  svg = svg.replace("<!--MARKSHADOW-->", "");
  svg += `<g transform="matrix(${0.866 * 3.6} ${0.5 * 0.84 * 3.6} ${-0.866 * 3.6} ${0.5 * 0.84 * 3.6} ${sx} ${sy})" opacity=".35" filter="url(#${id}-blur)">${markBars("#000")}</g>`;
  // highlight on the mark's front face
  const [hx, hy] = proj.p(cu, cv, zTop + lift);
  svg += `<g transform="matrix(${0.866 * scale} ${0.5 * 0.84 * scale} ${-0.866 * scale} ${0.5 * 0.84 * scale} ${hx} ${hy})" opacity=".12">${markBars("#fff").replace(/<rect /g, '<rect stroke="none" ')}</g>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>`;
}
