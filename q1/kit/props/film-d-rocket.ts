import * as THREE from "three";
import { glowSprite } from "../stage";
import { mulberry32 } from "../../../components/core/math";

export type RocketPart = { mesh: THREE.Object3D; rest: THREE.Vector3; vel: THREE.Vector3; spin: THREE.Vector3 };

/** Stylised launcher, facing +y. Origin at the nozzle exit plane. `big` adds two side boosters. */
export function makeRocket(env: THREE.Texture, big: boolean) {
  const g = new THREE.Group(); const parts: RocketPart[] = []; const rnd = mulberry32(big ? 5 : 9);
  const white = new THREE.MeshStandardMaterial({ color: "#d9dde8", metalness: 0.55, roughness: 0.34, envMap: env, envMapIntensity: 1.2 });
  const dark = new THREE.MeshStandardMaterial({ color: "#2a2b36", metalness: 0.8, roughness: 0.3, envMap: env });
  const band = new THREE.MeshStandardMaterial({ color: "#fb633e", emissive: "#fb633e", emissiveIntensity: 0.7, roughness: 0.4 });
  const add = (m: THREE.Object3D, p: [number, number, number]) => {
    m.position.set(...p); g.add(m);
    const sp = new THREE.Vector3((rnd() - 0.5) * 2, rnd() * 0.6, (rnd() - 0.5) * 2);
    parts.push({ mesh: m, rest: m.position.clone(), vel: new THREE.Vector3(m.position.x * 1.2 + (rnd() - 0.5) * 2, 2 + rnd() * 3, (rnd() - 0.5) * 3), spin: sp.multiplyScalar(3) });
  };
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.55, 28, 1, true), dark); nozzle.material.side = THREE.DoubleSide; add(nozzle, [0, 0.27, 0]);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 40), white), [0, 1.5, 0]);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 40), band), [0, 2.5, 0]);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 40), white), [0, 3.5, 0]);
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 20; i++) { const u = i / 20; prof.push(new THREE.Vector2(0.45 * Math.sqrt(Math.max(0, 1 - u * u * 0.98)) * (1 - u * 0.1), u * 1.25)); }
  add(new THREE.Mesh(new THREE.LatheGeometry(prof, 40), white), [0, 4.4, 0]);
  if (big) for (const s of [-1, 1]) {
    const b = new THREE.Group();
    b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.0, 32), white));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), white); cap.position.y = 1.5; cap.scale.y = 1.7; b.add(cap);
    const bn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.4, 20, 1, true), dark); bn.material.side = THREE.DoubleSide; bn.position.y = -1.6; b.add(bn);
    add(b, [s * 0.72, 1.65, 0]);
  }
  return { group: g, parts, height: 5.6 };
}

/** Flame plume under a rocket (additive cones + glow); k = intensity 0..1. */
export function makePlume(hex = "#ff8a3d") {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.6, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#fff1c9", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  outer.rotation.x = Math.PI; inner.rotation.x = Math.PI; outer.position.y = -1.3; inner.position.y = -0.8; g.add(outer, inner);
  const halo = glowSprite(hex, 5.5, 0.8); halo.position.y = -0.5; g.add(halo);
  const set = (k: number, t: number) => {
    const f = 0.9 + 0.1 * Math.sin(t * 38) + 0.06 * Math.sin(t * 61);
    outer.scale.set(0.5 + 0.5 * k, Math.max(0.001, k * f), 0.5 + 0.5 * k); inner.scale.set(0.5 + 0.5 * k, Math.max(0.001, k * f), 0.5 + 0.5 * k);
    (outer.material as THREE.MeshBasicMaterial).opacity = 0.75 * k; (inner.material as THREE.MeshBasicMaterial).opacity = 0.9 * k; halo.material.opacity = 0.85 * k * f; g.visible = k > 0.01;
  };
  return { group: g, set };
}

/** Twilight launch pad: glossy concrete, table, lattice tower, warning lights. */
export function makePad(env: THREE.Texture) {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: "#1a1822", metalness: 0.7, roughness: 0.3, envMap: env, envMapIntensity: 0.8 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.3, 48), new THREE.MeshStandardMaterial({ color: "#3a3844", metalness: 0.8, roughness: 0.35, envMap: env })); table.position.y = 0.15; g.add(table);
  const steel = new THREE.MeshStandardMaterial({ color: "#2e2c38", metalness: 0.85, roughness: 0.4, envMap: env });
  const tower = new THREE.Group(); tower.position.set(-3.2, 0, -1.2);
  const H = 9, w = 0.9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, H, 0.08), steel); p.position.set(sx * w / 2, H / 2, sz * w / 2); tower.add(p); }
  for (let i = 0; i < 12; i++) { const y = (i + 0.5) * (H / 12); for (const s of [0, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(s ? 0.05 : w, 0.05, s ? w : 0.05), steel); b.position.set(0, y, s ? w / 2 : w / 2); b.position.z = w / 2 * (s ? 0 : 1); tower.add(b); } }
  g.add(tower);
  const lights: THREE.Sprite[] = [];
  [[-3.2, 9.2, -1.2], [-3.2, 4.5, -1.2], [5, 0.4, -4], [-6, 0.4, 2]].forEach(([x, y, z], i) => { const s = glowSprite(i < 2 ? "#ff4a3a" : "#ffd9a0", i < 2 ? 1.0 : 1.6, 0.9); s.position.set(x, y, z); g.add(s); lights.push(s); });
  return { group: g, lights };
}
