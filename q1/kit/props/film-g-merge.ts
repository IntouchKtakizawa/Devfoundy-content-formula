// Film-G s019 props: sortable glowing cards, recursion tree, teal studio.
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { mulberry32 } from "../../../components/core/math";
import { backdrop, beam, col, ground, halo, label, lights, mono, pbr } from "./film-g-kit";

export const TEAL = "#7fd1b9", TEAL_D = "#0d3a33";
export const VAL = [5, 2, 7, 1, 8, 3, 6, 4];

export function tealStudio(env: THREE.Texture, g: THREE.Group, gy = -2.4) {
  g.add(backdrop(["#04171a", "#0a3438", "#18635f"], { x: 0.5, y: 0.6, hex: "#7fd1b9", a: 0.32 }));
  lights(g, { key: "#e8fffa", rim: TEAL, fill: "#4a7bff", keyI: 2.4, amb: 0.4 });
  g.add(ground(env, gy, "#061c1e", TEAL));
}

const CW = 0.4, CHH = 0.6;
/** One glowing card showing a value. */
export function card(env: THREE.Texture, v: number, s = 1) {
  const g = new THREE.Group();
  const m = pbr(env, "#a9d9cd", { m: 0.1, r: 0.3, e: TEAL, ei: 0.04, cc: 1, envI: 0.9 });
  const b = new THREE.Mesh(new RoundedBoxGeometry(CW * s, CHH * s, 0.04, 3, 0.03), m); g.add(b);
  const l = label(String(v), 0.3 * s, { color: TEAL_D, weight: 900 }); l.position.z = 0.03; g.add(l);
  return { group: g, mat: m, body: b };
}

export function treeRig(env: THREE.Texture) {
  const g = new THREE.Group(); const SP = 0.46; const gaps = [0, 0.35, 0.22, 0]; const yk = (k: number) => 2.5 - k * 1.25;
  const rankOf = (k: number, i: number) => { const gs = 8 >> k; const g0 = Math.floor(i / gs) * gs; let r = 0; for (let j = g0; j < g0 + gs; j++) if (VAL[j] < VAL[i]) r++; return r; };
  const xs = (k: number, i: number, m: number) => { const gs = 8 >> k, nG = 8 / gs; const W = 8 * SP + (nG - 1) * gaps[k]; const gi = Math.floor(i / gs); const su = i - gi * gs; const s = su + (rankOf(k, i) - su) * m; return -W / 2 + gi * (gs * SP + gaps[k]) + (s + 0.5) * SP; };
  const levels = [0, 1, 2, 3].map((k) => { const grp = new THREE.Group(); g.add(grp); const cards = VAL.map((v, i) => { const c = card(env, v); grp.add(c.group); return c; }); return { grp, cards }; });
  const edges = new THREE.Group(); g.add(edges); const em = beam(TEAL, 0.5, true); const edgeL: THREE.Mesh[][] = [[], [], [], []];
  for (let k = 1; k < 4; k++) { const gs = 8 >> k; for (let gi = 0; gi < 8 / gs; gi++) { const ci = gi * gs; const px = (xs(k - 1, Math.floor(ci / (gs * 2)) * gs * 2, 0) + xs(k - 1, Math.floor(ci / (gs * 2)) * gs * 2 + gs * 2 - 1, 0)) / 2; const cx = (xs(k, ci, 0) + xs(k, ci + gs - 1, 0)) / 2; const y1 = yk(k - 1) - 0.4, y2 = yk(k) + 0.4; const len = Math.hypot(cx - px, y2 - y1); const e = new THREE.Mesh(new THREE.BoxGeometry(len, 0.018, 0.018), em.clone()); e.position.set((px + cx) / 2, (y1 + y2) / 2, -0.02); e.rotation.z = Math.atan2(y2 - y1, cx - px); edges.add(e); edgeL[k].push(e); } }
  const update = (o: { a: number[]; m: (k: number, i: number) => number; vis?: number[]; glow?: (k: number, i: number) => number }) => {
    levels.forEach((lv, k) => {
      const a = o.a[k]; lv.grp.visible = a > 0.003 && (o.vis ? o.vis[k] > 0.003 : true);
      lv.cards.forEach((c, i) => {
        const m = o.m(k, i); const x = xs(k, i, m); const y = yk(k) + Math.sin(Math.PI * Math.min(1, Math.max(0, m))) * (0.12 + 0.02 * (i % 3));
        if (k === 0) c.group.position.set(x, y, 0); else { const px = xs(k - 1, i, 0), py = yk(k - 1); const e = a * a * (3 - 2 * a); c.group.position.set(px + (x - px) * e, py + (y - py) * e + 0, 0.01 * k); }
        c.group.scale.setScalar(0.4 + 0.6 * Math.min(1, a * 1.5) ); c.mat.emissiveIntensity = 0.04 + 0.3 * (o.glow ? o.glow(k, i) : m);
      });
      edgeL[k].forEach((e) => { (e.material as THREE.MeshBasicMaterial).opacity = 0.55 * a; e.visible = a > 0.02; });
    });
  };
  update({ a: [1, 1, 1, 1], m: () => 0 });
  return { group: g, levels, update, xs, yk, rankOf, SP };
}

/** background wall of tiny tiles: ~20 levels, each row twice as many tiles (capped) */
export function levelWall(env: THREE.Texture) {
  const rows = 20; const per = (k: number) => Math.min(60, 2 ** (k + 1)); let n = 0; for (let k = 0; k < rows; k++) n += per(k);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n); const M = new THREE.Matrix4(), C = new THREE.Color(); let idx = 0; const rnd = mulberry32(19);
  for (let k = 0; k < rows; k++) { const c = per(k); const w = 7.2 / c; for (let j = 0; j < c; j++) { M.compose(new THREE.Vector3(-3.6 + (j + 0.5) * (7.2 / c), 9 - k * 0.7, 0), new THREE.Quaternion(), new THREE.Vector3(Math.max(0.03, w * 0.8), 0.3, 1)); mesh.setMatrixAt(idx, M); C.set(TEAL).multiplyScalar(0.25 + 0.5 * rnd() + (k / rows) * 0.3); mesh.setColorAt(idx, C); idx++; } }
  void env; mesh.frustumCulled = false; return mesh;
}
export { halo, col, mono };
