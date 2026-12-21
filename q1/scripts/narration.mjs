// Narration pipeline for one film: decode ElevenLabs mp3(s) -> concatenated 48 kHz mono wav (with lead-in), align words, write timing.
//   node q1/scripts/narration.mjs <id>
// Inputs : q1/scripts/<id>.json  { id, title, sentences[], sections?[] (sentence indices where a new TTS chunk starts) }
//          q1/audio/<id>.mp3 (single chunk) or q1/audio/<id>.1.mp3, <id>.2.mp3 ... (one per section)
// Outputs: q1/work/<id>.nar.wav (pcm16 48k mono), q1/audio/<id>.timing.json
// Alignment = measured speech/silence structure of the real audio (10 ms RMS envelope) + syllable-weighted word timing inside
// each sentence; sentence ends are snapped to detected pauses by DP. No model download. Accuracy: sentence boundaries ~tens of ms,
// word boundaries inside a sentence ~+-100 ms.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const q1 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(q1, "..");
const id = process.argv[2];
if (!id) { console.error("usage: narration.mjs <id>"); process.exit(1); }
const SR = 48000, LEAD = 0.55, TAIL = 2.0, SECTION_GAP = 0.5;
const script = JSON.parse(fs.readFileSync(path.join(q1, "scripts", `${id}.json`), "utf8"));
const bounds = [0, ...(script.sections ?? []).filter((x) => x > 0), script.sentences.length];
const nSec = bounds.length - 1;
const files = nSec === 1 ? [path.join(q1, "audio", `${id}.mp3`)] : Array.from({ length: nSec }, (_, i) => path.join(q1, "audio", `${id}.${i + 1}.mp3`));
for (const f of files) if (!fs.existsSync(f)) { console.error("missing " + f); process.exit(2); }

const FFMPEG = path.join(repo, "node_modules/@remotion/compositor-darwin-arm64");
function decode(file) {
  const tmp = path.join(q1, "work", `_dec_${path.basename(file)}.wav`);
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  execFileSync(path.join(FFMPEG, "ffmpeg"), ["-v", "error", "-y", "-i", file, "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", tmp], { cwd: FFMPEG });
  const b = fs.readFileSync(tmp); fs.unlinkSync(tmp);
  let off = 12; while (off < b.length - 8 && b.toString("ascii", off, off + 4) !== "data") off += 8 + b.readUInt32LE(off + 4);
  const n = Math.floor(Math.min(b.readUInt32LE(off + 4), b.length - off - 8) / 2), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = b.readInt16LE(off + 8 + i * 2) / 32768;
  return out;
}
const syl = (w) => { const x = w.toLowerCase().replace(/[^a-z]/g, ""); if (!x) return 1; const m = x.replace(/e$/, "").match(/[aeiouy]+/g); return Math.max(1, m ? m.length : 1); };

function envelope(pcm) {
  const hop = SR / 100, n = Math.floor(pcm.length / hop), env = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = pcm[i * hop + k]; s += v * v; } env[i] = Math.sqrt(s / hop); }
  return env;
}

/** align one section: returns words [{w,s,e,sent}] and sentence ends, times relative to the section start. */
function alignSection(pcm, sentences, sentOffset) {
  const env = envelope(pcm);
  const sorted = [...env].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.9)] || 0.01;
  const thr = loud * 0.07;
  const speech = Array.from(env, (v) => v > thr);
  let a = speech.indexOf(true); let b = speech.lastIndexOf(true);
  if (a < 0) throw new Error("no speech detected");
  const sStart = a / 100, sEnd = (b + 1) / 100;
  // pauses inside speech
  const gaps = [];
  for (let i = a; i <= b;) {
    if (!speech[i]) { let j = i; while (j <= b && !speech[j]) j++; if ((j - i) >= 12) gaps.push({ c: (i + j) / 200, len: (j - i) / 100, s: i / 100, e: j / 100 }); i = j; } else i++;
  }
  // token weights
  const sent = sentences.map((text, si) => ({ toks: text.split(/\s+/).filter(Boolean), si }));
  const wOf = (t) => 0.4 + syl(t) + (/[,;:—–]$/.test(t) ? 0.0 : 0);
  const pauseW = (t) => (/[.!?]$/.test(t) ? 1.6 : /[,;:—–]$/.test(t) ? 0.8 : 0);
  let total = 0; for (const s of sent) for (const t of s.toks) total += wOf(t) + pauseW(t);
  const per = (sEnd - sStart) / total;
  // predicted sentence end times (end of pause after sentence is mid of the pause)
  const pred = []; let acc = 0;
  for (let i = 0; i < sent.length - 1; i++) { for (const t of sent[i].toks) acc += wOf(t) + pauseW(t); pred.push(sStart + acc * per - 0.5 * pauseW(sent[i].toks.at(-1)) * per); }
  // DP: monotonic match of predicted ends to gap centres
  const n = pred.length, m = gaps.length, SKIP = 0.9;
  const INF = 1e9; const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(INF)); const bt = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  for (let j = 0; j <= m; j++) dp[0][j] = 0;
  for (let i = 1; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (dp[i - 1][j] + SKIP < dp[i][j]) { dp[i][j] = dp[i - 1][j] + SKIP; bt[i][j] = "skip"; }
    if (j > 0) {
      if (dp[i][j - 1] < dp[i][j]) { dp[i][j] = dp[i][j - 1]; bt[i][j] = "gapskip"; }
      const d = Math.abs(pred[i - 1] - gaps[j - 1].c); const cost = Math.min(d, 1.5) - Math.min(gaps[j - 1].len, 0.5) * 0.6;
      if (d < 1.5 && dp[i - 1][j - 1] + cost < dp[i][j]) { dp[i][j] = dp[i - 1][j - 1] + cost; bt[i][j] = "match"; }
    }
  }
  const ends = pred.slice(); const usedGap = new Set();
  { let i = n, j = m; while (i > 0) { const k = bt[i][j]; if (k === "match") { ends[i - 1] = gaps[j - 1].c; usedGap.add(j - 1); i--; j--; } else if (k === "gapskip") j--; else if (k === "skip") i--; else break; } }
  for (let i = 1; i < ends.length; i++) if (ends[i] <= ends[i - 1] + 0.2) ends[i] = ends[i - 1] + 0.2;
  const words = [], sentTimes = [];
  for (let si = 0; si < sent.length; si++) {
    const toks = sent[si].toks;
    const s0 = si === 0 ? sStart : ends[si - 1] + (gapHalf(si - 1));
    const s1 = si === sent.length - 1 ? sEnd : ends[si] - gapHalf(si);
    function gapHalf(k) { const g = gaps.find((x) => Math.abs(x.c - ends[k]) < 1e-6); return g ? g.len / 2 : 0.1; }
    let tw = 0; for (const t of toks.slice(0, -1)) tw += wOf(t) + pauseW(t); tw += wOf(toks.at(-1));
    // internal commas snap to unused gaps
    const unused = gaps.filter((g, k) => !usedGap.has(k) && g.s >= s0 - 0.02 && g.e <= s1 + 0.02);
    let t = s0; const dur = s1 - s0; const k = dur / tw;
    const starts = [];
    for (let wi = 0; wi < toks.length; wi++) {
      let st = t, wd = wOf(toks[wi]) * k; let en = st + wd;
      starts.push([st, en]);
      t = en + pauseW(toks[wi]) * (wi === toks.length - 1 ? 0 : 1) * k;
      if (wi < toks.length - 1 && pauseW(toks[wi]) > 0) {
        const g = unused.find((x) => Math.abs(x.s - en) < 0.35);
        if (g) t = g.e;
      }
    }
    // renormalise inside [s0,s1]
    const last = starts.at(-1)[1]; const scale = dur / (last - s0 || 1);
    starts.forEach(([st, en], wi) => words.push({ w: toks[wi], s: s0 + (st - s0) * scale, e: s0 + (en - s0) * scale, sent: sentOffset + si }));
    sentTimes.push([s0, s1]);
  }
  return { words, sentTimes, sStart, sEnd, gaps: gaps.length };
}

const pcms = files.map(decode);
// assemble: LEAD silence, section pcm (trimmed to speech region + 0.12 pad), SECTION_GAP between
let cursor = LEAD; const chunks = [new Float32Array(Math.round(LEAD * SR))];
const allWords = [], allSents = [];
for (let si = 0; si < nSec; si++) {
  const sentences = script.sentences.slice(bounds[si], bounds[si + 1]);
  const r = alignSection(pcms[si], sentences, bounds[si]);
  const t0 = Math.max(0, r.sStart - 0.12), t1 = Math.min(pcms[si].length / SR, r.sEnd + 0.18);
  const seg = pcms[si].subarray(Math.round(t0 * SR), Math.round(t1 * SR));
  const shift = cursor - t0; // section time -> absolute
  r.words.forEach((w) => allWords.push({ ...w, s: +(w.s + shift).toFixed(3), e: +(w.e + shift).toFixed(3) }));
  r.sentTimes.forEach(([s, e], k) => allSents.push({ text: sentences[k], s: +(s + shift).toFixed(3), e: +(e + shift).toFixed(3) }));
  chunks.push(seg); cursor += seg.length / SR;
  if (si < nSec - 1) { chunks.push(new Float32Array(Math.round(SECTION_GAP * SR))); cursor += SECTION_GAP; }
}
chunks.push(new Float32Array(Math.round(TAIL * SR)));
const total = chunks.reduce((a, c) => a + c.length, 0);
const out = new Float32Array(total); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v));
let ss = 0, sn = 0; for (const v of out) if (Math.abs(v) > 0.01) { ss += v * v; sn++; }
const rmsSpeech = Math.sqrt(ss / (sn || 1));
const g = Math.min(0.9 / (pk || 1), 0.115 / (rmsSpeech || 1)); // speech RMS ~ -19 dBFS, peak <= -0.9 dBFS
const pcm = Buffer.alloc(total * 2); for (let i = 0; i < total; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * g)) * 32767), i * 2);
const hdr = Buffer.alloc(44); hdr.write("RIFF", 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write("WAVEfmt ", 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22); hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write("data", 36); hdr.writeUInt32LE(pcm.length, 40);
fs.mkdirSync(path.join(q1, "work"), { recursive: true });
fs.writeFileSync(path.join(q1, "work", `${id}.nar.wav`), Buffer.concat([hdr, pcm]));
// sentence records with word index ranges
let wi = 0; const sentences = allSents.map((s, i) => { const n = script.sentences[i].split(/\s+/).filter(Boolean).length; const rec = { ...s, first: wi, last: wi + n - 1 }; wi += n; return rec; });
const speechEnd = allWords.at(-1).e;
const timing = { id, source: "aligned", lead: LEAD, speechEnd, total: +(speechEnd + TAIL).toFixed(3), words: allWords, sentences };
fs.writeFileSync(path.join(q1, "audio", `${id}.timing.json`), JSON.stringify(timing));
console.log(JSON.stringify({ id, sections: nSec, speechEnd: +speechEnd.toFixed(2), total: timing.total, words: allWords.length, sentences: sentences.length }));
