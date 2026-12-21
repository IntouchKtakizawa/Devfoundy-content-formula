// Progress dashboard: node q1/scripts/status.mjs [prefix-month e.g. 2027-01]  -> writes q1/STATUS.md and prints it
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const q1 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const month = process.argv[2] ?? "2027-01";
const cal = JSON.parse(fs.readFileSync(path.join(q1, "calendar.json"), "utf8")).filter((c) => c.date.startsWith(month));
const has = (f) => fs.existsSync(path.join(q1, f));
const up = path.resolve(q1, "..", "contents-for-upload");
const rows = cal.map((c) => {
  const script = has(`scripts/${c.id}.json`), audio = has(`audio/${c.id}.timing.json`), film = has(`videos/${c.id}.tsx`) || has(`videos/${c.id}.ts`);
  const mp4 = fs.existsSync(path.join(q1, "out")) && fs.readdirSync(path.join(q1, "out")).some((f) => f.startsWith(c.date) && f.endsWith(".mp4"));
  const qa = has(`out/qa`) && fs.readdirSync(path.join(q1, "out/qa")).some((f) => f.startsWith(c.date) && f.endsWith(".json") && JSON.parse(fs.readFileSync(path.join(q1, "out/qa", f), "utf8")).ok);
  return { id: c.id, date: c.date, fmt: c.format, title: c.title, script, audio, film, mp4, qa };
});
const n = (k, f) => rows.filter((r) => r.fmt === f && r[k]).length, tot = (f) => rows.filter((r) => r.fmt === f).length;
let credits = 0; const ld = path.join(q1, "audio/ledger"); if (fs.existsSync(ld)) for (const f of fs.readdirSync(ld)) credits += JSON.parse(fs.readFileSync(path.join(ld, f), "utf8")).credits;
const mark = (b) => (b ? "x" : " ");
let md = `# Status ${month} (generated ${new Date().toISOString()})\n\nShorts: scripts ${n("script", "short")}/${tot("short")}, narration ${n("audio", "short")}/${tot("short")}, films ${n("film", "short")}/${tot("short")}, rendered ${n("mp4", "short")}/${tot("short")}, QA pass ${n("qa", "short")}/${tot("short")}\nLong: scripts ${n("script", "long")}/${tot("long")}, narration ${n("audio", "long")}/${tot("long")}, films ${n("film", "long")}/${tot("long")}, rendered ${n("mp4", "long")}/${tot("long")}, QA pass ${n("qa", "long")}/${tot("long")}\nElevenLabs credits spent (ledger, excl. 55-credit voice test): ${credits}\n\n| id | date | script | audio | film | mp4 | qa | title |\n|---|---|---|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.id} | ${r.date} | [${mark(r.script)}] | [${mark(r.audio)}] | [${mark(r.film)}] | [${mark(r.mp4)}] | [${mark(r.qa)}] | ${r.title} |\n`;
fs.writeFileSync(path.join(q1, "STATUS.md"), md); console.log(md.split("\n").slice(0, 6).join("\n"));
