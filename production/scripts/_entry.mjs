// Per-run entry file that registers ONLY the requested films, so an unfinished film (or a syntax error in someone else's
// file) can never break another run's bundle. Written to production/.entries/<unique>/index.ts (git-ignored).
import fs from "node:fs";
import path from "node:path";
import { root } from "./_env.mjs";
export function writeEntry(ids) {
  const vdir = path.join(root, "production/src/videos");
  const files = fs.readdirSync(vdir).filter((f) => /^d\d\d-.*\.tsx$/.test(f) && fs.existsSync(path.join(vdir, f.replace(/\.tsx$/, ".meta.json"))));
  const picked = files.map((f) => f.replace(/\.tsx$/, "")).filter((f) => ids.includes("all") || ids.includes(f.slice(0, 3))).sort();
  if (!picked.length) throw new Error(`no films match ${ids.join(",")}`);
  const dir = path.join(root, "production/.entries", `${process.pid}-${Date.now()}`);
  fs.mkdirSync(dir, { recursive: true });
  const rel = "../../src";
  const L = ['import { registerRoot } from "remotion";', `import { makeRoot } from "${rel}/Root";`];
  picked.forEach((f, i) => L.push(`import m${i} from "${rel}/videos/${f}.meta.json";`, `import { Video as V${i} } from "${rel}/videos/${f}";`));
  L.push(`registerRoot(makeRoot([${picked.map((_, i) => `{ meta: m${i} as any, Video: V${i} }`).join(", ")}]));`);
  fs.writeFileSync(path.join(dir, "index.ts"), L.join("\n"));
  return { entry: path.join(dir, "index.ts"), dir, picked };
}
