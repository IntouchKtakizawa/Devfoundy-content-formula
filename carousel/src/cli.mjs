#!/usr/bin/env node
// DevFoundy carousel generator.
//   node src/cli.mjs build  campaigns/academy-intro/carousel.json [--only 3] [--scale 2] [--no-guard]
//   node src/cli.mjs new    <id> [--type educational]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { slideHtml, slideName } from "./build-html.mjs";
import { guard } from "./guard.mjs";
import { validate } from "./validate.mjs";
import { writeCaption, writePreview } from "./outputs.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = 1080, H = 1350;

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) { const k = a.slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true; o[k] = v; } else o._.push(a);
  }
  return o;
}

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].filter(Boolean);

async function launch() {
  const exe = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  try { return await chromium.launch(exe ? { executablePath: exe } : {}); }
  catch (e) {
    console.error("Could not start a browser. Set CHROME_PATH to a Chrome/Chromium binary, or run: npx playwright install chromium");
    throw e;
  }
}

async function build(cfgPath, o) {
  const abs = path.resolve(cfgPath);
  const config = JSON.parse(fs.readFileSync(abs, "utf8"));
  const problems = validate(config);
  if (problems.length) { console.error("Config problems:\n - " + problems.join("\n - ")); process.exit(2); }

  const out = path.join(root, "output", config.id);
  const only = o.only ? String(o.only).split(",").map(Number) : null;
  if (!only) fs.rmSync(out, { recursive: true, force: true }); // partial rebuilds keep the other slides
  for (const d of ["html", "@2x"]) fs.mkdirSync(path.join(out, d), { recursive: true });
  const scales = o.scale ? [1, Number(o.scale)] : [1];

  const browser = await launch();
  const report = [];
  let failed = 0;
  for (const scale of scales) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
    for (let i = 0; i < config.slides.length; i++) {
      if (only && !only.includes(i + 1)) continue;
      const name = slideName(config, i);
      const htmlPath = path.join(out, "html", `${name}.html`);
      fs.writeFileSync(htmlPath, slideHtml(config, i));
      const page = await ctx.newPage();
      await page.goto(pathToFileURL(htmlPath).href);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(120);
      if (scale === 1 && !o["no-guard"]) {
        const issues = await page.evaluate(guard, { W, H, MX: 80, MY: 56, MIN_BODY: 30, MIN_MONO: 22 });
        report.push({ slide: i + 1, name, issues });
        if (issues.length) { failed += issues.length; console.error(`✗ ${name}\n   ` + issues.map((x) => `[${x.kind}] ${x.msg}`).join("\n   ")); }
        else console.log(`✓ ${name} (layout guard clean)`);
      }
      const file = path.join(out, scale === 1 ? "" : "@2x", `${name}.png`);
      await page.screenshot({ path: file, clip: { x: 0, y: 0, width: W, height: H } });
      await page.close();
    }
    await ctx.close();
  }
  if (scales.length === 1 && fs.existsSync(path.join(out, "@2x")) && fs.readdirSync(path.join(out, "@2x")).length === 0) fs.rmSync(path.join(out, "@2x"), { recursive: true, force: true });
  if (!only) fs.writeFileSync(path.join(out, "qa-report.json"), JSON.stringify(report, null, 2));
  if (!only) {
    writeCaption(config, out);
    await writePreview(config, out, browser, slideName);
  }
  await browser.close();
  console.log(`\nOutput: ${path.relative(process.cwd(), out)}`);
  if (failed) { console.error(`${failed} layout issue(s) found.`); process.exit(1); }
}

async function scaffold(id, o) {
  const tpl = path.join(root, "campaigns", "_templates", `${o.type || "educational"}.json`);
  if (!fs.existsSync(tpl)) { console.error(`No template for type "${o.type}". See campaigns/_templates.`); process.exit(2); }
  const dir = path.join(root, "campaigns", id);
  fs.mkdirSync(dir, { recursive: true });
  const cfg = JSON.parse(fs.readFileSync(tpl, "utf8"));
  cfg.id = id;
  fs.writeFileSync(path.join(dir, "carousel.json"), JSON.stringify(cfg, null, 2) + "\n");
  console.log(`Created campaigns/${id}/carousel.json`);
}

const [cmd, ...rest] = process.argv.slice(2);
const o = args(rest);
if (cmd === "build") await build(o._[0], o);
else if (cmd === "new") await scaffold(o._[0], o);
else console.log("Usage:\n  node src/cli.mjs build <config.json> [--only 1,3] [--scale 2] [--no-guard]\n  node src/cli.mjs new <id> [--type educational|showcase|announcement|insight|promo]");
