// Builds the publishing documents from calendar.json + scripts/dNN.md + sources/*.md + carousel outputs:
//   production/content/captions/<date>_<slug>.md   (YouTube Shorts title, caption, hashtags per film)
//   production/content/CALENDAR.md                  (December 2026 calendar: video + carousel per day)
//   production/content/sources.md                   (all educational-claim sources, per film/carousel)
// usage: node production/scripts/build-content.mjs
import fs from "node:fs";
import path from "node:path";
import { root } from "./_env.mjs";
const C = path.join(root, "production/content");
const cal = JSON.parse(fs.readFileSync(path.join(C, "calendar.json"), "utf8"));
const field = (txt, key) => {
  const m = txt.match(new RegExp(`^${key}:?\\s*(.*(?:\\n(?![A-Z][A-Z' ()\\/-]{2,}:|FACTS|DON'T|#)[^\\n]*)*)`, "m"));
  return m ? m[1].trim() : "";
};
fs.mkdirSync(path.join(C, "captions"), { recursive: true });
const pad = (n) => String(n).padStart(2, "0");
const dow = (d) => new Date(Date.UTC(2026, 11, d)).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
const outDir = path.join(root, "contents-for-upload/december-2026");
const rows = [];
let srcAll = "# Sources for educational claims — December 2026\n\nEvery fact shown on screen traces to the numbered sources below (per film / carousel). \"Checked\" items are arithmetic verified in-house. Each script in `production/content/scripts/` lists the FACTS and DON'T SAY notes.\n\n";
for (const v of cal.videos) {
  const id = `d${pad(v.day)}`, date = `2026-12-${pad(v.day)}`, file = `${date}_${v.slug}.mp4`;
  const sp = path.join(C, "scripts", `${id}.md`);
  const sc = fs.existsSync(sp) ? fs.readFileSync(sp, "utf8") : "";
  const title = field(sc, "YT SHORTS TITLE"), caption = field(sc, "CAPTION"), tags = field(sc, "HASHTAGS");
  const done = fs.existsSync(path.join(outDir, file));
  const md = `# ${date} — ${v.topic}\n\n- **Upload file:** \`contents-for-upload/december-2026/${file}\`${done ? "" : " (not yet delivered)"}\n- **Platforms:** YouTube Shorts, Instagram Reels\n- **Category:** ${v.category} · ${v.style}\n\n## YouTube Shorts title\n${title}\n\n## Caption (YouTube description / Instagram Reel)\n${caption}\n\n## Hashtags\n${tags}\n`;
  fs.writeFileSync(path.join(C, "captions", `${date}_${v.slug}.md`), md);
  const car = cal.carousels.find((c) => c.n * 2 === v.day);
  rows.push(`| ${date} (${dow(v.day)}) | ${done ? "✅" : "⏳"} [${v.topic}](../../contents-for-upload/december-2026/${file}) | ${v.category} | ${v.style} | ${v.duration} s | ${car ? `Carousel ${pad(car.n)}: ${car.topic}` : "—"} |`);
  const sf = path.join(C, "sources", `${id}.md`);
  if (fs.existsSync(sf)) srcAll += `## ${date} — ${v.topic}\n\n${fs.readFileSync(sf, "utf8").replace(/^# .*\n/, "").trim()}\n\n`;
}
for (const c of cal.carousels) {
  const sf = path.join(C, "sources", `carousel-${pad(c.n)}.md`);
  if (fs.existsSync(sf)) srcAll += `## Carousel ${pad(c.n)} — ${c.topic}\n\n${fs.readFileSync(sf, "utf8").replace(/^# .*\n/, "").trim()}\n\n`;
}
fs.writeFileSync(path.join(C, "sources.md"), srcAll);
fs.writeFileSync(path.join(C, "CALENDAR.md"), `# December 2026 content calendar\n\nOne short-form video per day (YouTube Shorts + Instagram Reels, 9:16, 1080×1920, 30 fps MP4) and an Instagram carousel (1080×1350) on every second day. Suggested posting order; adjust freely — nothing is published automatically. LinkedIn is intentionally excluded.\n\n✅ = finished, QA-checked MP4 in the upload folder · ⏳ = not yet delivered\n\n| Date | Video | Category | Style | Length | Carousel (suggested same day) |\n|---|---|---|---|---|---|\n${rows.join("\n")}\n\nCaptions, titles and hashtags: [captions/](captions/). Carousel images, captions and index: [carousels/INDEX.md](carousels/INDEX.md). Sources: [sources.md](sources.md).\n\nMix: ${cal.videos.filter((v) => /Brand|Academy/.test(v.category)).length} of ${cal.videos.length} videos are promotional (about ${Math.round((100 * cal.videos.filter((v) => /Brand|Academy/.test(v.category)).length) / cal.videos.length)} %); the rest teach or entertain.\n`);
console.log("content docs written:", cal.videos.length, "captions");
