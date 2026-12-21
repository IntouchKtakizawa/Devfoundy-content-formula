// Download a generated narration and record it in the credit ledger.
//   node q1/scripts/ingest.mjs <name> <url> <credits> [voice] [model]      name = s001 | l01.1 (section chunk)
// Writes q1/audio/<name>.mp3 and q1/audio/ledger/<name>.json (one file per chunk: safe for parallel agents) (name, chars, credits, sha256 of script text, ts).
// Skips (no overwrite) if the mp3 already exists, so re-runs never double-spend.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const q1 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [name, url, credits, voice = "FP5ozBegoElgI6fLjXDM", model = "eleven_multilingual_v2"] = process.argv.slice(2);
const [id, sec] = name.split(".");
const script = JSON.parse(fs.readFileSync(path.join(q1, "scripts", `${id}.json`), "utf8"));
let text;
if (sec) { const b = [0, ...(script.sections ?? []), script.sentences.length]; text = script.sentences.slice(b[+sec - 1], b[+sec]).join(" "); } else text = script.sentences.join(" ");
const file = path.join(q1, "audio", `${name}.mp3`);
if (fs.existsSync(file)) { console.log("exists, skipped " + name); process.exit(0); }
const r = await fetch(url); if (!r.ok) { console.error("download failed " + r.status); process.exit(2); }
fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
fs.mkdirSync(path.join(q1, "audio/ledger"), { recursive: true });
fs.writeFileSync(path.join(q1, "audio/ledger", `${name}.json`), JSON.stringify({ name, chars: text.length, credits: Number(credits), voice, model, sha: crypto.createHash("sha256").update(text).digest("hex").slice(0, 16), ts: new Date().toISOString() }));
console.log(`saved ${name}.mp3 ${(fs.statSync(file).size / 1e3).toFixed(0)} kB, ${text.length} chars, ${credits} credits`);
