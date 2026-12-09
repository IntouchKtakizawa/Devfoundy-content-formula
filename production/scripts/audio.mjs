// Procedural score + SFX for one film, from src/videos/dNN-*.meta.json (bpm, root, mode, hits, ticks, energy, seed).
// usage: node scripts/audio.mjs d03 [d04 ...] | all     -> public/audio/dNN.wav (48 kHz stereo 16-bit). Original, no samples, nothing to license.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vdir = path.join(root, "src/videos");
const out = path.join(root, "public/audio");
fs.mkdirSync(out, { recursive: true });
const SR = 48000;
const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10] };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function render(meta) {
  const D = meta.duration, N = Math.ceil(D * SR);
  const L = new Float32Array(N), R = new Float32Array(N);
  const rand = rng(meta.seed * 977 + 13);
  const scale = SCALES[meta.mode] ?? SCALES.minor;
  const beat = 60 / meta.bpm, bar = beat * 4;
  const energyKeys = meta.energy ?? [[0, 0.35], [3, 0.6], [D * 0.5, 0.8], [D - 8, 0.95], [D - 4, 0.55], [D, 0.2]];
  const energy = (t) => { if (t <= energyKeys[0][0]) return energyKeys[0][1]; for (let i = 0; i < energyKeys.length - 1; i++) { const [a, ea] = energyKeys[i], [b, eb] = energyKeys[i + 1]; if (t <= b) return ea + (eb - ea) * ((t - a) / (b - a)); } return energyKeys[energyKeys.length - 1][1]; };
  const note = (deg, oct = 0) => meta.root + scale[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct);
  const prog = [0, 5, 3, 4];
  const chordAt = (t) => prog[Math.floor(t / bar) % 4];
  const put = (t0, fn, dur, amp, pan = 0) => { const i0 = Math.max(0, Math.floor(t0 * SR)), i1 = Math.min(N, Math.floor((t0 + dur) * SR)); const gl = amp * (pan <= 0 ? 1 : 1 - pan), gr = amp * (pan >= 0 ? 1 : 1 + pan); for (let i = i0; i < i1; i++) { const t = (i - t0 * SR) / SR; const v = fn(t); L[i] += v * gl; R[i] += v * gr; } };
  const duck = new Float32Array(N).fill(1); // sidechain curve for pad/bass
  // pads
  for (let b = 0; b * bar < D; b++) {
    const t0 = b * bar, e = energy(t0), d = chordAt(t0);
    [0, 2, 4].forEach((o, vi) => {
      const f = mtof(note(d + o, 1)), f2 = f * 1.004;
      put(t0, (t) => { const env = Math.min(1, t / 0.5) * Math.min(1, (bar + 0.7 - t) / 0.7); return (Math.sin(2 * Math.PI * f * t) + Math.sin(2 * Math.PI * f2 * t) * 0.8 + 0.25 * Math.sin(4 * Math.PI * f * t)) * env * 0.05 * (0.5 + 0.5 * e); }, bar + 0.7, 1, vi === 1 ? -0.4 : vi === 2 ? 0.4 : 0);
    });
  }
  // kick, hats, bass, arp
  const kicks = [];
  for (let n = 0; n * beat < D; n++) {
    const t = n * beat, e = energy(t);
    const kickOn = t > 0.3 && (e > 0.62 || (e > 0.4 && n % 2 === 0));
    if (kickOn) { kicks.push(t); put(t, (x) => Math.sin(2 * Math.PI * (45 * x + (110 - 45) * 0.045 * (1 - Math.exp(-x / 0.045)))) * Math.exp(-x * 11) * 0.9, 0.35, 0.55 * Math.min(1, 0.55 + e)); }
    if (e > 0.5) for (const off of [0.5]) { const th = t + off * beat; let lp = 0; put(th, (x) => { const nz = rand() * 2 - 1; const hp = nz - lp; lp += hp * 0.55; return hp * Math.exp(-x * 60); }, 0.08, 0.16 * e, 0.25); }
    if (e > 0.88) { const th = t + 0.25 * beat; let lp = 0; put(th, (x) => { const nz = rand() * 2 - 1; const hp = nz - lp; lp += hp * 0.55; return hp * Math.exp(-x * 80); }, 0.06, 0.09, -0.25); }
    // bass on 8ths
    if (t > 2.2 && e > 0.5) for (const off of [0, 0.5]) { const tb = t + off * beat; const f = mtof(note(chordAt(tb), -1)); put(tb, (x) => (Math.sin(2 * Math.PI * f * x) + 0.3 * Math.sin(4 * Math.PI * f * x)) * Math.exp(-x * 7) * 0.22 * e, beat * 0.55, 1); }
  }
  // arp 16ths
  const pattern = Array.from({ length: 16 }, () => Math.floor(rand() * 5));
  const sixteenth = beat / 4;
  for (let n = 0; n * sixteenth < D - 1; n++) {
    const t = n * sixteenth + 0.0, e = energy(t);
    if (t < 1.5 || e < 0.45) continue;
    if (n % 4 === 3 && rand() < 0.5) continue;
    const d = chordAt(t) + [0, 2, 4, 7, 9][pattern[n % 16]];
    const f = mtof(note(d, 2));
    put(t, (x) => (Math.sin(2 * Math.PI * f * x) * 0.7 + Math.sin(2 * Math.PI * f * 2 * x) * 0.25 * Math.exp(-x * 20)) * Math.exp(-x * 9) * 0.065 * Math.min(1, e + 0.1), 0.35, 1, (n % 2 ? 0.45 : -0.45));
  }
  // sidechain duck applied after mixing is hard; approximate by ducking pad+bass already summed -> skip heavy approach (kick envelope is loud enough)
  // SFX: hits (riser + impact), ticks
  for (const h of meta.hits) {
    const rl = Math.min(0.9, h);
    let lp = 0;
    put(h - rl, (x) => { const k = x / rl; const nz = rand() * 2 - 1; const a = 0.02 + 0.5 * k * k; lp += (nz - lp) * a; return lp * k * k * 1.6; }, rl, 0.3, 0);
    put(h, (x) => Math.sin(2 * Math.PI * (38 * x + 70 * 0.09 * (1 - Math.exp(-x / 0.09)))) * Math.exp(-x * 3.2), 1.4, 0.8);
    let lp2 = 0;
    put(h, (x) => { const nz = rand() * 2 - 1; lp2 += (nz - lp2) * 0.35; return lp2 * Math.exp(-x * 9); }, 0.5, 0.35);
    put(h, (x) => Math.sin(2 * Math.PI * mtof(note(0, 2)) * x) * Math.exp(-x * 3) * 0.5, 1.0, 0.18);
  }
  for (const k of meta.ticks) {
    const f = mtof(note([4, 2, 0, 1][Math.floor(rand() * 4)], 3));
    put(k, (x) => Math.sin(2 * Math.PI * f * x) * Math.exp(-x * 26), 0.2, 0.17, rand() * 0.6 - 0.3);
    let lp = 0; put(k, (x) => { const nz = rand() * 2 - 1; const hp = nz - lp; lp += hp * 0.4; return hp * Math.exp(-x * 160); }, 0.03, 0.12);
  }
  // master: fades, soft clip, normalise to -2 dBFS
  for (let i = 0; i < N; i++) {
    const t = i / SR; const g = Math.min(1, t / 0.15) * Math.min(1, (D - t) / 1.0);
    L[i] = Math.tanh(L[i] * 1.1) * g; R[i] = Math.tanh(R[i] * 1.1) * g;
  }
  let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const norm = 0.794 / (pk || 1);
  const pcm = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) { pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), i * 4); pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), i * 4 + 2); }
  const hdr = Buffer.alloc(44);
  hdr.write("RIFF", 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write("WAVEfmt ", 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22); hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write("data", 36); hdr.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(out, `${meta.id}.wav`), Buffer.concat([hdr, pcm]));
  return { id: meta.id, seconds: D, preNormPeak: pk.toFixed(2) };
}

const want = process.argv.slice(2);
const metas = fs.readdirSync(vdir).filter((f) => f.endsWith(".meta.json")).map((f) => JSON.parse(fs.readFileSync(path.join(vdir, f), "utf8")));
for (const m of metas) if (want.includes("all") || want.includes(m.id)) console.log(JSON.stringify(render(m)));
