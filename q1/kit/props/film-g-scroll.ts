// Film-G s015 props: scroll of token chips, glass window, library hall.
import * as THREE from "three";
import { mulberry32 } from "../../../components/core/math";
import { backdrop, beam, col, ground, halo, lights, pbr } from "./film-g-kit";

export const WIN_W = 3.3, WIN_H = 2.7;
export const ROWS = [-0.9, -0.45, 0, 0.45, 0.9];

export function hall(env: THREE.Texture) {
  const g = new THREE.Group();
  g.add(backdrop(["#07041a", "#120a2c", "#2a1650"], { x: 0.5, y: 0.7, hex: "#8a5cff", a: 0.3 }));
  lights(g, { rim: "#ae9de9", fill: "#4b7bff", keyI: 1.6, amb: 0.3 });
  g.add(ground(env, -2.2, "#0a0716", "#ae9de9"));
  const rnd = mulberry32(77);
  const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 14, 0.9), pbr(env, "#1b1236", { m: 0.5, r: 0.35 }), 14); const M = new THREE.Matrix4();
  const strip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 11, 0.06), beam("#ae9de9", 0.7), 14);
  for (let i = 0; i < 14; i++) { const x = -26 + i * 4 + (rnd() - 0.5) * 0.6, z = -9 - (i % 2) * 5; M.makeTranslation(x, 4, z); pil.setMatrixAt(i, M); M.makeTranslation(x + 0.5, 4, z + 0.5); strip.setMatrixAt(i, M); }
  g.add(pil, strip);
  // shelf lines far back
  const sh = new THREE.InstancedMesh(new THREE.BoxGeometry(60, 0.05, 0.05), beam("#6a4cc0", 0.4), 5);
  for (let i = 0; i < 5; i++) { M.makeTranslation(0, -1 + i * 2.2, -16); sh.setMatrixAt(i, M); }
  g.add(sh);
  return g;
}

export type ScrollState = { lineK: number; wx: number; mode: "plain" | "groups" | "fall"; dim?: number; keyBright?: number; keyOut?: number };

/** Rows of token chips. Chip 'key' is a highlighted one used as the instruction. */
export function scroll(env: THREE.Texture, keyX = -0.9) {
  const rnd = mulberry32(31); const cx: number[] = [], cy: number[] = [], cw: number[] = []; let key = -1;
  ROWS.forEach((y, r) => { let x = -19 - r * 0.7; while (x < 19) { const w = 0.22 + rnd() * 0.55; cx.push(x + w / 2); cy.push(y); cw.push(w); if (r === 4 && key < 0 && x + w / 2 > keyX) key = cx.length - 1; x += w + 0.09; } });
  const N = cx.length; const g = new THREE.Group();
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pbr(env, "#ffffff", { m: 0.25, r: 0.3, envI: 1.1, cc: 0.6 }), N);
  const gl = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.55 }), N);
  body.frustumCulled = false; gl.frustumCulled = false; g.add(body, gl);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Cc = new THREE.Color();
  const cA = col("#ae9de9"), cQ = col("#7eb0ff"), cR = col("#7fe8c0"), cBase = col("#d9ceff"), cDim = col("#251c40"), cGold = col("#ffd37a");
  const set = (s: ScrollState) => {
    const hh = 0.03 + 0.25 * s.lineK; const half = WIN_W / 2; const dim = s.dim ?? 0;
    for (let i = 0; i < N; i++) {
      const rel = cx[i] - s.wx; const inside = Math.abs(rel) < half - 0.03; const left = rel < -half;
      let sink = 0; let c = cDim; let gi = 0;
      if (inside) {
        c = s.mode === "groups" ? (rel < -0.55 ? cA : rel < 0.5 ? cQ : cR) : cBase; gi = 1;
      } else if (s.mode === "fall" && left) { const d = (-half - rel); sink = Math.min(1, d / 3.0) * 1.5; }
      const isKey = i === key; let sc = 1;
      Cc.copy(c); if (dim > 0 && inside && !isKey) Cc.lerp(cDim, dim * 0.75), gi *= 1 - dim * 0.8;
      if (isKey && (s.keyBright ?? 0) > 0) { const out = s.keyOut ?? 0; Cc.copy(cGold).lerp(cDim, out); gi = (1 - out) * 2.2 * (s.keyBright ?? 0); sc = 1.25; }
      const y = cy[i] - sink - (isKey ? (s.keyOut ?? 0) * 0.6 : 0);
      P.set(cx[i], y, 0); S.set(cw[i] * sc, hh * sc, 0.12); M.compose(P, Q, S); body.setMatrixAt(i, M); body.setColorAt(i, Cc);
      P.set(cx[i], y, 0.075); S.set(cw[i] * 1.15 * sc, hh * 1.5 * sc, 1); M.compose(P, Q, S); gl.setMatrixAt(i, M); Cc.copy(c).multiplyScalar(gi * 0.9); gl.setColorAt(i, Cc);
    }
    body.instanceMatrix.needsUpdate = gl.instanceMatrix.needsUpdate = true; body.instanceColor!.needsUpdate = true; gl.instanceColor!.needsUpdate = true;
  };
  set({ lineK: 1, wx: 0, mode: "plain" });
  return { group: g, set, key, keyPos: () => new THREE.Vector3(cx[key], cy[key], 0), keyW: cw[key] };
}

/** Glass window with glowing frame. */
export function glassWindow(env: THREE.Texture, accent = "#ae9de9") {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(WIN_W, WIN_H, 0.06), new THREE.MeshPhysicalMaterial({ color: col("#cdbfff"), metalness: 0, roughness: 0.05, transparent: true, opacity: 0.14, envMap: env, envMapIntensity: 2.2, clearcoat: 1, depthWrite: false }));
  glass.position.z = 0.3; g.add(glass);
  const fm = pbr(env, "#d9ceff", { m: 0.8, r: 0.18, e: accent, ei: 1.4, cc: 1 }); const t = 0.07;
  const bar = (w: number, h: number, x: number, y: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), fm); m.position.set(x, y, 0.3); g.add(m); };
  bar(WIN_W + t, t, 0, WIN_H / 2); bar(WIN_W + t, t, 0, -WIN_H / 2); bar(t, WIN_H + t, -WIN_W / 2, 0); bar(t, WIN_H + t, WIN_W / 2, 0);
  const h = halo(accent, 7, 0.22); h.position.set(0, 0, -0.4); g.add(h);
  return g;
}
