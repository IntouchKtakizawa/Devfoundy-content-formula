// Verifies that every repo path mentioned in backticks or markdown links inside *.md files exists.
// usage: node scripts/check-doc-paths.mjs        (exit code 1 if anything is missing)
import fs from "node:fs";
import path from "node:path";

const ROOTS = ["components", "docs", "templates", "examples", "scripts", "assets"];
// paths that are intentionally absent from git (generated, git-ignored, or created by the reader)
const GENERATED = [/^out\//, /public\/audio\/.*\.wav$/, /public\/img\/(?!README\.md)/, /^templates\/[\w-]+\/src\/?$/, /\.venv/, /node_modules/, /^examples\/[\w-]+\/(src|public)\/?$/];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git" || e.name === "out") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith(".md")) yield p;
  }
}

let bad = 0;
let checked = 0;
for (const file of walk(".")) {
  const text = fs.readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, ""); // skip fenced code blocks
  const candidates = new Set();
  for (const m of text.matchAll(/`([^`\n]+)`/g)) candidates.add(m[1]);
  for (const m of text.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) candidates.add(m[1]);
  for (let c of candidates) {
    c = c.trim().replace(/:\d+$/, "").replace(/^\.\//, "");
    if (/^(https?:|mailto:)/.test(c) || /[<>*{}$|…‹]|\s/.test(c)) continue;
    const isRepoLike = ROOTS.some((r) => c.startsWith(r + "/")) || c.startsWith("../") || /^(README|CLAUDE|THIRD_PARTY)\.md$/.test(c);
    if (!isRepoLike) continue;
    if (GENERATED.some((re) => re.test(c))) continue;
    const resolved = c.startsWith("../") || c.startsWith("./") ? path.resolve(path.dirname(file), c) : path.resolve(c);
    checked++;
    if (!fs.existsSync(resolved)) {
      // allow the "root-relative" reading of a path inside a nested README (e.g. `src/world.ts` is skipped by isRepoLike already)
      console.log(`MISSING  ${file}  ->  ${c}`);
      bad++;
    }
  }
}
console.log(`${checked} path references checked, ${bad} missing`);
process.exit(bad ? 1 : 0);
