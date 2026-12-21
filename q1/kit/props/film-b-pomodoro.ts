import * as THREE from "three";
import { C, FONT_SANS, FONT_MONO } from "../../../components/brand/tokens";
import { easeOutBack, easeOutCubic, easeOutExpo, inv, lerp, mulberry32, smooth } from "../../../components/core/math";
import { canvasTex } from "./film-b-common";

/** Tomato-shaped kitchen timer: glossy body, leaf crown, painted dial with a hand. */
export function makeTomato(env: THREE.Texture) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#d4271a", roughness: 0.32, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.18, envMap: env, envMapIntensity: 1.25, emissive: "#3a0500", emissiveIntensity: 0.35 }));
  body.scale.set(1.08, 0.9, 1.04); g.add(body);
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3d7a2a", roughness: 0.55, metalness: 0.05, envMap: env, envMapIntensity: 0.5 });
  const crown = new THREE.Group(); crown.position.y = 0.86; g.add(crown);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.62, 5), leafMat);
    leaf.scale.set(1, 1, 0.28); leaf.geometry.translate(0, 0.31, 0);
    leaf.rotation.set(Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15); crown.add(leaf);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.3, 12), new THREE.MeshStandardMaterial({ color: "#5a7a2a", roughness: 0.6 }));
  stem.position.y = 0.12; crown.add(stem);
  // dial
  const dialTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = "#f7f2e4"; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#2a1a12"; c.fillStyle = "#2a1a12";
    for (let m = 0; m < 60; m++) { const a = (m / 60) * Math.PI * 2 - Math.PI / 2; const big = m % 5 === 0; c.lineWidth = big ? 8 : 3; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * (big ? 186 : 204), h / 2 + Math.sin(a) * (big ? 186 : 204)); c.lineTo(w / 2 + Math.cos(a) * 228, h / 2 + Math.sin(a) * 228); c.stroke(); }
    c.font = `800 44px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle";
    for (let m = 0; m < 60; m += 5) { const a = (m / 60) * Math.PI * 2 - Math.PI / 2; c.fillText(String(m === 0 ? 60 : m), w / 2 + Math.cos(a) * 146, h / 2 + Math.sin(a) * 146); }
    c.fillStyle = "rgba(251,99,62,0.85)"; c.beginPath(); c.moveTo(w / 2, h / 2); c.arc(w / 2, h / 2, 118, -Math.PI / 2, -Math.PI / 2 + (25 / 60) * Math.PI * 2); c.closePath(); c.fill();
  });
  const dial = new THREE.Group(); dial.position.set(0, -0.02, 1.0); g.add(dial);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.56, 64), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.4, metalness: 0, envMap: env, envMapIntensity: 0.4 })); face.position.z = 0.03; dial.add(face);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.032, 16, 64), new THREE.MeshStandardMaterial({ color: "#d7d2c4", roughness: 0.2, metalness: 1, envMap: env, envMapIntensity: 1.4 })); bezel.position.z = 0.03; dial.add(bezel);
  const hand = new THREE.Group(); hand.position.z = 0.06; dial.add(hand);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.02), new THREE.MeshStandardMaterial({ color: "#1a1210", roughness: 0.4 })); blade.position.y = 0.17; hand.add(blade);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16), new THREE.MeshStandardMaterial({ color: "#c8c2b0", metalness: 1, roughness: 0.25, envMap: env })); hub.rotation.x = Math.PI / 2; hand.add(hub);
  // minutes remaining -> hand angle (clockwise from 12)
  const setMinutes = (m: number) => { hand.rotation.z = -(m / 60) * Math.PI * 2; };
  setMinutes(25);
  return { group: g, setMinutes };
}

/** Annular-sector wedge centred on angle 0. */
function wedgeGeo(inner: number, outer: number, ang: number, depth: number) {
  const s = new THREE.Shape(); const a0 = -ang / 2, a1 = ang / 2;
  s.absarc(0, 0, outer, a0, a1, false); s.absarc(0, 0, inner, a1, a0, true); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 3, curveSegments: 10 });
}

export type RingOpts = { n: number; inner: number; outer: number; depth: number; color: string; emissive: string; env: THREE.Texture; seed: number; gap?: number };
export type WedgePose = { appear?: number; consumed?: number; lift?: number; dimOthers?: number; fall?: number; rest?: number; glow?: number; op?: number };

/** A ring of wedges whose per-wedge pose is driven by a pure function of time (see poseRing). */
export class Ring {
  group = new THREE.Group(); wedges: THREE.Mesh[] = []; mats: THREE.MeshPhysicalMaterial[] = [];
  rnd: { dx: number; dz: number; rx: number; ry: number; rz: number }[] = [];
  constructor(public o: RingOpts, public floorLocal: number) {
    const step = (Math.PI * 2) / o.n; const geo = wedgeGeo(o.inner, o.outer, step * (o.gap ?? 0.86), o.depth); geo.translate(-(o.inner + o.outer) / 2, 0, -o.depth / 2);
    const r = mulberry32(o.seed);
    for (let i = 0; i < o.n; i++) {
      const m = new THREE.MeshPhysicalMaterial({ color: o.color, roughness: 0.28, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.25, envMap: o.env, envMapIntensity: 1.2, emissive: o.emissive, emissiveIntensity: 1, transparent: true });
      const w = new THREE.Mesh(geo, m); this.group.add(w); this.wedges.push(w); this.mats.push(m);
      this.rnd.push({ dx: (r() - 0.5) * 2.4, dz: (r() - 0.5) * 2.0, rx: (r() - 0.5) * 6, ry: (r() - 0.5) * 6, rz: (r() - 0.5) * 6 });
    }
  }
  /** pose(i) returns channel values for wedge i; each wedge rotates about its own centroid */
  apply(pose: (i: number) => WedgePose, glowBase = 0.55) {
    const { n, inner, outer } = this.o; const step = (Math.PI * 2) / n; const rm = (inner + outer) / 2;
    const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
    const qx = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);
    const qUp = new THREE.Quaternion(), qLand = new THREE.Quaternion(), qFlat = new THREE.Quaternion(), qa = new THREE.Quaternion();
    const pUp = new THREE.Vector3(), pLand = new THREE.Vector3(), pFlat = new THREE.Vector3(), pos = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const p = pose(i); const w = this.wedges[i]; const m = this.mats[i]; const R = this.rnd[i];
      const th = Math.PI / 2 - i * step; const a = p.appear ?? 1; const c = p.consumed ?? 0; const hl = p.lift ?? 0; const f = p.fall ?? 0; const rs = p.rest ?? 0;
      const tha = th + (1 - a) * 1.6; const rr = rm * (0.35 + 0.65 * a);
      qUp.setFromAxisAngle(Z, tha);
      pUp.set(Math.cos(tha) * rr, Math.sin(tha) * rr, -c * 0.3 + hl * 1.5 - (1 - a) * 0.8);
      const sc = Math.max(0.0001, a * (1 + hl * 0.22));
      qa.copy(qUp); pos.copy(pUp);
      if (f > 0 || rs > 0) {
        const g = f * f;
        qLand.copy(qx).multiply(new THREE.Quaternion().setFromAxisAngle(Z, R.rz * 2.4));
        pLand.set(Math.cos(th) * rm * 0.9 + R.dx * 0.55, this.floorLocal + 0.12, R.dz * 0.55 - Math.sin(th) * rm * 0.3);
        const k = smooth(Math.min(1, f * 1.0));
        qa.copy(qUp).slerp(qLand, Math.min(1, g * 1.6));
        pos.copy(pUp); pos.x = lerp(pUp.x, pLand.x, k); pos.z = lerp(pUp.z, pLand.z, k); pos.y = lerp(pUp.y, pLand.y, g);
        if (rs > 0) {
          qFlat.copy(qx).multiply(new THREE.Quaternion().setFromAxisAngle(Z, th));
          pFlat.set(Math.cos(th) * rm, this.floorLocal + 0.13, -Math.sin(th) * rm);
          const kk = smooth(rs); qa.slerp(qFlat, kk); pos.lerp(pFlat, kk);
        }
      }
      w.quaternion.copy(qa); w.position.copy(pos); w.scale.setScalar(sc);
      const dimO = p.dimOthers ?? 0; const glow = p.glow ?? 1;
      const lit = (1 - c * 0.92) * glow * (1 - dimO * 0.65) + hl * 1.2;
      m.emissiveIntensity = glowBase * Math.max(0.05, lit);
      m.opacity = (p.op ?? 1) * Math.min(1, a * 1.5);
      w.visible = m.opacity > 0.01 && a > 0.001;
    }
  }
}
export const ease = { easeOutBack, easeOutCubic, easeOutExpo, inv, lerp, smooth, C, FONT_MONO };
