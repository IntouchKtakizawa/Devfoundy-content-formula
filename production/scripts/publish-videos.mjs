// Copies QA-PASSED renders into contents-for-upload/december-2026/ (MP4 only) and verifies the folder contains nothing else.
// usage: node production/scripts/publish-videos.mjs [file.mp4 ...]   (default: every out/videos/*.mp4 whose out/qa/<name>.json says ok:true)
import fs from "node:fs";
import path from "node:path";
import { root } from "./_env.mjs";
const dest = path.join(root, "contents-for-upload/december-2026");
fs.mkdirSync(dest, { recursive: true });
const src = path.join(root, "out/videos");
const names = (process.argv.length > 2 ? process.argv.slice(2).map((f) => path.basename(f)) : fs.readdirSync(src).filter((f) => f.endsWith(".mp4")));
let copied = 0;
for (const n of names) {
  if (!/^2026-12-(0[1-9]|[12]\d|3[01])_[A-Za-z0-9-]+\.mp4$/.test(n)) { console.log("skip (bad name)", n); continue; }
  const qa = path.join(root, "out/qa", n.replace(/\.mp4$/, ".json"));
  if (!fs.existsSync(qa) || !JSON.parse(fs.readFileSync(qa, "utf8")).ok) { console.log("skip (no passing QA)", n); continue; }
  fs.copyFileSync(path.join(src, n), path.join(dest, n));
  copied++;
}
const extra = fs.readdirSync(dest).filter((f) => !f.endsWith(".mp4"));
const total = fs.readdirSync(dest).filter((f) => f.endsWith(".mp4"));
console.log(`copied ${copied}; folder now has ${total.length} MP4s; non-MP4 files: ${extra.length ? extra.join(", ") : "none"}`);
if (extra.length) process.exit(1);
