import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { glowSprite, col } from "../stage";

export const AMBER = "#f2c36b";

export function brass(env: THREE.Texture, color = "#b98a3d", rough = 0.32) {
  return new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMap: env, envMapIntensity: 1.5 });
}

/** Gear outline; inner=true gives internal teeth (ring gear) inside a plain outer circle. */
export function gearGeometry(teeth: number, rp: number, thick: number, opt: { inner?: boolean; rim?: number; holes?: number; bore?: number } = {}) {
  const add = 0.1 * 0.95, pitch = (Math.PI * 2) / teeth;
  const outline = (rTip: number, rRoot: number) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < teeth; i++) {
      const a = i * pitch;
      for (const [da, r] of [[-0.29, rRoot], [-0.15, rTip], [0.15, rTip], [0.29, rRoot], [0.5, rRoot]] as [number, number][]) pts.push(new THREE.Vector2(Math.cos(a + da * pitch) * r, Math.sin(a + da * pitch) * r));
    }
    return pts;
  };
  let shape: THREE.Shape;
  if (opt.inner) {
    shape = new THREE.Shape(); shape.absarc(0, 0, rp + add + (opt.rim ?? 0.28), 0, Math.PI * 2, false);
    shape.holes.push(new THREE.Path(outline(rp - add, rp + add * 1.15)));
  } else {
    shape = new THREE.Shape(outline(rp + add, rp - add * 1.15));
    const nh = opt.holes ?? 0;
    for (let i = 0; i < nh; i++) { const a = (i / nh) * Math.PI * 2 + 0.3; const h = new THREE.Path(); h.absarc(Math.cos(a) * rp * 0.55, Math.sin(a) * rp * 0.55, rp * 0.17, 0, Math.PI * 2, true); shape.holes.push(h); }
    const b = new THREE.Path(); b.absarc(0, 0, opt.bore ?? 0.12, 0, Math.PI * 2, true); shape.holes.push(b);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -thick / 2); return g;
}

/** Deterministic LCG digit stream from a seed. */
export function lcgDigits(seed: number, n: number) {
  let x = seed >>> 0; const out: number[] = [];
  for (let i = 0; i < n; i++) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; out.push((x >>> 16) % 10); }
  return out;
}
export const hash01 = (n: number) => { let x = Math.imul(n | 0, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };

/** Digit readout slab (amber digits, 2 rows x 12). paint() only redraws when state changes. */
export function digitSlab(env: THREE.Texture, w: number, tag: string, hex = AMBER) {
  const px: [number, number] = [1280, 210]; const h = w * px[1] / px[0];
  const c = document.createElement("canvas"); c.width = px[0]; c.height = px[1]; const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const grp = new THREE.Group();
  const frame = new THREE.Mesh(new RoundedBoxGeometry(w + 0.22, h + 0.2, 0.2, 4, 0.05), brass(env, "#8a6428", 0.38)); grp.add(frame);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.z = 0.105; grp.add(screen);
  let last = "";
  const paint = (digits: number[], shown: number, opts: { flash?: number; dimHex?: string; wrong?: boolean; scramble?: number } = {}) => {
    const key = `${shown}|${opts.flash ?? -1}|${opts.wrong ? 1 : 0}|${opts.scramble ?? -1}|${hex}`; if (key === last) return; last = key;
    g.fillStyle = "#0b0703"; g.fillRect(0, 0, px[0], px[1]);
    g.fillStyle = "rgba(242,195,107,.55)"; g.font = `700 34px ${FONT_SANS}`; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(tag, 40, 44);
    g.font = `800 112px ${FONT_MONO}`; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const x = 106 + i * 99, y = 130;
      const isShown = i < shown;
      let d = digits[i % digits.length];
      if (opts.scramble !== undefined && i < 12) { d = Math.floor(hash01(opts.scramble * 31 + i * 7) * 10); g.fillStyle = hex; g.shadowColor = hex; g.shadowBlur = 24; g.fillText(String(d), x, y); g.shadowBlur = 0; continue; }
      if (isShown) { const f = opts.flash === i; g.fillStyle = f ? "#fff6dc" : (opts.wrong ? "#ff5a4a" : hex); g.shadowColor = opts.wrong ? "#ff3a2a" : hex; g.shadowBlur = f ? 44 : 22; g.fillText(String(d), x, y); g.shadowBlur = 0; }
      else { g.fillStyle = "rgba(242,195,107,.14)"; g.fillText("·", x, y); }
    }
    tex.needsUpdate = true;
  };
  return { group: grp, paint, h };
}

/** Rotary knob with a lit pointer and a tick ring. angle in radians. */
export function knob(env: THREE.Texture, hex = AMBER) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.2, 48), brass(env, "#c79a4a", 0.25)); body.rotation.x = Math.PI / 2; g.add(body);
  const N = 36; const grip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.05, 0.2), brass(env, "#8a6428", 0.4), N); const d = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; d.position.set(Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0); d.rotation.z = a; d.updateMatrix(); grip.setMatrixAt(i, d.matrix); }
  g.add(grip);
  const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), new THREE.MeshBasicMaterial({ color: col(hex), toneMapped: false })); ptr.position.set(0, 0.2, 0.12);
  const pivot = new THREE.Group(); pivot.add(ptr); pivot.position.z = 0; g.add(pivot);
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.09, 0.02), new THREE.MeshBasicMaterial({ color: col(hex), toneMapped: false }), 21);
  for (let i = 0; i < 21; i++) { const a = (i / 20 - 0.5) * Math.PI * 1.5; d.position.set(Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0.02); d.rotation.set(0, 0, -a); d.updateMatrix(); ticks.setMatrixAt(i, d.matrix); }
  g.add(ticks);
  return { group: g, set: (a: number) => (pivot.rotation.z = -a) };
}

/** Padlock: body + shackle; sturdy=true is thicker with rings. */
export function lock(env: THREE.Texture, sturdy: boolean, hex = AMBER) {
  const g = new THREE.Group(); const s = sturdy ? 1.35 : 1;
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.2 * s, 0.95 * s, 0.4 * s, 5, 0.1), brass(env, sturdy ? "#6d5430" : "#c79a4a", sturdy ? 0.3 : 0.28)); body.position.y = 0; g.add(body);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.36 * s, (sturdy ? 0.11 : 0.06) * s, 16, 40, Math.PI), new THREE.MeshStandardMaterial({ color: "#d9d3c4", metalness: 1, roughness: 0.2, envMap: env, envMapIntensity: 1.4 })); shackle.position.y = 0.46 * s; g.add(shackle);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.09 * s, 24), new THREE.MeshBasicMaterial({ color: "#0a0603" })); hole.position.set(0, -0.02, 0.21 * s); g.add(hole);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.05 * s, 16, 16), new THREE.MeshBasicMaterial({ color: col(hex), toneMapped: false })); led.position.set(0, 0.28 * s, 0.21 * s); g.add(led);
  if (sturdy) for (const y of [-0.3, 0.3]) { const band = new THREE.Mesh(new THREE.BoxGeometry(1.26 * s, 0.05, 0.44 * s), brass(env, "#e0b65e", 0.2)); band.position.y = y * s; g.add(band); }
  return { group: g, led };
}

/** Stylised dark hand (palm + 4 fingers + thumb). Origin at the palm; fingers point to -x. */
export function shadowHand() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#09080c", emissive: col("#5a1410"), emissiveIntensity: 1.0, roughness: 0.35, metalness: 0.3 });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.16), mat); g.add(palm);
  const fingers: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group(); f.position.set(-0.25, -0.24 + i * 0.16, 0);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 4, 10), mat); a.rotation.z = Math.PI / 2; a.position.x = -0.16; f.add(a);
    const b = new THREE.Group(); b.position.x = -0.33; const bm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.2, 4, 10), mat); bm.rotation.z = Math.PI / 2; bm.position.x = -0.12; b.add(bm); f.add(b);
    g.add(f); fingers.push(f);
  }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 4, 10), mat); th.position.set(-0.05, 0.44, 0); th.rotation.z = 0.7; g.add(th);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 2.4, 6, 12), mat); arm.rotation.z = Math.PI / 2; arm.position.x = 1.7; g.add(arm);
  return { group: g, fingers, mat };
}

export { glowSprite, C };
