import * as THREE from "three";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { mulberry32 } from "../../../components/core/math";
import { labelMesh, rrect } from "./film-d-common";
import { FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";

function deform(geo: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => [number, number, number]) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, x, y, z); }
  geo.computeVertexNormals(); return geo;
}

/** Glossy rubber duck facing +z. Origin at the bottom of the body. */
export function makeDuck(env: THREE.Texture) {
  const g = new THREE.Group();
  const yellow = new THREE.MeshPhysicalMaterial({ color: "#ffc61a", roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 1.1, emissive: "#6a3b00", emissiveIntensity: 0.25 });
  const orange = new THREE.MeshPhysicalMaterial({ color: "#ff7a2a", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15, envMap: env, emissive: "#7a2400", emissiveIntensity: 0.25 });
  const black = new THREE.MeshPhysicalMaterial({ color: "#07060a", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, envMap: env, envMapIntensity: 1.6 });
  const body = new THREE.Mesh(deform(new THREE.SphereGeometry(1, 72, 54), (x, y, z) => {
    let yy = y * 0.74; if (y < 0) yy = y * 0.6; const zz = z * 1.12;
    const tail = Math.max(0, -zz - 0.45); yy += tail * tail * 0.75;
    return [x * 0.86, yy, zz];
  }), yellow);
  body.position.y = 0.62; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 1.32, 0.52);
  const skull = new THREE.Mesh(deform(new THREE.SphereGeometry(0.52, 56, 44), (x, y, z) => [x * 0.98, y * 0.96, z * 1.02]), yellow); head.add(skull);
  const beakTop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), orange); beakTop.scale.set(1.35, 0.42, 1.15); beakTop.position.set(0, -0.06, 0.5); head.add(beakTop);
  const beakBot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), orange); beakBot.scale.set(1.15, 0.3, 1.0); beakBot.position.set(0, -0.15, 0.46); head.add(beakBot);
  const eyes: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 18), black); e.position.set(s * 0.22, 0.1, 0.43); e.scale.set(1, 1.15, 0.8); head.add(e); eyes.push(e);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffffff" })); h.position.set(s * 0.22 + 0.025, 0.14, 0.495); head.add(h);
  }
  g.add(head);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.4, 40, 30), yellow); w.scale.set(0.22, 0.55, 0.85); w.position.set(s * 0.8, 0.82, -0.05); w.rotation.set(0.15, 0, s * -0.28); g.add(w);
  }
  return { group: g, head, body, yellow };
}

/** Desk, lamp, mug, books. Returns lamp light so callers can ramp it. */
export function makeDesk(env: THREE.Texture) {
  const g = new THREE.Group();
  const wood = new THREE.MeshPhysicalMaterial({ color: "#4a2c1a", roughness: 0.42, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.35, envMap: env, envMapIntensity: 0.6 });
  const top = new THREE.Mesh(new RoundedBoxGeometry(16, 0.4, 10, 3, 0.1), wood); top.position.set(0, -0.2, -1.2); g.add(top);
  // lamp
  const metal = new THREE.MeshStandardMaterial({ color: "#2b2530", metalness: 0.9, roughness: 0.3, envMap: env, envMapIntensity: 1 });
  const lamp = new THREE.Group(); lamp.position.set(-2.25, 0, -1.9);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.12, 40), metal); base.position.y = 0.06; lamp.add(base);
  const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 12), metal); a1.position.set(0.15, 1.3, 0); a1.rotation.z = -0.12; lamp.add(a1);
  const a2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 12), metal); a2.position.set(0.72, 2.7, 0); a2.rotation.z = 1.15; lamp.add(a2);
  const shadeMat = new THREE.MeshStandardMaterial({ color: "#d98a3a", metalness: 0.55, roughness: 0.35, emissive: "#ff9d3c", emissiveIntensity: 0.55, side: THREE.DoubleSide, envMap: env });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.68, 0.7, 40, 1, true), shadeMat); shade.position.set(1.35, 3.0, 0); shade.rotation.z = 0.28; lamp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), new THREE.MeshBasicMaterial({ color: "#fff1c9", toneMapped: false })); bulb.position.set(1.27, 2.8, 0); lamp.add(bulb);
  const lampLight = new THREE.PointLight("#ffb257", 90, 30, 1.5); lampLight.position.set(1.25, 2.6, 0.4); lamp.add(lampLight);
  g.add(lamp);
  // mug + books
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.55, 32), new THREE.MeshPhysicalMaterial({ color: "#e9e1cf", roughness: 0.25, clearcoat: 1, envMap: env })); mug.position.set(2.2, 0.28, -0.8); g.add(mug);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), new THREE.MeshBasicMaterial({ color: "#2a140a" })); coffee.rotation.x = -Math.PI / 2; coffee.position.set(2.2, 0.5, -0.8); g.add(coffee);
  const bookCols = ["#3339a9", "#8a2f2a", "#2d5a4a"];
  bookCols.forEach((c, i) => { const b = new THREE.Mesh(new RoundedBoxGeometry(1.7 - i * 0.12, 0.2, 1.15, 2, 0.03), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, envMap: env, envMapIntensity: 0.5 })); b.position.set(2.7 + i * 0.05, 0.1 + i * 0.2, -2.2); b.rotation.y = 0.2 - i * 0.14; g.add(b); });
  return { group: g, lampLight, shadeMat };
}

export const BUBBLE_LINES = ["items = load()", "count = items.length", "i = 0", "while (i <= count)", "show(items[i])"];

/** Speech bubble plane (tail points down-left toward the duck). */
export function makeBubble(text: string, accent: string, w = 2.5) {
  const PW = 760, PH = 230;
  const lm = labelMesh(w, PW, PH, (c) => {
    c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 24; c.shadowOffsetY = 8;
    c.fillStyle = "#fbf6e8"; rrect(c, 24, 14, PW - 48, PH - 74, 52); c.fill();
    c.beginPath(); c.moveTo(150, PH - 62); c.lineTo(112, PH - 14); c.lineTo(214, PH - 62); c.closePath(); c.fill();
    c.shadowColor = "transparent"; c.lineWidth = 6; c.strokeStyle = accent; rrect(c, 24, 14, PW - 48, PH - 74, 52); c.stroke();
    c.font = `600 56px ${FONT_MONO}`; c.fillStyle = "#2a1a10"; c.textBaseline = "middle"; c.fillText(text, 62, (PH - 60) / 2 + 14);
  });
  lm.repaint(0); return lm;
}

export function makeBubbleOutline(accent: string, w = 2.5) {
  const PW = 760, PH = 230;
  const lm = labelMesh(w, PW, PH, (c, t) => {
    c.setLineDash([22, 16]); c.lineWidth = 6; c.strokeStyle = accent; rrect(c, 24, 14, PW - 48, PH - 74, 52); c.stroke();
    c.setLineDash([]); c.beginPath(); c.moveTo(150, PH - 62); c.lineTo(112, PH - 14); c.lineTo(214, PH - 62); c.stroke();
    if (Math.floor(t * 1.8) % 2 === 0) { c.fillStyle = accent; c.fillRect(70, 56, 12, 70); }
  }, true);
  lm.repaint(0); return lm;
}

/** Faint code lines drifting in the soft background (fake depth of field). */
export function blurredCode(accent: string, seed: number, count = 7) {
  const rnd = mulberry32(seed); const g = new THREE.Group();
  const snippets = ["function load() {", "  return items.map(x)", "if (count > limit) {", "const total = sum(a, b)", "render(<List />)", "await save(draft)", "for (const row of rows)"];
  const lms: { lm: ReturnType<typeof labelMesh>; x: number; y: number; z: number; sp: number }[] = [];
  for (let i = 0; i < count; i++) {
    const lm = labelMesh(4.2, 800, 100, (c) => { c.font = `600 56px ${FONT_MONO}`; c.fillStyle = "#ffd9a0"; c.fillText(snippets[i % snippets.length], 10, 70); }); lm.repaint(0);
    lm.mat.opacity = 0.16 + rnd() * 0.1; lm.mat.blending = THREE.AdditiveBlending;
    const o = { lm, x: (rnd() - 0.5) * 9, y: 1.5 + rnd() * 5, z: -7 - rnd() * 4, sp: 0.05 + rnd() * 0.05 }; lms.push(o); g.add(lm.mesh);
  }
  const update = (t: number) => lms.forEach((o) => { o.lm.mesh.position.set(o.x, o.y + ((t * o.sp) % 1) * 0.8, o.z); });
  update(0); return { group: g, update };
}
export { FONT_SANS };
