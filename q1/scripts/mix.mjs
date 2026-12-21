// Final audio mix for one film: narration (q1/work/<id>.nar.wav) + procedural score/SFX (score.mjs) with sidechain ducking.
//   node q1/scripts/mix.mjs <id>   ->  q1/public/audio/<id>.wav (48 kHz stereo pcm16)
// Music/SFX parameters come from q1/scripts/<id>.json "music": { bpm, root, mode, seed, hitSentences:[idx], energy?:[[t,e]] }
// (hits land on the start of the listed sentences; ticks on every ~6th word).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderScore } from "./score.mjs";
const q1 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const id = process.argv[2];
const script = JSON.parse(fs.readFileSync(path.join(q1, "scripts", `${id}.json`), "utf8"));
const timing = JSON.parse(fs.readFileSync(path.join(q1, "audio", `${id}.timing.json`), "utf8"));
const wav = fs.readFileSync(path.join(q1, "work", `${id}.nar.wav`));
const SR = 48000, N = Math.ceil(timing.total * SR);
let off = 12; while (wav.toString("ascii", off, off + 4) !== "data") off += 8 + wav.readUInt32LE(off + 4);
const nn = wav.readUInt32LE(off + 4) / 2;
const nar = new Float32Array(N); for (let i = 0; i < Math.min(nn, N); i++) nar[i] = wav.readInt16LE(off + 8 + i * 2) / 32768;
const m = script.music ?? { bpm: 100, root: 40, mode: "minor", seed: 7, hitSentences: [] };
const hits = (m.hitSentences ?? []).map((i) => Math.max(0.8, timing.sentences[i]?.s ?? 1)).filter((t) => t < timing.total - 1);
const ticks = timing.words.filter((_, i) => i % 6 === 3).map((w) => w.s).filter((t) => t > 1);
const { L, R } = renderScore({ duration: timing.total, bpm: m.bpm, root: m.root, mode: m.mode, seed: m.seed, hits, ticks, energy: m.energy ?? [[0, 0.3], [timing.total * 0.5, 0.6], [timing.total - 6, 0.75], [timing.total, 0.2]] });
// narration envelope -> duck curve (attack 40 ms, release 350 ms)
const hop = SR / 100, nE = Math.floor(N / hop); const env = new Float32Array(nE);
for (let i = 0; i < nE; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = nar[i * hop + k]; s += v * v; } env[i] = Math.sqrt(s / hop); }
let duck = 0; const duckAt = new Float32Array(nE);
for (let i = 0; i < nE; i++) { const tgt = env[i] > 0.02 ? 1 : 0; duck += (tgt - duck) * (tgt > duck ? 0.35 : 0.03); duckAt[i] = duck; }
const out = Buffer.alloc(N * 4);
let pk = 0; const oL = new Float32Array(N), oR = new Float32Array(N);
// music bus level: score peaks ~1.0 -> bed at -19 dB (0.11) ducked to -29 dB under voice; SFX ride on same bus
for (let i = 0; i < N; i++) {
  const d = duckAt[Math.min(nE - 1, Math.floor(i / hop))];
  const g = 0.16 * (1 - 0.72 * d);
  const fade = Math.min(1, i / (SR * 0.2)) * Math.min(1, (N - i) / (SR * 1.2));
  oL[i] = (nar[i] * 0.95 + L[i] * g) * fade; oR[i] = (nar[i] * 0.95 + R[i] * g) * fade;
  pk = Math.max(pk, Math.abs(oL[i]), Math.abs(oR[i]));
}
const norm = Math.min(1, 0.891 / (pk || 1)); // peak <= -1 dBFS
for (let i = 0; i < N; i++) { out.writeInt16LE(Math.round(Math.tanh(oL[i] * norm * 1.0) * 32767), i * 4); out.writeInt16LE(Math.round(Math.tanh(oR[i] * norm) * 32767), i * 4 + 2); }
const hdr = Buffer.alloc(44); hdr.write("RIFF", 0); hdr.writeUInt32LE(36 + out.length, 4); hdr.write("WAVEfmt ", 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22); hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write("data", 36); hdr.writeUInt32LE(out.length, 40);
fs.mkdirSync(path.join(q1, "public/audio"), { recursive: true });
fs.writeFileSync(path.join(q1, "public/audio", `${id}.wav`), Buffer.concat([hdr, out]));
console.log(JSON.stringify({ id, seconds: +(N / SR).toFixed(2), peakPre: +pk.toFixed(3) }));
