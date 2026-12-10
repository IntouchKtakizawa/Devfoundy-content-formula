// Flat-panel SVG helpers shared by the diagram visuals (brand idiom: 2.5px outline, hard offset shadow).
import { esc } from "./markup.mjs";

export const COLORS = {
  ai: "#ae9de9", programming: "#c7db7b", cs: "#8fb7ef", creative: "#f398aa", professional: "#f2c36b", education: "#7fd1b9",
  orange: "#fb633e", orangeSoft: "#ffb482", lavender: "#c0bbff", blue: "#3339a9", cream: "#f7f2e4", paper: "#fffdf6", ink: "#212023", night: "#1a191e",
};
export const col = (c) => COLORS[c] || c || COLORS.lavender;

/** Per-theme palette for lines, panels and text. */
export function pal(theme) {
  if (theme === "paper") return { line: "#212023", panel: "#fffdf6", text: "#212023", sub: "#5c585b", accent: "#3339a9", rule: "#a9a499", hard: "#212023", soft: "#eeece3" };
  if (theme === "blue") return { line: "#f7f2e4", panel: "#232884", text: "#f7f2e4", sub: "#d6d2fa", accent: "#c0bbff", rule: "#7c82e0", hard: "#14177a", soft: "#2f35a0" };
  return { line: "#f7f2e4", panel: "#1a191e", text: "#f7f2e4", sub: "#a39ea8", accent: "#c0bbff", rule: "#524e57", hard: "#000000", soft: "#232228" };
}

export const SANS = "Helvetica Neue, Helvetica, Arial, sans-serif";
export const MONO = "ui-monospace, SF Mono, Menlo, Consolas, monospace";

/** Text. kind: "sans" (bold) | "mono" (uppercase tracked) | "code" (mono, no transform). */
export function T(x, y, str, { size = 30, anchor = "start", fill = "#212023", kind = "sans", weight, opacity = 1, track } = {}) {
  const mono = kind !== "sans";
  const w = weight || (kind === "sans" ? 700 : 500);
  const ls = track ?? (kind === "mono" ? size * 0.12 : kind === "sans" ? -size * 0.02 : 0);
  const s = kind === "mono" ? String(str).toUpperCase() : String(str);
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${mono ? MONO : SANS}" font-size="${size}" font-weight="${w}" letter-spacing="${ls}" fill="${fill}" opacity="${opacity}">${esc(s)}</text>`;
}

/** Rectangle with outline and hard offset shadow. */
export function panel(x, y, w, h, { fill = "#fffdf6", line = "#212023", hard = null, off = 7, r = 4, sw = 2.5, dash = null } = {}) {
  return (hard ? `<rect x="${x + off}" y="${y + off}" width="${w}" height="${h}" rx="${r}" fill="${hard}"/>` : "") +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${line}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
}

/** Arrowhead polygon at (x,y) pointing along angle (radians). */
export function head(x, y, ang, color, s = 14) {
  const p = [[0, 0], [-s, -s * 0.55], [-s, s * 0.55]].map(([a, b]) => [x + a * Math.cos(ang) - b * Math.sin(ang), y + a * Math.sin(ang) + b * Math.cos(ang)].map((n) => n.toFixed(1)).join(",")).join(" ");
  return `<polygon points="${p}" fill="${color}"/>`;
}

/** Straight connector from a to b with optional arrowhead, trimmed by `pad` at both ends. */
export function link(a, b, { color = "#212023", w = 3, dash = null, arrow = true, pad = 0, padA = pad, padB = pad } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const A = [a[0] + ux * padA, a[1] + uy * padA], B = [b[0] - ux * padB, b[1] - uy * padB];
  const e = arrow ? [B[0] - ux * 10, B[1] - uy * 10] : B;
  return `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${e[0].toFixed(1)}" y2="${e[1].toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>` + (arrow ? head(B[0], B[1], Math.atan2(dy, dx), color) : "");
}

export const svgWrap = (W, H, inner) => `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${inner}</svg>`;
