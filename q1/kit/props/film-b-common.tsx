import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF } from "../../../components/brand/tokens";
import { easeOutCubic, inv } from "../../../components/core/math";
import type { CamKey } from "../../../components/core/camera";

/** Canvas texture helper (sRGB). */
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!; draw(c, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export type LabelOpts = { color?: string; font?: string; weight?: number; pad?: number; px?: number; bg?: string; radius?: number; glow?: string; align?: "center" | "left" };

/** Flat text plane (unlit) of world height `h`. Width follows the text. */
export function label(text: string, h: number, o: LabelOpts = {}) {
  const px = o.px ?? 128, pad = o.pad ?? px * 0.25, fam = o.font ?? FONT_SANS, wt = o.weight ?? 800;
  const m = document.createElement("canvas").getContext("2d")!; m.font = `${wt} ${px}px ${fam}`;
  const tw = Math.ceil(m.measureText(text).width); const W = tw + pad * 2, H = Math.ceil(px * 1.3) + pad * 0.6;
  const tex = canvasTex(W, H, (c, w, hh) => {
    if (o.bg) { c.fillStyle = o.bg; c.beginPath(); c.roundRect(0, 0, w, hh, o.radius ?? hh * 0.22); c.fill(); }
    c.font = `${wt} ${px}px ${fam}`; c.textBaseline = "middle"; c.textAlign = "center";
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = px * 0.35; }
    c.fillStyle = o.color ?? C.cream; c.fillText(text, w / 2, hh / 2 + px * 0.04);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((W / H) * h, h), mat);
  return mesh;
}

/** Large inside-out gradient dome. stops: [0..1 top->bottom, hex]. */
export function backdrop(stops: [number, string][], radius = 90) {
  const tex = canvasTex(8, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([p, col]) => g.addColorStop(p, col)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, toneMapped: false }));
  m.renderOrder = -10; return m;
}

/** Soft contact-shadow blob lying on y=0 plane (parent positions it). */
export function blobShadow(w: number, d: number, opacity = 0.5) {
  const tex = canvasTex(128, 128, (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.005; return m;
}

/** Multiply opacity of every material below `obj` by k; hides when ~0 (avoids depth-write notches). */
export function fade(obj: THREE.Object3D, k: number) {
  obj.visible = k > 0.003;
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh; const mat = mesh.material as THREE.Material | THREE.Material[] | undefined; if (!mat) return;
    (Array.isArray(mat) ? mat : [mat]).forEach((mm) => { if (mm.userData.b0 === undefined) mm.userData.b0 = mm.opacity; mm.opacity = mm.userData.b0 * k; });
  });
}

/** Camera key orbiting centre c: az/el radians, d distance. frac = where (0..1 from top) the centre should sit in a portrait frame. */
export function orb(c: [number, number, number], d: number, az: number, el: number, o: { t: number; fov?: number; frac?: number; v?: number; roll?: number; ly?: number }): CamKey {
  const fov = o.fov ?? 32; const frac = o.frac ?? 0.4;
  const off = (0.5 - frac) * 2 * d * Math.tan((fov * Math.PI) / 360);
  return { t: o.t, p: [c[0] + d * Math.sin(az) * Math.cos(el), c[1] + d * Math.sin(el), c[2] + d * Math.cos(az) * Math.cos(el)], l: [c[0], c[1] - off + (o.ly ?? 0), c[2]], fov, v: o.v, roll: o.roll };
}

/** Kinetic typography block. *word* is accented. \n splits lines. Pure function of t. Portrait 1080 wide, auto-fit to 6-94%. */
export function kin(t: number, text: string, a: number, b: number, o: { top?: number; size?: number; accent?: string; color?: string; font?: "sans" | "mono" | "serif"; key?: string; w?: number; shadow?: string; align?: "center" | "left" | "right"; maxW?: number } = {}) {
  if (t < a - 0.01 || t > b + 0.01) return null;
  const lines = text.split("\n");
  const plain = (s: string) => s.replace(/\*/g, "");
  const maxChars = Math.max(...lines.map((l) => plain(l).length));
  const fam = o.font === "mono" ? FONT_MONO : o.font === "serif" ? FONT_SERIF : FONT_SANS;
  const cw = o.font === "mono" ? 0.62 : o.font === "serif" ? 0.56 : 0.64;
  const size = Math.min(o.size ?? 124, (o.maxW ?? 930) / (maxChars * cw));
  const out = inv(b - 0.3, b, t); let wi = 0;
  return (
    <div key={o.key ?? text} style={{ position: "absolute", left: 0, right: 0, top: o.top ?? 190, textAlign: o.align ?? "center", fontFamily: fam, fontWeight: o.font === "mono" ? 700 : 900, fontSize: size, lineHeight: 1.04, letterSpacing: -size * 0.02, textTransform: "uppercase", pointerEvents: "none", paddingLeft: o.align === "left" ? 70 : 0, paddingRight: o.align === "right" ? 70 : 0 }}>
      {lines.map((ln, li) => (
        <div key={li}>
          {ln.split(" ").map((wd, i) => {
            const acc = /^\*.*\*[^\w]?$/.test(wd); const k = easeOutCubic(inv(a + 0.07 * wi, a + 0.07 * wi + 0.4, t)); wi++;
            return <span key={i} style={{ display: "inline-block", marginRight: "0.26em", color: acc ? o.accent ?? C.orange : o.color ?? C.cream, opacity: k * (1 - out), transform: `translateY(${(1 - k) * 46 - out * 16}px) scale(${0.94 + 0.06 * k})`, textShadow: o.shadow ?? "0 6px 34px rgba(0,0,0,.65), 0 1px 3px rgba(0,0,0,.7)" }}>{plain(wd)}</span>;
          })}
        </div>
      ))}
    </div>
  );
}
