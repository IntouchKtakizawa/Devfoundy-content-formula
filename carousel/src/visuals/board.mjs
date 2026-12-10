import { iso, isoBox, footprint } from "../lib/color.mjs";
import { pal, col, T, svgWrap } from "../lib/svg.mjs";

/**
 * Isometric motherboard with parts. spec.parts: any of cpu, ram, gpu, storage.
 * spec.hot: part drawn in orange. Labels sit beside the board.
 */
export default function board(spec, { box, theme }) {
  const p = pal(theme), W = box.w, H = box.h, id = spec.id;
  const parts = spec.parts || ["cpu", "ram", "gpu", "storage"];
  const proj = iso({ cx: W / 2 + 20, cy: 96, sy: 0.46 });
  let s = `<defs><filter id="${id}-bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter></defs>`;
  s += `<polygon points="${footprint(proj, 0, 0, 500, 380, -8)}" fill="#000" opacity="${theme === "paper" ? 0.22 : 0.55}" filter="url(#${id}-bl)" transform="translate(40 40)"/>`;
  s += isoBox({ id: `${id}-pcb`, proj, u: 0, v: 0, z: 0, w: 500, d: 380, h: 22, color: "#2f6f5e", edge: 0.5 });
  const spec2 = {
    cpu: { u: 170, v: 130, w: 130, d: 130, h: 34, c: "professional", at: [230, 195] , side: "L", text: "CPU" },
    ram: { u: 380, v: 60, w: 36, d: 260, h: 36, c: "cs", text: "RAM", side: "R" },
    gpu: { u: 40, v: 270, w: 300, d: 80, h: 44, c: "ai", text: "GPU", side: "L" },
    storage: { u: 40, v: 40, w: 90, d: 90, h: 24, c: "creative", text: "STORAGE", side: "L" },
  };
  const order = ["storage", "ram", "cpu", "gpu"].filter((k) => parts.includes(k));
  const labels = [];
  for (const k of order) {
    const a = spec2[k], color = spec.hot === k ? "#fb633e" : col(a.c);
    s += isoBox({ id: `${id}-${k}`, proj, u: a.u, v: a.v, z: 22, w: a.w, d: a.d, h: a.h, color, edge: 0.6 });
    if (k === "ram") for (let i = 1; i < 4; i++) s += isoBox({ id: `${id}-r${i}`, proj, u: a.u - i * 56, v: a.v, z: 22, w: a.w, d: a.d, h: a.h, color, edge: 0.6 });
    const [lx, ly] = proj.p(a.u + a.w / 2, a.v + a.d / 2, 22 + a.h);
    labels.push({ k, lx, ly, t: a.text, side: a.side });
  }
  // labels with horizontal leader lines
  const left = [], right = [];
  for (const l of labels) (l.side === "L" ? left : right).push(l);
  for (const [grp, isL] of [[left, true], [right, false]]) {
    grp.sort((a, b) => a.ly - b.ly);
    let prev = -1e9;
    for (const l of grp) {
      const y = Math.max(l.ly, prev + 64); prev = y;
      const x = isL ? 96 : W - 96, ex = isL ? x + (l.t.length * 18) + 20 : x - (l.t.length * 18) - 20;
      s += `<polyline points="${l.lx},${l.ly} ${ex},${y - 9}" fill="none" stroke="${p.line}" stroke-opacity=".6" stroke-width="2.5"/>`;
      s += `<circle cx="${l.lx}" cy="${l.ly}" r="6" fill="${p.line}"/>`;
      s += T(x, y, l.t, { size: 28, anchor: isL ? "start" : "end", fill: p.text, kind: "mono", weight: 600 });
    }
  }
  return svgWrap(W, H, s);
}
