import React from "react";
import { W, H, clamp, easeInOutCubic, mulberry32 } from "./theme";
import { useT } from "./time";

export type CamKey = { t: number; x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; fov?: number };

const val = (k: CamKey, f: keyof CamKey) => (k[f] as number | undefined) ?? 0;

/** Catmull-Rom-ish smooth interpolation through keys (tangents from neighbours); eases to rest at the ends. */
export function sampleCam(keys: CamKey[], t: number, f: keyof CamKey): number {
  if (t <= keys[0].t) return val(keys[0], f);
  const last = keys[keys.length - 1];
  if (t >= last.t) return val(last, f);
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const h = k2.t - k1.t;
  const u = (t - k1.t) / h;
  const m1 = i === 0 ? 0 : ((val(k2, f) - val(k0, f)) / (k2.t - k0.t)) * h;
  const m2 = i + 1 === keys.length - 1 ? 0 : ((val(k3, f) - val(k1, f)) / (k3.t - k1.t)) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * val(k1, f) + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * val(k2, f) + (u3 - u2) * m2;
}

/**
 * 3D world seen through a CSS-perspective camera. Place children with <Plane>. Camera sits at (x,y,z) looking down -z;
 * rx/ry/rz are degrees. Keys are smoothed with a Catmull-Rom spline so moves accelerate and decelerate naturally.
 */
export const World: React.FC<{ keys: CamKey[]; perspective?: number; children: React.ReactNode; style?: React.CSSProperties; originY?: number }> = ({ keys, perspective = 1500, children, style, originY = 50 }) => {
  const t = useT();
  const s = (f: keyof CamKey) => sampleCam(keys, t, f);
  const tr = `rotateZ(${-s("rz")}deg) rotateX(${-s("rx")}deg) rotateY(${-s("ry")}deg) translate3d(${-s("x")}px, ${-s("y")}px, ${-s("z")}px)`;
  return (
    <div style={{ position: "absolute", inset: 0, perspective, perspectiveOrigin: `50% ${originY}%`, ...style }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformStyle: "preserve-3d", transform: tr, transformOrigin: "50% 50%" }}>{children}</div>
    </div>
  );
};

/** A flat element positioned in the 3D world, centred on (x,y) from the middle of the frame at depth z. */
export const Plane: React.FC<{
  x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number;
  w?: number; h?: number; opacity?: number; scale?: number;
  children?: React.ReactNode; style?: React.CSSProperties;
}> = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, w, h, opacity = 1, scale = 1, children, style }) => {
  if (opacity < 0.003) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: W / 2,
        top: H / 2,
        width: 0,
        height: 0,
        opacity,
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`,
        transformStyle: "preserve-3d",
      }}
    >
      {/* the anchor is the centre of this box, whatever its size */}
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transform: "translate(-50%, -50%)", ...style }}>{children}</div>
    </div>
  );
};

export { easeInOutCubic, clamp };

/** Standard layout offset: the camera sits 90px above centre so diagrams occupy the middle-lower safe zone under the headline. */
export const BASE_Y = -90;

/** A gentle push-in + sway for a scene spanning [a,b] seconds (global time). `dir` alternates the sway side. */
export function driftKeys(a: number, b: number, dir: 1 | -1 = 1, push = 160): CamKey[] {
  const m = (a + b) / 2;
  return [
    { t: a, x: -30 * dir, y: 14 + BASE_Y, z: -push * 0.4, ry: 3.2 * dir, rx: 1.6 },
    { t: m, x: 10 * dir, y: -6 + BASE_Y, z: 0, ry: -1 * dir, rx: -0.6 },
    { t: b, x: 36 * dir, y: -14 + BASE_Y, z: push, ry: -3.6 * dir, rx: -1.8 },
  ];
}

/** Ghost glyphs floating at depth for parallax. Place inside <World>. Deterministic. */
export const Floaters: React.FC<{ chars: string; count?: number; seed?: number; color?: string; zMin?: number; zMax?: number; spread?: number; size?: number; font?: string }> = ({ chars, count = 16, seed = 1, color = "#c0bbff", zMin = -1500, zMax = -250, spread = 1.0, size = 120, font = '"SF Mono", ui-monospace, Menlo, monospace' }) => {
  const t = useT();
  const items = React.useMemo(() => {
    const r = mulberry32(seed * 31 + 5);
    return Array.from({ length: count }, (_, i) => ({ ch: chars[Math.floor(r() * chars.length)], x: (r() - 0.5) * 1700 * spread, y: (r() - 0.5) * 2100 * spread, z: zMin + r() * (zMax - zMin), s: size * (0.6 + r() * 0.9), rz: (r() - 0.5) * 40, ph: r() * 6.28, sp: 0.25 + r() * 0.5 }));
  }, [chars, count, seed, zMin, zMax, spread, size]);
  return (
    <>
      {items.map((it, i) => {
        const depth = (it.z - zMin) / (zMax - zMin);
        return (
          <Plane key={i} x={it.x + Math.sin(t * it.sp + it.ph) * 26} y={it.y + Math.cos(t * it.sp * 0.8 + it.ph) * 34} z={it.z} rz={it.rz + Math.sin(t * 0.3 + it.ph) * 6} opacity={0.05 + depth * 0.16}>
            <div style={{ fontFamily: font, fontWeight: 800, fontSize: it.s, color, filter: depth < 0.4 ? "blur(3px)" : undefined, whiteSpace: "nowrap" }}>{it.ch}</div>
          </Plane>
        );
      })}
    </>
  );
};
