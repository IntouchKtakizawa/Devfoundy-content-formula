import { esc, inline } from "../lib/markup.mjs";

const SCHOOL = {
  ai: { c: "#ae9de9", label: "AI" },
  programming: { c: "#c7db7b", label: "Programming" },
  cs: { c: "#8fb7ef", label: "Computer science" },
  creative: { c: "#f398aa", label: "Creative" },
  professional: { c: "#f2c36b", label: "Professional" },
  education: { c: "#7fd1b9", label: "Education" },
};
export const SCHOOLS = SCHOOL;

// A small node graph, echoing the Academy cover art.
function graph(seed) {
  const pts = [[40, 190], [96, 120], [178, 150], [250, 82], [300, 160], [350, 116]];
  const rot = seed % 3;
  const P = pts.map(([x, y], i) => [x + (rot === 1 ? i * 3 : 0), y + (rot === 2 ? (i % 2 ? -14 : 12) : 0)]);
  const edges = [[0, 1], [1, 2], [2, 3], [1, 3], [3, 4], [2, 4], [4, 5], [3, 5], [0, 2]];
  return `<svg viewBox="0 0 400 250" width="100%" height="100%" aria-hidden="true">
    <g stroke="#212023" stroke-width="2.4" fill="none">${edges.map(([a, b]) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`).join("")}</g>
    ${P.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 1 ? 14 : 10}" fill="${i === 1 ? "#fb633e" : "#fff"}" stroke="#212023" stroke-width="2.4"/>`).join("")}
  </svg>`;
}

/** Three fanned, perspective-rotated course cards (rendered with real CSS 3D). */
export default function courseCards({ cards = [] }, { box, theme }) {
  const hard = theme === "night" ? "#f7f2e4" : "#212023";
  const pos = [
    { x: -176, y: -100, z: -190 },
    { x: -90, y: -50, z: -95 },
    { x: 0, y: 0, z: 0 },
  ];
  const list = cards.slice(0, 3);
  const off = 3 - list.length;
  const html = list.map((c, i) => {
    const s = SCHOOL[c.school] || SCHOOL.ai;
    const p = pos[i + off];
    const back = i + off < 2;
    const d = back ? " data-decor" : "";
    return `<div class="card3d${back ? " back" : ""}" style="--c:${s.c};--hard:${hard};transform:translate3d(${p.x}px,${p.y}px,${p.z}px)">
      <div class="cover">${graph(i)}<span class="chip"${d}>${esc(c.code || s.label)}</span></div>
      <div class="meta"${d}><span class="kind mono">${esc(s.label)} · ${esc(c.kind || "Course")}</span><span class="ttl">${inline(c.title)}</span></div>
    </div>`;
  }).join("");
  return `<div class="stage3d" style="width:${box.w}px;height:${box.h}px"><div class="rig">${html}</div></div>`;
}
