import React from "react";
import { W, H, C, FONT_MONO, clamp, easeOutExpo, smooth } from "../kit/theme";
import { sampleCam, CamKey } from "../kit/Camera";
import { useT } from "../kit/time";

export type V = [number, number, number];
export const RED = "#ff5d6c";
export const GOLD = "#f2c36b";
export const PURPLE = "#ae9de9";

export const useCam = (keys: CamKey[]) => {
  const t = useT();
  return { rx: sampleCam(keys, t, "rx"), ry: sampleCam(keys, t, "ry") };
};

/** Straight 3D ribbon (two crossed quads) from a to b, optionally only the sub-range [p0,p1]. */
export const Seg: React.FC<{ a: V; b: V; p0?: number; p1?: number; th?: number; color: string; opacity?: number; glow?: number }> = ({ a, b, p0 = 0, p1 = 1, th = 5, color, opacity = 1, glow = 0 }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const L = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz);
  const len = (p1 - p0) * L;
  if (len < 1 || opacity < 0.01) return null;
  const yaw = (Math.atan2(-dz, dx) * 180) / Math.PI, pitch = (Math.atan2(dy, h) * 180) / Math.PI;
  const st: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: len, height: th, marginTop: -th / 2, background: color, borderRadius: th, opacity, transformOrigin: "0 50%", boxShadow: glow ? `0 0 ${glow}px ${color}` : undefined };
  return (
    <div style={{ position: "absolute", left: W / 2, top: H / 2, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translate3d(${a[0] + dx * p0}px, ${a[1] + dy * p0}px, ${a[2] + dz * p0}px) rotateY(${yaw}deg) rotateZ(${pitch}deg)` }}>
      <div style={st} />
      <div style={{ ...st, transform: "rotateX(90deg)" }} />
    </div>
  );
};

/** Camera-facing element at world position p. */
export const Bill: React.FC<{ p: V; cam: { rx: number; ry: number }; scale?: number; opacity?: number; children: React.ReactNode }> = ({ p, cam, scale = 1, opacity = 1, children }) => {
  if (opacity < 0.004) return null;
  return (
    <div style={{ position: "absolute", left: W / 2, top: H / 2, width: 0, height: 0, opacity, transformStyle: "preserve-3d", transform: `translate3d(${p[0]}px, ${p[1]}px, ${p[2]}px) rotateY(${cam.ry}deg) rotateX(${cam.rx}deg) scale(${scale})` }}>
      <div style={{ position: "absolute", left: 0, top: 0, transform: "translate(-50%, -50%)", whiteSpace: "nowrap" }}>{children}</div>
    </div>
  );
};

const hex2 = (a: number) => Math.round(clamp(a) * 255).toString(16).padStart(2, "0");

export const Node: React.FC<{ size: number; color?: string; a?: number; label?: string; fs?: number }> = ({ size, color = PURPLE, a = 0, label, fs }) => (
  <div style={{ width: size, height: size, borderRadius: size, background: `radial-gradient(circle at 34% 28%, #ffffff${hex2(0.75 * a + 0.25)}, ${color} 48%, #1d1b30 108%)`, border: `2px solid ${color}`, boxShadow: `0 0 ${14 + 70 * a}px ${color}${hex2(0.25 + 0.6 * a)}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: fs ?? size * 0.4, color: "#14131c" }}>{label}</div>
);

const LAYERS = [
  { z: 380, ys: [-160, 0, 160], xs: [-50, 50, -50] },
  { z: 0, ys: [-240, -80, 80, 240], xs: [-60, 60, -60, 60] },
  { z: -380, ys: [0], xs: [0] },
];
export const nodePos = (l: number, i: number, oy: number): V => [LAYERS[l].xs[i] * 1.25, LAYERS[l].ys[i] * 1.2 + oy, LAYERS[l].z * 1.15];

/** The 3-4-1 network in 3D. f = forward wavefront (0 input … 2 output), b = backward wavefront (0 output … 2 input). */
export const Network: React.FC<{ cam: { rx: number; ry: number }; oy: number; reveal: (l: number, i: number) => number; edgeReveal: number; f?: number; b?: number; nudge?: number; labels?: (l: number, i: number) => string | undefined; outLabel?: string }> = ({ cam, oy, reveal, edgeReveal, f = -9, b = -9, nudge = 0, labels }) => {
  const edges: { a: V; b: V; k: number; id: number }[] = [];
  let id = 0;
  for (let l = 0; l < 2; l++) for (let i = 0; i < LAYERS[l].ys.length; i++) for (let j = 0; j < LAYERS[l + 1].ys.length; j++) edges.push({ a: nodePos(l, i, oy), b: nodePos(l + 1, j, oy), k: l, id: id++ });
  return (
    <>
      {edges.map((ed) => {
        const er = clamp(edgeReveal * 1.4 - ed.k * 0.35);
        const p = clamp(f - ed.k);
        const q = clamp(b - (1 - ed.k));
        const lit = clamp(b - (1 - ed.k) + 0.0001) > 0 && b > -5 ? Math.min(1, q * 2) * (1 - nudge * 0.6) : 0;
        const nth = 5 + 5 * nudge * Math.sin(ed.id * 1.7);
        return (
          <React.Fragment key={ed.id}>
            <Seg a={ed.a} b={ed.b} p1={easeOutExpo(er)} th={4} color="#c0bbff" opacity={0.38} />
            {lit > 0.01 && <Seg a={ed.a} b={ed.b} th={5} color={RED} opacity={0.55 * lit} glow={10} />}
            {nudge > 0.02 && <Seg a={ed.a} b={ed.b} th={Math.abs(nth)} color={GOLD} opacity={0.75 * nudge} glow={14} />}
            {p > 0.001 && p < 0.999 && <Seg a={ed.a} b={ed.b} p0={Math.max(0, p - 0.2)} p1={p} th={9} color="#f7f2e4" glow={22} opacity={0.95} />}
            {q > 0.001 && q < 0.999 && <Seg a={ed.a} b={ed.b} p0={1 - q} p1={Math.min(1, 1 - q + 0.2)} th={9} color={RED} glow={22} opacity={0.95} />}
          </React.Fragment>
        );
      })}
      {LAYERS.map((L, l) =>
        L.ys.map((_, i) => {
          const r = reveal(l, i);
          const act = Math.max(clamp(1 - Math.abs(f - l) / 0.6), 0);
          const back = clamp(1 - Math.abs(b - (2 - l)) / 0.6);
          const s = l === 2 ? 128 : l === 0 ? 100 : 112;
          return (
            <Bill key={`${l}-${i}`} p={nodePos(l, i, oy)} cam={cam} opacity={smooth(clamp(r * 2))} scale={0.4 + 0.6 * r}>
              <Node size={s} a={Math.max(act, back)} color={back > act ? RED : l === 2 ? GOLD : PURPLE} label={labels?.(l, i)} />
            </Bill>
          );
        }),
      )}
    </>
  );
};
export { C };
