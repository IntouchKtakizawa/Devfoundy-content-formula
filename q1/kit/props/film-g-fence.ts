// Film-G s017 props: dusk stage, glowing fence, counting beam, bug.
import * as THREE from "three";
import { mulberry32 } from "../../../components/core/math";
import { backdrop, beam, col, ground, halo, lights, pbr } from "./film-g-kit";

export const AMB = "#f2c36b";
export function duskStage(env: THREE.Texture, g: THREE.Group) {
  g.add(backdrop(["#100a22", "#2c1a48", "#9a4a46", "#1c1218"], { x: 0.5, y: 0.5, hex: "#ff9a5a", a: 0.35 }));
  lights(g, { rim: "#ff9a5a", fill: "#7a6cff", keyI: 1.7, amb: 0.35 });
  g.add(ground(env, 0, "#0e1414", AMB));
  const rnd = mulberry32(5); const far = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), new THREE.MeshBasicMaterial({ color: col("#2a1d33"), toneMapped: false }), 60); const M = new THREE.Matrix4();
  for (let i = 0; i < 60; i++) { M.makeTranslation(-30 + i, 0.7, -14 - (i % 3) * 5 - rnd() * 3); far.setMatrixAt(i, M); }
  g.add(far);
  const sun = halo("#ff9a5a", 30, 0.5); sun.position.set(0, 4, -40); g.add(sun);
}

export function fence(env: THREE.Texture, n: number, sp: number, ph: number, pw: number) {
  const g = new THREE.Group(); const wood = pbr(env, "#80593a", { m: 0.1, r: 0.5, envI: 0.7, cc: 0.4 });
  const posts: THREE.Group[] = [], caps: THREE.Mesh[] = [], rails: THREE.Group[] = [], glows: THREE.Mesh[] = [];
  const xp = (i: number) => (i - (n - 1) / 2) * sp; const xg = (i: number) => (i + 0.5 - (n - 1) / 2) * sp;
  for (let i = 0; i < n; i++) {
    const p = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pw), wood); b.position.y = ph / 2; p.add(b);
    const c = new THREE.Mesh(new THREE.SphereGeometry(pw * 0.75, 16, 12), pbr(env, "#ffcf80", { m: 0.1, r: 0.3, e: "#ffb040", ei: 1.6 })); c.position.y = ph + pw * 0.4; p.add(c); caps.push(c);
    p.position.x = xp(i); g.add(p); posts.push(p);
  }
  for (let i = 0; i < n - 1; i++) {
    const r = new THREE.Group(); [0.36, 0.74].forEach((f) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sp - pw, ph * 0.07, pw * 0.5), wood); b.position.y = ph * f; r.add(b); const l = new THREE.Mesh(new THREE.BoxGeometry(sp - pw, ph * 0.012, pw * 0.52), beam("#ffb040", 0.5)); l.position.y = ph * f + ph * 0.04; r.add(l); });
    r.position.x = xg(i); g.add(r); rails.push(r);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(sp - pw, ph * 0.9), beam("#7fe0c0", 0)); gl.position.set(xg(i), ph * 0.5, 0.02); g.add(gl); glows.push(gl);
  }
  return { group: g, posts, caps, rails, glows, xp, xg, ph, n, sp };
}

export function countBeam() {
  const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 12, 1, true), beam("#fff1c8", 0.75)); c.position.y = 1.6; g.add(c);
  const h = halo("#ffe2a0", 1.0, 0.5); h.position.y = 0.1; g.add(h); const t = halo("#ffe2a0", 0.9, 0.9); t.position.y = 3.2; g.add(t); return g;
}

export function bug(env: THREE.Texture) {
  const g = new THREE.Group(); const m = pbr(env, "#ff5a4a", { m: 0.2, r: 0.3, e: "#ff2a1a", ei: 1.2, cc: 1 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), m); body.scale.set(1, 0.7, 1.2); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), pbr(env, "#2a1010", { m: 0.3, r: 0.3 })); head.position.set(0, 0, 0.38); g.add(head);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), pbr(env, "#2a1010", { m: 0.3, r: 0.4 })); l.rotation.z = Math.PI / 2 + s * 0.4; l.position.set(s * 0.32, -0.08, -0.15 + i * 0.2); g.add(l); }
  const h = halo("#ff4a3a", 1.4, 0.6); g.add(h); return g;
}
