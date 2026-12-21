// Film-G s018 props: paper-card chute, gate, deck tray, flagged cards. Simplified illustration only.
import * as THREE from "three";
import { smooth, inv } from "../../../components/core/math";
import { backdrop, beam, col, ground, halo, label, lights, pbr } from "./film-g-kit";

export const BLUE = "#3339a9", BLUE_HI = "#6a72ff", PAPER = "#f6efe0", RED = "#ff4a44";
export const TH = 0.26; // chute slope
export const CH = new THREE.Vector3(0, 2.0, -2.0); // chute origin
export const chutePt = (z: number, y = 0.07) => new THREE.Vector3(0, CH.y - Math.sin(TH) * z + Math.cos(TH) * y, CH.z + Math.cos(TH) * z + Math.sin(TH) * y);
export const ZG = 0.2, ZEND = 4.6; // gate and chute end (local z)

export function studio(env: THREE.Texture, g: THREE.Group) {
  g.add(backdrop(["#1c140f", "#3a2c1e", "#6e5636"], { x: 0.5, y: 0.65, hex: "#ffcf90", a: 0.35 }));
  lights(g, { key: "#fff0d8", rim: "#5a62ff", fill: "#ffb070", keyI: 2.3, amb: 0.4 });
  g.add(ground(env, -0.9, "#2e2316", "#ffcf90"));
}

export function rig(env: THREE.Texture, g: THREE.Group, nBad = 7) {
  const chute = new THREE.Group(); chute.position.copy(CH); chute.rotation.x = TH; g.add(chute);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 15), new THREE.MeshPhysicalMaterial({ color: col("#cfe0ff"), metalness: 0, roughness: 0.06, transparent: true, opacity: 0.2, envMap: env, envMapIntensity: 2, clearcoat: 1, depthWrite: false })); slab.position.set(0, -0.02, -1.5); chute.add(slab);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 15), pbr(env, "#9aa4ff", { m: 0.7, r: 0.2, e: BLUE_HI, ei: 0.3 })); r.position.set(s * 1.2, 0.08, -1.5); chute.add(r); }
  // flow of cards (two lanes)
  const LN = 14, N = LN * 2; const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.035, 0.56), pbr(env, PAPER, { m: 0.05, r: 0.6, envI: 0.8 }), N), stripe = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.037, 0.09), pbr(env, BLUE, { m: 0.2, r: 0.4, e: BLUE, ei: 0.5 }), N);
  body.frustumCulled = stripe.frustumCulled = false; chute.add(body, stripe);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), Cc = new THREE.Color();
  const Z0 = -8, LC = LN * 0.95;
  const flow = (abs: number, o: { speed?: number; jam?: number; hot?: number[]; hotK?: number; scan?: number } = {}) => {
    const sp = o.speed ?? 2.3; const jam = o.jam ?? 0;
    for (let i = 0; i < N; i++) {
      const lane = i % 2, k = Math.floor(i / 2); let z = Z0 + ((k * 0.95 + lane * 0.47 + abs * sp) % LC);
      let y = 0.06; let rot = Math.sin(i * 12.9) * 0.12; let sc = Math.min(1, (z - Z0) / 0.8);
      if (jam > 0 && z > ZG - 0.5) { const over = z - (ZG - 0.5); z = ZG - 0.5 + Math.min(over, 0.5) * (1 - jam * 0.9); y += jam * Math.min(1, over) * (0.1 + 0.25 * ((i * 7) % 3) / 3); rot += jam * Math.sin(abs * 14 + i) * 0.25; }
      if (z > ZEND) { const d = Math.min(1, (z - ZEND) / 0.7); y -= d * 0.5; sc *= 1 - d; }
      const x = (lane ? 0.55 : -0.55) + Math.sin(i * 3.1) * 0.05;
      P.set(x, y, z); E.set(0, rot, 0); Q.setFromEuler(E); S.setScalar(Math.max(0.001, sc)); M.compose(P, Q, S); body.setMatrixAt(i, M);
      P.set(x, y + 0.002, z - 0.23 * sc); M.compose(P, Q, S); stripe.setMatrixAt(i, M);
      const hot = o.hot && o.hot.includes(i) ? (o.hotK ?? 0) : 0; Cc.set(PAPER).lerp(col("#ff8a80"), hot); body.setColorAt(i, Cc); Cc.set(BLUE).lerp(col(RED), hot); stripe.setColorAt(i, Cc);
    }
    body.instanceMatrix.needsUpdate = stripe.instanceMatrix.needsUpdate = true; body.instanceColor!.needsUpdate = stripe.instanceColor!.needsUpdate = true;
  };
  // gate
  const gate = new THREE.Group(); gate.position.set(0, 0, ZG); chute.add(gate);
  const gm = pbr(env, "#b9bfff", { m: 0.8, r: 0.2, e: BLUE_HI, ei: 1.2 }); const gmats = gm;
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.12), gm); p.position.set(s * 1.3, 0.62, 0); gate.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.12, 0.12), gm); top.position.y = 1.25; gate.add(top);
  const bars = [-0.5, 0, 0.5].map((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), beam(RED, 0, true)); b.position.set(x, 0.55, 0); gate.add(b); return b; });
  const scanB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.1, 0.5), beam(BLUE_HI, 0.0)); scanB.position.y = 0.6; gate.add(scanB);
  const scanH = halo("#8e92ff", 1.4, 0.0); scanH.position.y = 0.6; gate.add(scanH);
  const setGate = (jam: number, scan: number, sweep: number) => {
    gmats.emissive.set(jam > 0.3 ? RED : BLUE_HI); gmats.emissiveIntensity = 0.3 + 0.7 * scan + 1.4 * jam;
    bars.forEach((b) => { (b.material as THREE.MeshBasicMaterial).opacity = jam * 0.9; });
    (scanB.material as THREE.MeshBasicMaterial).opacity = 0.85 * scan; scanH.material.opacity = 0.8 * scan; scanB.visible = scan > 0.01; scanH.visible = scan > 0.01;
    const x = Math.sin(sweep * 9) * 1.1; scanB.position.x = x; scanH.position.x = x;
  };
  // tray
  const tray = new THREE.Group(); tray.position.copy(chutePt(ZEND - 0.4, -0.5)); tray.position.y -= 0.1; g.add(tray);
  const tg = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 1.3), new THREE.MeshPhysicalMaterial({ color: col("#cfe0ff"), metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, envMap: env, envMapIntensity: 2, clearcoat: 1, depthWrite: false })); tg.position.y = 0.4; tray.add(tg);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 1.4), pbr(env, "#b9bfff", { m: 0.8, r: 0.2, e: BLUE_HI, ei: 0.35 })); trim.position.y = 0.82; tray.add(trim);
  const stack = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1, 1.1), pbr(env, PAPER, { m: 0.05, r: 0.55 })); tray.add(stack);
  const setTray = (f: number) => { const h = 0.02 + 0.7 * Math.max(0, Math.min(1, f)); stack.scale.y = h; stack.position.y = h / 2 + 0.04; stack.visible = f > 0.004; };
  setTray(0);
  // flagged cards
  const bad: { card: THREE.Group; tag: THREE.Mesh; arm: THREE.Mesh }[] = []; const lines = [4, 17, 29, 41, 58, 73, 88];
  for (let i = 0; i < nBad; i++) {
    const card = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.43, 0.03), pbr(env, PAPER, { m: 0.05, r: 0.6, e: RED, ei: 0.35 })); card.add(b);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.034), pbr(env, RED, { m: 0.2, r: 0.4, e: RED, ei: 1 })); st.position.y = 0.18; card.add(st); g.add(card);
    const tag = label(`line ${lines[i]}`, 0.13, { color: "#fff", weight: 900, font: "ui-monospace, Menlo, monospace", bg: RED, pad: 0.35 }); g.add(tag);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), pbr(env, "#cfd3ff", { m: 0.9, r: 0.2, e: BLUE_HI, ei: 0.6 })); g.add(arm);
    bad.push({ card, tag, arm });
  }
  void smooth; void inv; void halo;
  return { chute, flow, setGate, tray, setTray, bad, lines, gate };
}
