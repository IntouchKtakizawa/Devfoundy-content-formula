// QA one rendered MP4: ffprobe spec check, audio peak/RMS/silence, black-frame scan, contact sheet. -> q1/out/qa/<name>.json/.png
// usage: node production/scripts/qa-video.mjs out/videos/2026-12-03_Why-Hexadecimal.mp4 [more.mp4 ...]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const REMOTION = path.join(root, "node_modules/.bin/remotion");
const PY = path.join(root, ".venv/bin/python");
let failed = 0;
for (const file of process.argv.slice(2)) {
  const name = path.basename(file, ".mp4");
  const LONG = /\/long-form\//.test(file) || /(^|[_/])l\d\d/.test(name) || process.env.QA_LONG === "1";
  const dir = path.join(root, "q1/out/qa", name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const probe = JSON.parse(execFileSync(REMOTION, ["ffprobe", "-v", "error", "-show_entries", "stream=codec_name,codec_type,width,height,r_frame_rate,pix_fmt,color_space,color_transfer,color_primaries,sample_rate,channels", "-show_entries", "format=duration,size", "-of", "json", file], { encoding: "utf8", cwd: root, maxBuffer: 1e7 }));
  const v = probe.streams.find((s) => s.codec_type === "video"), a = probe.streams.find((s) => s.codec_type === "audio");
  const dur = Number(probe.format.duration), mb = Number(probe.format.size) / 1e6;
  const checks = {
    resolution: LONG ? v?.width === 1920 && v?.height === 1080 : v?.width === 1080 && v?.height === 1920,
    fps60: v?.r_frame_rate === "60/1",
    h264: v?.codec_name === "h264",
    yuv420p: v?.pix_fmt === "yuv420p",
    bt709: v?.color_space === "bt709" && v?.color_primaries === "bt709" && v?.color_transfer === "bt709",
    aac: a?.codec_name === "aac" && a?.channels === 2,
    duration_in_range: LONG ? dur >= 300 && dur <= 600 : dur >= 25 && dur <= 60,
    size_ok: LONG ? mb < 900 : mb < 120,
  };
  execFileSync(REMOTION, ["ffmpeg", "-y", "-i", file, "-vn", "-f", "wav", path.join(dir, "a.wav")], { stdio: "ignore", cwd: root });
  const per = LONG ? 1 : 0.5; const steps = Math.floor(dur / per);
  for (let i = 0; i < steps; i++) execFileSync(REMOTION, ["ffmpeg", "-y", "-ss", String(i * per + 0.1), "-i", file, "-frames:v", "1", "-q:v", "4", path.join(dir, `f${String(i).padStart(3, "0")}.jpg`)], { stdio: "ignore", cwd: root });
  const m = JSON.parse(execFileSync(PY, [path.join(root, "production/scripts/qa_media.py"), path.join(dir, "a.wav"), dir], { encoding: "utf8" }));
  checks.audio_not_clipping = m.peak_db < -0.9;
  checks.audio_present = m.rms_db > -40 && m.silent_pct < 20;
  checks.no_black_frames = m.black_frame_idx.length === 0;
  const frames = fs.readdirSync(dir).filter((f) => f.endsWith(".jpg")).sort();
  const pick = Array.from({ length: 12 }, (_, i) => path.join(dir, frames[Math.min(frames.length - 1, Math.round((i * (frames.length - 1)) / 11))]));
  execFileSync(PY, [path.join(root, "production/scripts/sheet.py"), path.join(root, "q1/out/qa", `${name}.png`), "0.25", "6", ...pick]);
  const ok = Object.values(checks).every(Boolean);
  if (!ok) failed++;
  fs.writeFileSync(path.join(root, "q1/out/qa", `${name}.json`), JSON.stringify({ file: path.basename(file), ok, duration: dur, size_mb: +mb.toFixed(2), checks, media: m }, null, 2));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}  ${dur.toFixed(1)}s ${mb.toFixed(1)}MB peak ${m.peak_db}dB rms ${m.rms_db}dB`, ok ? "" : JSON.stringify(Object.entries(checks).filter(([, v]) => !v).map(([k]) => k)));
}
process.exit(failed ? 1 : 0);
