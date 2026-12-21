import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";
import { easeOutBack, easeOutCubic, inv, lerp, win } from "../../../components/core/math";
import type { FormatInfo, Timeline } from "../types";
import { glow } from "../stage";

export const lc = (hex: string) => new THREE.Color(hex);

/** Vertical gradient dome. stops: [y01 (0 = bottom, 1 = top), hex][] */
export function backdrop(stops: [number, string][], radius = 280) {
  const geo = new THREE.SphereGeometry(radius, 40, 28);
  const pos = geo.attributes.position; const cols = new Float32Array(pos.count * 3);
  const cs = stops.map(([y, h]) => [y, lc(h)] as [number, THREE.Color]);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = (pos.getY(i) / radius + 1) / 2;
    let k = 0; while (k < cs.length - 2 && y > cs[k + 1][0]) k++;
    const u = Math.min(1, Math.max(0, (y - cs[k][0]) / (cs[k + 1][0] - cs[k][0])));
    tmp.copy(cs[k][1]).lerp(cs[k + 1][1], u * u * (3 - 2 * u));
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  m.renderOrder = -10; m.frustumCulled = false; return m;
}

/** Per-shot fog + clear colour. Call apply() from the shot's update (group.parent is the Scene while active). */
export function sceneFog(g: THREE.Object3D, hex: string, density: number) {
  const fog = new THREE.FogExp2(hex, density); const bg = new THREE.Color(hex);
  return () => { const sc = g.parent as THREE.Scene | null; if (sc && (sc as any).isScene) { sc.fog = fog; sc.background = bg; } };
}

/** Additive glow sprite that ignores fog. */
export function halo(hex: string, size: number, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: lc(hex), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); return s;
}

/** Crisp text on a transparent plane. h = world height of the plane. */
export function textPlane(text: string, o: { h: number; color?: string; weight?: number; mono?: boolean; bg?: string; bgAlpha?: number; border?: string; padX?: number; letter?: number } ) {
  const fs = 120; const font = `${o.weight ?? 800} ${fs}px ${o.mono ? FONT_MONO : FONT_SANS}`;
  const probe = document.createElement("canvas").getContext("2d")!; probe.font = font;
  const tw = Math.ceil(probe.measureText(text).width) + (text.length - 1) * (o.letter ?? 0);
  const padX = o.padX ?? 40; const W = tw + padX * 2, H = 190;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  if (o.bg) {
    c.globalAlpha = o.bgAlpha ?? 1; c.fillStyle = o.bg; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 34); c.fill(); c.globalAlpha = 1;
    if (o.border) { c.strokeStyle = o.border; c.lineWidth = 6; c.stroke(); }
  }
  c.font = font; c.fillStyle = o.color ?? C.cream; c.textBaseline = "middle"; c.textAlign = "center";
  if (o.letter) { (c as any).letterSpacing = `${o.letter}px`; }
  c.fillText(text, W / 2, H / 2 + 6);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.h * (W / H), o.h), mat);
  return { mesh, mat, width: o.h * (W / H), setOpacity: (a: number) => { mat.opacity = a; mesh.visible = a > 0.01; } };
}

/** Instanced cylinder polylines (cables, ropes). `lines` polylines of `n` segments each; call setLine per frame then commit(). */
export function chains(lines: number, n: number, r: number, mat: THREE.Material) {
  const geo = new THREE.CylinderGeometry(r, r, 1, 6, 1);
  const im = new THREE.InstancedMesh(geo, mat, lines * n); im.frustumCulled = false;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), sc = new THREE.Vector3(), M = new THREE.Matrix4(), d = new THREE.Vector3();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const setLine = (li: number, fn: (u: number) => [number, number, number], vis = 1) => {
    const cnt = Math.max(0, Math.min(n, Math.round(n * vis)));
    for (let i = 0; i < n; i++) {
      const id = li * n + i;
      if (i >= cnt) { im.setMatrixAt(id, zero); continue; }
      a.set(...fn(i / n)); b.set(...fn((i + 1) / n)); d.copy(b).sub(a); const len = d.length();
      if (len < 1e-6) { im.setMatrixAt(id, zero); continue; }
      mid.copy(a).add(b).multiplyScalar(0.5); q.setFromUnitVectors(up, d.normalize()); sc.set(1, len * 1.05, 1); M.compose(mid, q, sc); im.setMatrixAt(id, M);
    }
  };
  const commit = () => { im.instanceMatrix.needsUpdate = true; };
  return { mesh: im, setLine, commit };
}

/** Jittered rock mass: a cluster of faceted boulders filling a box. */
export function rockCluster(seedRand: () => number, box: [number, number, number], center: [number, number, number], count: number, hexes: string[]) {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const geo = new THREE.IcosahedronGeometry(1, 1); const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const j = 0.78 + seedRand() * 0.44; p.setXYZ(k, p.getX(k) * j, p.getY(k) * j, p.getZ(k) * j); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: lc(hexes[Math.floor(seedRand() * hexes.length)]), roughness: 0.92, metalness: 0.05, flatShading: true }));
    const s = 0.5 + seedRand() * 0.5;
    m.scale.set(box[0] * s * 0.5, box[1] * s * 0.5, box[2] * s * 0.5);
    m.position.set(center[0] + (seedRand() - 0.5) * box[0], center[1] + (seedRand() - 0.5) * box[1], center[2] + (seedRand() - 0.5) * box[2]);
    m.rotation.set(seedRand() * 3, seedRand() * 3, seedRand() * 3); g.add(m);
  }
  return g;
}

export type KW = { text: string; s: number; e: number; sub?: string; color?: string; size?: number; y?: number };

/** Kinetic keyword overlay: one big word at a time, springy in, quick out. All pure functions of t. */
export function keywords(t: number, items: KW[], fmt: FormatInfo, accent: string) {
  return <>{items.map((it, i) => {
    const a = it.s - 0.06, b = it.e + 0.28; const k = win(t, a, a + 0.22, b - 0.18, b); if (k <= 0) return null;
    const p = easeOutBack(inv(a, a + 0.34, t), 2.2); const fs = (it.size ?? (fmt.portrait ? 150 : 110));
    const top = it.y ?? (fmt.portrait ? 170 : 90);
    const bar = easeOutCubic(inv(a + 0.05, a + 0.5, t));
    return (
      <div key={i} style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", opacity: k, transform: `translateY(${(1 - p) * 46}px) scale(${0.86 + 0.14 * p})`, transformOrigin: "50% 60%" }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: fs, letterSpacing: -fs * 0.035, lineHeight: 1, color: it.color ?? C.cream, textShadow: "0 8px 40px rgba(0,0,0,.65), 0 0 60px rgba(0,0,0,.35)" }}>{it.text}<span style={{ color: accent }}>.</span></div>
        <div style={{ margin: "14px auto 0", height: 8, width: `${Math.min(46, 8 + it.text.length * 3.2) * bar}%`, borderRadius: 8, background: accent, boxShadow: `0 0 28px ${accent}` }} />
        {it.sub ? <div style={{ marginTop: 16, fontFamily: FONT_MONO, fontWeight: 600, fontSize: fs * 0.2, letterSpacing: 4, color: accent, opacity: bar, textTransform: "uppercase" }}>{it.sub}</div> : null}
      </div>
    );
  })}</>;
}

/** word window helper: start/end of a phrase with small padding */
export function phrase(T: Timeline, needle: string, nth = 0, padS = 0, padE = 0.1) {
  const f = T.find(needle, nth); return { s: f.s + padS, e: f.e + padE };
}

export { lerp };
