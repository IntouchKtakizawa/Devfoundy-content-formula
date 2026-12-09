import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SCHOOL, SchoolId } from "../brand/tokens";
import { clamp, easeOutCubic, easeOutQuart, hashString, inv, smooth } from "../core/math";

export type Ctx = CanvasRenderingContext2D;
export type Course = { id: string; code: string; title: string; school: SchoolId; track: string | null };

// ───────────────────────── helpers
export function rr(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}
export function txt(g: Ctx, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left", spacing = 0) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  (g as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
  g.fillText(s, x, y);
  (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
}
export function wrapLines(g: Ctx, s: string, maxW: number, font: string) {
  g.font = font;
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (g.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** The DevFoundy mark, drawn from the official SVG numbers. cx,cy centre; size = tile edge. */
export function drawMark(g: Ctx, cx: number, cy: number, size: number, tile = true) {
  const k = size / 48;
  g.save();
  g.translate(cx, cy);
  if (tile) {
    g.fillStyle = C.orange;
    g.fillRect(-24 * k, -24 * k, 48 * k, 48 * k);
  }
  g.fillStyle = tile ? "#201f22" : C.orange;
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4);
    g.fillRect(-3 * k, -18 * k, 6 * k, 36 * k);
    g.restore();
  }
  g.restore();
}

function rng(seed: number) {
  let s = seed >>> 0 || 7;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// ───────────────────────── Academy cover art (port of academy/src/data/covers.js to canvas)
const INK = "#212023";
const PAPER = "#fffdf6";
export function drawCover(g: Ctx, id: string, school: SchoolId, x: number, y: number, w: number, h: number, label = "") {
  const s = w / 320; // art is authored at 320x180
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.scale(s, s);
  g.fillStyle = SCHOOL[school];
  g.fillRect(0, 0, 320, 180);
  g.globalAlpha = 0.16;
  g.strokeStyle = INK;
  g.lineWidth = 0.6;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.moveTo(0, i * 30);
    g.lineTo(320, i * 30);
    g.stroke();
  }
  g.globalAlpha = 1;
  const r = rng(hashString(id || school));
  const line = (x1: number, y1: number, x2: number, y2: number, lw: number) => {
    g.lineWidth = lw;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };
  const circle = (cx: number, cy: number, rad: number, fill: string | null, lw: number, dash: number[] = []) => {
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    g.setLineDash(dash);
    g.lineWidth = lw;
    g.strokeStyle = INK;
    g.stroke();
    g.setLineDash([]);
  };
  if (school === "ai" || school === "education") {
    const nodes = Array.from({ length: 9 }, () => [40 + r() * 240, 30 + r() * 120]);
    nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 110 && line(a[0], a[1], b[0], b[1], 1.4)));
    nodes.forEach((n, i) => circle(n[0], n[1], i === 2 ? 9 : 5.5, i === 2 ? C.orange : PAPER, 1.6));
    const cx = 250 + r() * 30, cy = 120;
    for (let k = 1; k <= 3; k++) circle(cx, cy, k * 14, null, 1, k % 2 ? [] : [3, 4]);
  } else if (school === "programming") {
    for (let i = 0; i < 7; i++) {
      const yy = 34 + i * 17, ww = 40 + r() * 150, xx = 46 + (i % 3) * 14;
      g.globalAlpha = i === 3 ? 1 : 0.85;
      g.fillStyle = i === 3 ? C.orange : INK;
      rr(g, xx, yy, ww, 7, 3.5);
      g.fill();
    }
    g.globalAlpha = 1;
    g.lineWidth = 1.6;
    g.strokeStyle = INK;
    rr(g, 30, 20, 230, 140, 8);
    g.stroke();
    g.font = `800 74px ${FONT_SANS}`;
    g.fillStyle = PAPER;
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.textAlign = "left";
    (g as unknown as { letterSpacing: string }).letterSpacing = "-6px";
    g.strokeText("{}", 248, 132);
    g.fillText("{}", 248, 132);
    (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
  } else if (school === "cs") {
    const size = 16;
    for (let yy = 0; yy < 8; yy++)
      for (let xx = 0; xx < 14; xx++) {
        const v = r();
        const px = 40 + xx * (size + 2), py = 22 + yy * (size + 2);
        if (v > 0.62) {
          g.fillStyle = v > 0.95 ? C.orange : INK;
          g.fillRect(px, py, size, size);
        } else {
          g.globalAlpha = 0.45;
          g.fillStyle = INK;
          g.fillRect(px + 6, py + 6, 4, 4);
          g.globalAlpha = 1;
        }
      }
  } else if (school === "creative") {
    const cx = 90 + r() * 40, cy = 90;
    circle(cx, cy, 54, PAPER, 1.8);
    g.save();
    g.translate(cx + 78, cy - 4);
    g.rotate(((8 + r() * 14) * Math.PI) / 180);
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.strokeRect(-48, -48, 96, 96);
    g.restore();
    g.beginPath();
    g.moveTo(cx + 120, 160);
    g.lineTo(cx + 170, 70);
    g.lineTo(cx + 220, 160);
    g.closePath();
    g.fillStyle = C.orange;
    g.fill();
    g.lineWidth = 1.8;
    g.strokeStyle = INK;
    g.stroke();
  } else {
    g.fillStyle = PAPER;
    g.fillRect(60, 18, 150, 150);
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.strokeRect(60, 18, 150, 150);
    for (let i = 0; i < 8; i++) {
      g.globalAlpha = i === 0 ? 1 : 0.6;
      g.fillStyle = INK;
      g.fillRect(78, 40 + i * 14, 70 + r() * 45, 5);
    }
    g.globalAlpha = 1;
    const cx = 230 + r() * 30;
    circle(cx, 118, 34, C.orange, 1.8);
    circle(230 + r() * 30, 118, 24, null, 1, [2, 3]);
  }
  if (label) {
    g.fillStyle = INK;
    g.fillRect(10, 150, label.length * 8 + 16, 20);
    g.font = `700 11px ${FONT_MONO}`;
    g.fillStyle = PAPER;
    g.textAlign = "left";
    (g as unknown as { letterSpacing: string }).letterSpacing = "1px";
    g.fillText(label, 18, 164);
    (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
  }
  g.restore();
}

/** One Academy course card (paper surface, cover, mono caption, title). 640x480 */
export const CARD_W = 640;
export const CARD_H = 470;
export function drawCourseCard(g: Ctx, c: Course, dark = false) {
  g.clearRect(0, 0, CARD_W, CARD_H);
  g.fillStyle = dark ? "#1f1e24" : C.surface;
  rr(g, 0, 0, CARD_W, CARD_H, 16);
  g.fill();
  g.save();
  rr(g, 0, 0, CARD_W, CARD_H, 16);
  g.clip();
  drawCover(g, c.id, c.school, 0, 0, CARD_W, 360, c.code);
  g.restore();
  g.strokeStyle = dark ? "#403c46" : C.line;
  g.lineWidth = 2;
  rr(g, 1, 1, CARD_W - 2, CARD_H - 2, 16);
  g.stroke();
  const SN: Record<string, string> = { ai: "Artificial Intelligence", programming: "Programming", cs: "Computer Science", creative: "Creative Technology", professional: "Professional Practice", education: "Education" };
  const track = (c.track ?? SN[c.school]).toUpperCase();
  txt(g, track, 28, 398, `600 18px ${FONT_MONO}`, dark ? "#b8b3bb" : C.muted, "left", 2);
  const lines = wrapLines(g, c.title, CARD_W - 56, `700 33px ${FONT_SANS}`);
  lines.slice(0, 2).forEach((l, i) => txt(g, l, 28, 436 + i * 38 - (lines.length > 1 ? 14 : 0), `700 33px ${FONT_SANS}`, dark ? C.cream : C.ink, "left", -0.5));
}

// ───────────────────────── window chrome
function chrome(g: Ctx, w: number, h: number, theme: "dark" | "light", title: string) {
  const dark = theme === "dark";
  const bg = dark ? "#17161b" : C.paper;
  const bar = dark ? "#222027" : "#eeece3";
  g.clearRect(0, 0, w, h);
  g.fillStyle = bg;
  rr(g, 0, 0, w, h, 26);
  g.fill();
  g.save();
  rr(g, 0, 0, w, h, 26);
  g.clip();
  g.fillStyle = bar;
  g.fillRect(0, 0, w, 64);
  g.fillStyle = dark ? "#34313a" : C.line;
  g.fillRect(0, 64, w, 2);
  ["#fb633e", "#ffb482", "#8b8fff"].forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(40 + i * 30, 32, 8.5, 0, Math.PI * 2);
    g.fill();
  });
  txt(g, title, w / 2, 40, `600 22px ${FONT_MONO}`, dark ? "#8e8996" : C.muted, "center", 1);
  g.restore();
  return { dark, top: 66 };
}
function edge(g: Ctx, w: number, h: number, dark: boolean) {
  g.strokeStyle = dark ? "#4a4652" : C.line;
  g.lineWidth = 3;
  rr(g, 1.5, 1.5, w - 3, h - 3, 26);
  g.stroke();
}

// ───────────────────────── syntax-highlighted code editor
const KW = new Set(["export", "function", "const", "let", "for", "return", "import", "from", "if", "type", "interface", "async", "await", "new", "of"]);
type Tok = { s: string; c: string };
function tokenize(line: string): Tok[] {
  const out: Tok[] = [];
  const re = /(\/\/.*$)|("[^"]*"|'[^']*'|`[^`]*`)|(\b\d[\d_]*\b)|([A-Za-z_$][\w$]*)|(\s+)|([^\sA-Za-z_$\d])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m[1]) out.push({ s: m[1], c: "#6f6b78" });
    else if (m[2]) out.push({ s: m[2], c: "#ffb482" });
    else if (m[3]) out.push({ s: m[3], c: "#ff8a6a" });
    else if (m[4]) {
      const w = m[4];
      const rest = line.slice(re.lastIndex);
      out.push({ s: w, c: KW.has(w) ? "#c0bbff" : /^\s*\(/.test(rest) ? "#7fd1b9" : "#f7f2e4" });
    } else out.push({ s: m[0], c: m[5] ? "#f7f2e4" : "#9d98a8" });
  }
  return out;
}

export function drawEditor(g: Ctx, w: number, h: number, code: string, file: string, tProg: number) {
  const { dark, top } = chrome(g, w, h, "dark", file);
  // tab strip
  g.fillStyle = "#1d1c22";
  g.fillRect(0, top, w, 58);
  g.fillStyle = "#17161b";
  rr(g, 24, top + 10, 300, 48, 10);
  g.fill();
  g.fillStyle = C.orange;
  g.fillRect(24, top + 55, 300, 3);
  txt(g, file, 52, top + 42, `500 22px ${FONT_MONO}`, C.cream);
  // gutter
  const lines = code.split("\n");
  const fs = 30, lh = 46, x0 = 130, y0 = top + 58 + 62;
  const total = code.length;
  let shown = Math.floor(total * clamp(tProg));
  g.font = `500 ${fs}px ${FONT_MONO}`;
  const cw = g.measureText("M").width;
  let lineNo = 0;
  let caret: [number, number] | null = null;
  for (const line of lines) {
    const y = y0 + lineNo * lh;
    const take = clamp(shown, 0, line.length);
    if (shown >= 0) {
      txt(g, String(lineNo + 1), 92, y, `500 ${fs - 4}px ${FONT_MONO}`, "#55515d", "right");
      let x = x0;
      let used = 0;
      for (const tk of tokenize(line)) {
        if (used >= take) break;
        const part = tk.s.slice(0, take - used);
        txt(g, part, x, y, `500 ${fs}px ${FONT_MONO}`, tk.c);
        x += part.length * cw;
        used += part.length;
      }
      if (shown <= line.length && shown >= 0 && caret === null) caret = [x0 + take * cw, y];
    }
    shown -= line.length + 1;
    lineNo++;
    if (shown < 0 && caret) break;
  }
  if (caret && Math.floor(tProg * 40) % 2 === 0) {
    g.fillStyle = C.orange;
    g.fillRect(caret[0] + 2, caret[1] - fs + 4, 4, fs + 6);
  }
  // minimap
  g.fillStyle = "#1d1c22";
  g.fillRect(w - 120, top + 58, 120, h - top - 58);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = i % 5 === 0 ? "rgba(251,99,62,0.55)" : "rgba(192,187,255,0.28)";
    g.fillRect(w - 100, top + 90 + i * 20, 20 + ((i * 37) % 60), 6);
  }
  edge(g, w, h, dark);
}

export function drawTerminal(g: Ctx, w: number, h: number, tProg: number) {
  const { dark, top } = chrome(g, w, h, "dark", "zsh — devfoundy-academy");
  const rows: [string, string, number][] = [
    ["~/devfoundy-academy ", "git:(main) ", 0],
    ["$ python3 -m http.server 8080", "", 0.0],
    ["Serving HTTP on :: port 8080 (http://[::]:8080/) ...", "out", 0.32],
    ["$ npm run check", "", 0.48],
    ["› node scripts/build-catalog.mjs --check", "dim", 0.62],
    ["› node scripts/validate-content.mjs", "dim", 0.74],
    ["› node --test tests/*.test.mjs", "dim", 0.86],
  ];
  let y = top + 70;
  const fs = 30;
  for (const [text, kind, at] of rows) {
    if (kind === "" && at === 0 && text.startsWith("~")) {
      txt(g, text, 40, y, `600 ${fs}px ${FONT_MONO}`, C.orangeSoft);
      g.font = `600 ${fs}px ${FONT_MONO}`;
      txt(g, "git:(main)", 40 + g.measureText(text).width, y, `600 ${fs}px ${FONT_MONO}`, C.blueLight);
      y += 52;
      continue;
    }
    const k = clamp((tProg - at) / 0.14);
    const n = Math.floor(text.length * (kind === "out" || kind === "dim" ? clamp(k * 3) : k));
    if (n > 0) txt(g, text.slice(0, n), 40, y, `500 ${fs}px ${FONT_MONO}`, kind === "out" ? "#7fd1b9" : kind === "dim" ? "#9d98a8" : C.cream);
    y += 48;
  }
  if (Math.floor(tProg * 50) % 2 === 0) {
    g.fillStyle = C.orange;
    g.fillRect(40, y - fs + 2, 16, fs);
  }
  edge(g, w, h, dark);
}

export function drawTokens(g: Ctx, w: number, h: number, tProg: number) {
  const { dark, top } = chrome(g, w, h, "light", "tokens.css");
  const sw: [string, string, string][] = [
    ["Paper", C.paper, C.ink],
    ["Ink", C.ink, C.paper],
    ["Blue", C.blue, "#fff"],
    ["Orange", C.orange, C.ink],
  ];
  txt(g, "BRAND", 56, top + 70, `700 22px ${FONT_MONO}`, C.muted, "left", 3);
  const sw0 = (w - 112 - 3 * 20) / 4;
  sw.forEach(([n, hex, fg], i) => {
    const k = easeOutQuart(clamp(tProg * 3 - i * 0.35));
    const x = 56 + i * (sw0 + 20);
    g.save();
    g.globalAlpha = k;
    g.fillStyle = hex;
    rr(g, x, top + 92 + (1 - k) * 24, sw0, 190, 14);
    g.fill();
    g.strokeStyle = C.line;
    g.lineWidth = 2;
    g.stroke();
    txt(g, n, x + 20, top + 92 + (1 - k) * 24 + 150, `700 28px ${FONT_SANS}`, fg, "left", -0.4);
    txt(g, hex.toUpperCase(), x + 20, top + 92 + (1 - k) * 24 + 176, `500 20px ${FONT_MONO}`, fg);
    g.restore();
  });
  txt(g, "SCHOOLS", 56, top + 350, `700 22px ${FONT_MONO}`, C.muted, "left", 3);
  (Object.keys(SCHOOL) as SchoolId[]).forEach((s, i) => {
    const k = easeOutQuart(clamp(tProg * 3 - 0.9 - i * 0.12));
    const x = 56 + i * ((w - 112) / 6);
    g.globalAlpha = k;
    g.fillStyle = SCHOOL[s];
    rr(g, x, top + 372, (w - 112) / 6 - 14, 88, 12);
    g.fill();
    g.globalAlpha = 1;
  });
  const k2 = easeOutQuart(clamp(tProg * 2 - 0.8));
  g.globalAlpha = k2;
  txt(g, "Aa", 56, top + 640, `800 190px ${FONT_SANS}`, C.ink, "left", -12);
  txt(g, "Aa", 380, top + 640, `italic 500 190px ${FONT_SERIF}`, C.blue, "left", -8);
  txt(g, "Helvetica Neue / Iowan Old Style", 56, top + 700, `500 24px ${FONT_MONO}`, C.muted);
  g.globalAlpha = 1;
  edge(g, w, h, false);
  void dark;
}

export function drawComponents(g: Ctx, w: number, h: number, tProg: number) {
  const { top } = chrome(g, w, h, "light", "components");
  const k = (a: number) => easeOutQuart(clamp(tProg * 3 - a));
  g.globalAlpha = k(0);
  txt(g, "Find your next", 60, top + 150, `800 92px ${FONT_SANS}`, C.ink, "left", -5);
  g.font = `800 92px ${FONT_SANS}`;
  (g as unknown as { letterSpacing: string }).letterSpacing = "-5px";
  const fw = g.measureText("Find your next ").width;
  (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
  txt(g, "course.", 60 + fw, top + 150, `italic 500 100px ${FONT_SERIF}`, C.blue, "left", -4);
  g.globalAlpha = k(0.3);
  g.strokeStyle = C.ink;
  g.lineWidth = 2.5;
  g.fillStyle = C.surface;
  rr(g, 60, top + 200, w - 120, 70, 35);
  g.fill();
  g.stroke();
  txt(g, "Search courses…", 110, top + 245, `500 28px ${FONT_SANS}`, C.muted);
  txt(g, "⌘K", w - 150, top + 244, `600 22px ${FONT_MONO}`, C.muted);
  g.globalAlpha = k(0.6);
  g.fillStyle = C.ink;
  rr(g, 60, top + 320, 280, 76, 6);
  g.fill();
  txt(g, "Explore Courses", 200, top + 368, `700 27px ${FONT_SANS}`, C.paper, "center", -0.3);
  g.strokeStyle = C.ink;
  rr(g, 364, top + 320, 280, 76, 6);
  g.stroke();
  txt(g, "Start Learning →", 504, top + 368, `700 27px ${FONT_SANS}`, C.ink, "center", -0.3);
  g.globalAlpha = k(0.9);
  (["All subjects", "Beginner", "Any length"] as const).forEach((c, i) => {
    g.fillStyle = C.panel;
    rr(g, 60 + i * 230, top + 450, 210, 58, 29);
    g.fill();
    txt(g, c, 60 + i * 230 + 105, top + 487, `600 22px ${FONT_SANS}`, C.inkSoft, "center");
  });
  g.globalAlpha = 1;
  edge(g, w, h, false);
}

export function drawGraphPanel(g: Ctx, w: number, h: number, tSec: number) {
  const { top } = chrome(g, w, h, "light", "graph");
  const sh = "ai";
  g.save();
  g.beginPath();
  g.rect(0, top, w, h - top);
  g.clip();
  g.translate(0, top);
  drawCover(g, "intro-to-ai", sh, 0, 0, w, h - top, "A·01");
  g.restore();
  // pulse ring
  const p = (tSec * 0.45) % 1;
  g.strokeStyle = `rgba(33,32,35,${0.5 * (1 - p)})`;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(w * 0.78, top + (h - top) * 0.66, 30 + p * 140, 0, Math.PI * 2);
  g.stroke();
  edge(g, w, h, false);
}

// ───────────────────────── screenshots in devices
export function drawBrowser(g: Ctx, w: number, h: number, img: HTMLImageElement, url: string, crop: [number, number, number, number] | null, scroll = 0) {
  const { dark, top } = chrome(g, w, h, "dark", url);
  g.save();
  rr(g, 0, 0, w, h, 26);
  g.clip();
  const [sx, sy, sw, sh] = crop ?? [0, 0, img.width, img.height];
  const dw = w, dh = h - top;
  const sc = Math.max(dw / sw, dh / sh);
  const vw = dw / sc, vh = dh / sc;
  const maxY = Math.max(0, sh - vh);
  g.drawImage(img, sx + (sw - vw) / 2, sy + scroll * maxY, vw, vh, 0, top, dw, dh);
  g.restore();
  edge(g, w, h, dark);
}

export function drawPhone(g: Ctx, w: number, h: number, img: HTMLImageElement, crop: [number, number, number, number]) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#0b0a0e";
  rr(g, 0, 0, w, h, 70);
  g.fill();
  g.strokeStyle = "#55505e";
  g.lineWidth = 5;
  rr(g, 2.5, 2.5, w - 5, h - 5, 68);
  g.stroke();
  g.save();
  rr(g, 18, 18, w - 36, h - 36, 54);
  g.clip();
  g.drawImage(img, crop[0], crop[1], crop[2], crop[3], 18, 18, w - 36, h - 36);
  g.restore();
  g.fillStyle = "#0b0a0e";
  rr(g, w / 2 - 70, 30, 140, 36, 18);
  g.fill();
}

// ───────────────────────── Academy window (light theme — the Academy's default, hero)
export function drawAcademy(g: Ctx, w: number, h: number, s: { head: number; sub: number; count: number; cover: number }) {
  const P = { bg: C.paper, bar: C.paper, rule: C.line, ink: C.ink, muted: C.muted, accent: C.blue, soft: "#3a383d", btn: C.ink, btnTxt: C.paper, outline: C.ink };
  g.clearRect(0, 0, w, h);
  g.fillStyle = P.bg;
  rr(g, 0, 0, w, h, 30);
  g.fill();
  g.save();
  rr(g, 0, 0, w, h, 30);
  g.clip();
  g.fillStyle = P.bar;
  g.fillRect(0, 0, w, 96);
  g.fillStyle = P.rule;
  g.fillRect(0, 96, w, 2);
  txt(g, "DevFoundy", 72, 64, `800 42px ${FONT_SANS}`, P.ink, "left", -2.4);
  g.font = `800 42px ${FONT_SANS}`;
  (g as unknown as { letterSpacing: string }).letterSpacing = "-2.4px";
  const bw = g.measureText("DevFoundy").width;
  (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
  txt(g, ".", 72 + bw, 64, `800 42px ${FONT_SANS}`, C.orange);
  g.strokeStyle = P.muted;
  g.lineWidth = 2;
  rr(g, 72 + bw + 22, 30, 138, 40, 3);
  g.stroke();
  txt(g, "ACADEMY", 72 + bw + 91, 57, `600 17px ${FONT_MONO}`, P.soft, "center", 2);
  const navX = [0, 138, 258, 346, 508];
  g.font = `600 26px ${FONT_SANS}`;
  ["Courses", "Pathways", "Labs", "My learning", "About"].forEach((n, i) => {
    if (i === 0) {
      g.fillStyle = C.panel;
      rr(g, 72 + bw + 205 + navX[i], 22, 130, 56, 6);
      g.fill();
    }
    txt(g, n, 72 + bw + 220 + navX[i], 62, `600 26px ${FONT_SANS}`, P.ink, "left", -0.3);
  });
  g.strokeStyle = P.rule;
  rr(g, w - 560, 24, 340, 50, 25);
  g.stroke();
  txt(g, "Search courses…", w - 500, 58, `500 23px ${FONT_SANS}`, P.muted);
  g.strokeStyle = P.ink;
  rr(g, w - 180, 24, 118, 50, 4);
  g.stroke();
  txt(g, "Your data", w - 121, 58, `700 22px ${FONT_SANS}`, P.ink, "center");
  drawMark(g, 94, 196, 22, false);
  txt(g, "DEVFOUNDY ACADEMY · FREE AND OPEN TO EVERYONE", 120, 204, `600 20px ${FONT_MONO}`, P.soft, "left", 2.6);
  const head = (txtS: string, y: number, font: string, color: string, k: number) => {
    g.save();
    g.beginPath();
    g.rect(60, y - 140, 1000, 190);
    g.clip();
    g.globalAlpha = clamp(k * 1.5);
    txt(g, txtS, 72, y + (1 - easeOutQuart(k)) * 130, font, color, "left", -8);
    g.restore();
  };
  head("Learn the", 400, `800 170px ${FONT_SANS}`, P.ink, s.head);
  head("technology.", 560, `800 170px ${FONT_SANS}`, P.ink, clamp(s.head * 1.2 - 0.2));
  head("Build the future.", 730, `italic 500 168px ${FONT_SERIF}`, P.accent, clamp(s.sub));
  g.globalAlpha = clamp(s.sub * 1.3 - 0.2);
  ["Explore free, practical courses in artificial intelligence, software", "development, computer science, and creative technology."].forEach((l, i) =>
    txt(g, l, 76, 830 + i * 44, `400 30px ${FONT_SANS}`, P.muted),
  );
  g.globalAlpha = clamp(s.sub * 1.3 - 0.35);
  g.fillStyle = P.btn;
  rr(g, 72, 952, 270, 82, 4);
  g.fill();
  txt(g, "Explore Courses", 207, 1004, `700 28px ${FONT_SANS}`, P.btnTxt, "center", -0.3);
  g.strokeStyle = P.outline;
  g.lineWidth = 2;
  rr(g, 362, 952, 270, 82, 4);
  g.stroke();
  txt(g, "Start Learning  →", 497, 1004, `700 28px ${FONT_SANS}`, P.ink, "center", -0.3);
  g.globalAlpha = 1;
  const cnt = Math.round(54 * easeOutCubic(clamp(s.count)));
  g.globalAlpha = clamp(s.count * 3);
  txt(g, "PUBLISHED COURSES", 76, 1120, `600 20px ${FONT_MONO}`, P.muted, "left", 2);
  txt(g, String(cnt), 74, 1182, `800 70px ${FONT_SANS}`, P.ink, "left", -3);
  g.globalAlpha = 1;
  g.restore();
  g.strokeStyle = C.line;
  g.lineWidth = 3;
  rr(g, 1.5, 1.5, w - 3, h - 3, 30);
  g.stroke();
}
