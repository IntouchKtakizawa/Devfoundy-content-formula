import { mulberry32 } from "../kit/theme";

/** Module kinds: f finder, u other function (timing/format/dark), d data, e error-correction, s separator (light). */
export type Kind = "f" | "u" | "d" | "e" | "s";
export type QR = { n: number; dark: boolean[][]; kind: Kind[][]; cw: number[][] };

// --- GF(256) Reed-Solomon (QR polynomial 0x11d) ---
const EXP: number[] = [], LOG: number[] = [];
(() => { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function rsEC(data: number[], ecLen: number): number[] {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) { const nx = new Array(gen.length + 1).fill(0); gen.forEach((g, j) => { nx[j] ^= g; nx[j + 1] ^= mul(g, EXP[i]); }); gen = nx; }
  const rem = new Array(ecLen).fill(0);
  for (const d of data) { const f = d ^ rem.shift()!; rem.push(0); gen.slice(1).forEach((g, j) => { rem[j] ^= mul(g, f); }); }
  return rem;
}

/** A real version-1-L QR code (21x21, 19 data + 7 EC bytes, mask 0) for a short ASCII message. */
export function qrV1(text: string): QR {
  const n = 21;
  const bytes = Array.from(text).map((c) => c.charCodeAt(0));
  let bits: number[] = [];
  const put = (v: number, len: number) => { for (let i = len - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8)); put(0, Math.min(4, 152 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let p = 0; data.length < 19; p++) data.push(p % 2 ? 0x11 : 0xec);
  const cws = [...data, ...rsEC(data, 7)];
  const dark = Array.from({ length: n }, () => new Array(n).fill(false));
  const fn = Array.from({ length: n }, () => new Array(n).fill(false));
  const kind: Kind[][] = Array.from({ length: n }, () => new Array(n).fill("d"));
  const cw = Array.from({ length: n }, () => new Array(n).fill(-1));
  const setF = (x: number, y: number, v: boolean, k: Kind) => { dark[y][x] = v; fn[y][x] = true; kind[y][x] = k; };
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      setF(x, y, d !== 2 && d !== 4, d === 4 ? "s" : "f");
    }
  };
  finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
  for (let i = 8; i < n - 8; i++) { setF(i, 6, i % 2 === 0, "u"); setF(6, i, i % 2 === 0, "u"); }
  // format info: L (01) + mask 0 (000)
  const fdata = (1 << 3) | 0; let rem = fdata;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const fb = ((fdata << 10) | rem) ^ 0x5412; const bit = (i: number) => ((fb >>> i) & 1) !== 0;
  for (let i = 0; i <= 5; i++) setF(8, i, bit(i), "u");
  setF(8, 7, bit(6), "u"); setF(8, 8, bit(7), "u"); setF(7, 8, bit(8), "u");
  for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i), "u");
  for (let i = 0; i < 8; i++) setF(n - 1 - i, 8, bit(i), "u");
  for (let i = 8; i < 15; i++) setF(8, n - 15 + i, bit(i), "u");
  setF(8, n - 8, true, "u");
  let k = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert;
      if (!fn[y][x] && k < cws.length * 8) {
        const b = ((cws[k >> 3] >>> (7 - (k & 7))) & 1) === 1;
        dark[y][x] = b !== ((x + y) % 2 === 0);
        cw[y][x] = k >> 3; kind[y][x] = k >> 3 >= 19 ? "e" : "d"; k++;
      }
    }
  }
  return { n, dark, kind, cw };
}

/** Illustrative larger QR (version v): real finders/timing, seeded random data. */
export function qrFake(v: number, seed = 5): QR {
  const n = 4 * v + 17, r = mulberry32(seed + v);
  const dark = Array.from({ length: n }, () => new Array(n).fill(false));
  const kind: Kind[][] = Array.from({ length: n }, () => new Array(n).fill("d"));
  const cw = Array.from({ length: n }, () => new Array(n).fill(-1));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) dark[y][x] = r() < 0.5;
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      dark[y][x] = d !== 2 && d !== 4; kind[y][x] = d === 4 ? "s" : "f";
    }
  };
  finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
  for (let i = 8; i < n - 8; i++) { dark[6][i] = i % 2 === 0; dark[i][6] = i % 2 === 0; kind[6][i] = "u"; kind[i][6] = "u"; }
  return { n, dark, kind, cw };
}
