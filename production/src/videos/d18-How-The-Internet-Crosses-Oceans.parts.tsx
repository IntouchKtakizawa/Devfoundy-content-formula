import React from "react";

type P = [number, number];
/** Very coarse continent outlines (lon, lat). Used only to build a dotted globe/map; not geographically exact. */
const POLYS: P[][] = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 70], [-62, 60], [-55, 50], [-67, 44], [-76, 35], [-81, 25], [-97, 26], [-105, 20], [-95, 16], [-83, 9], [-80, 8], [-92, 15], [-105, 22], [-115, 30], [-124, 40], [-125, 49], [-135, 58], [-150, 60], [-165, 62]],
  [[-80, 9], [-62, 11], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-66, -46], [-70, -54], [-74, -48], [-72, -30], [-71, -18], [-81, -6], [-80, 2]],
  [[-10, 36], [-9, 43], [-2, 48], [4, 52], [8, 56], [10, 60], [22, 70], [30, 70], [40, 66], [40, 55], [30, 45], [28, 41], [22, 37], [12, 38], [5, 43], [-5, 36]],
  [[-17, 21], [-10, 32], [10, 37], [32, 31], [43, 12], [51, 12], [40, -5], [40, -16], [33, -27], [20, -35], [12, -18], [9, -1], [9, 4], [-8, 4], [-17, 13]],
  [[40, 66], [60, 70], [100, 76], [140, 72], [170, 66], [160, 55], [142, 46], [130, 35], [122, 30], [122, 20], [108, 10], [100, 2], [98, 16], [88, 22], [78, 8], [72, 20], [58, 24], [50, 28], [35, 32], [28, 41], [40, 55]],
  [[114, -22], [130, -12], [142, -11], [153, -26], [147, -38], [135, -35], [116, -35]],
];
const inPoly = (x: number, y: number, poly: P[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
export const LAND: P[] = (() => {
  const out: P[] = [];
  for (let lat = -58; lat <= 78; lat += 4) for (let lon = -170; lon <= 175; lon += 4) if (POLYS.some((p) => inPoly(lon, lat, p))) out.push([lon, lat]);
  return out;
})();

export const CITY: Record<string, P> = {
  ny: [-74, 40.7], lon: [-0.1, 51.5], mia: [-80, 25.8], for: [-38.5, -3.7], lis: [-9, 38.7], lag: [3.4, 6.5], cpt: [18.4, -33.9], mar: [5.4, 43.3],
  mum: [72.8, 19], sin: [104, 1.3], tok: [140, 36], syd: [151, -33.9], la: [-118, 34], hon: [-157.8, 21.3], dub: [55.3, 25.2], hk: [114, 22.3], sao: [-46.6, -23.5], pty: [-79.5, 9],
};
export const ROUTES: [string, string][] = [["ny", "lon"], ["mia", "for"], ["lis", "for"], ["lon", "lag"], ["lag", "cpt"], ["mar", "mum"], ["mum", "sin"], ["sin", "syd"], ["sin", "tok"], ["tok", "hon"], ["hon", "la"], ["sin", "hk"], ["dub", "mum"], ["ny", "lis"], ["mia", "pty"], ["sao", "lis"]];

const rad = (d: number) => (d * Math.PI) / 180;
const vec = (lon: number, lat: number): [number, number, number] => [Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat)), Math.cos(rad(lat)) * Math.cos(rad(lon))];
/** Great-circle point (unit vector) between two lon/lat positions. */
export function slerp(a: P, b: P, s: number): [number, number, number] {
  const A = vec(a[0], a[1]), B = vec(b[0], b[1]);
  const d = Math.min(1, Math.max(-1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
  const om = Math.acos(d) || 1e-6;
  const k1 = Math.sin((1 - s) * om) / Math.sin(om), k2 = Math.sin(s * om) / Math.sin(om);
  return [A[0] * k1 + B[0] * k2, A[1] * k1 + B[1] * k2, A[2] * k1 + B[2] * k2];
}

/** Orthographic dotted globe. `prog[i]` = draw progress 0..1 of ROUTES[i]; pulse phase animates a light along drawn arcs. */
export const Globe: React.FC<{ R: number; lon0: number; lat0?: number; prog: number[]; t: number; routes?: [string, string][] }> = ({ R, lon0, lat0 = 16, prog, t, routes = ROUTES }) => {
  const S = R * 2 + 140, c = S / 2;
  const p0 = rad(lat0), l0 = rad(lon0);
  // rotate vector (unit, world) into view: yaw by -lon0 about y, pitch by lat0 about x
  const view = (v: [number, number, number]) => {
    const x1 = v[0] * Math.cos(l0) - v[2] * Math.sin(l0);
    const z1 = v[0] * Math.sin(l0) + v[2] * Math.cos(l0);
    const y2 = v[1] * Math.cos(p0) - z1 * Math.sin(p0);
    const z2 = v[1] * Math.sin(p0) + z1 * Math.cos(p0);
    return { x: x1, y: y2, z: z2 };
  };
  const dots = LAND.map(([lo, la], i) => {
    const v = view(vec(lo, la));
    if (v.z < 0.04) return null;
    return <circle key={i} cx={c + v.x * R} cy={c - v.y * R} r={2.4 + v.z * 2} fill="#c0d6f5" opacity={0.25 + 0.6 * v.z} />;
  });
  const arcs = routes.map(([a, b], i) => {
    const p = prog[i] ?? 0;
    if (p <= 0) return null;
    const N = 48;
    let d = "";
    let pen = false;
    let last: { x: number; y: number } | null = null;
    for (let k = 0; k <= N * p; k++) {
      const s = k / N;
      const u = slerp(CITY[a], CITY[b], s);
      const lift = 1 + 0.07 * Math.sin(Math.PI * s);
      const v = view([u[0] * lift, u[1] * lift, u[2] * lift]);
      const vis = view(u).z > 0.03;
      if (!vis) { pen = false; continue; }
      d += `${pen ? "L" : "M"}${(c + v.x * R).toFixed(1)} ${(c - v.y * R).toFixed(1)} `;
      pen = true;
      last = { x: c + v.x * R, y: c - v.y * R };
    }
    if (!d) return null;
    const hot = p < 1;
    return (
      <g key={i}>
        <path d={d} fill="none" stroke="#fb633e" strokeOpacity={0.22} strokeWidth={9} strokeLinecap="round" />
        <path d={d} fill="none" stroke="#ffb482" strokeWidth={3.4} strokeLinecap="round" />
        {hot && last && <circle cx={last.x} cy={last.y} r={8} fill="#f7f2e4" />}
      </g>
    );
  });
  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="gl-g" cx="38%" cy="32%" r="75%"><stop offset="0%" stopColor="#1d3d63" /><stop offset="60%" stopColor="#0d1f38" /><stop offset="100%" stopColor="#070d18" /></radialGradient>
        <radialGradient id="gl-h" cx="50%" cy="50%" r="50%"><stop offset="86%" stopColor="#8fb7ef" stopOpacity="0" /><stop offset="100%" stopColor="#8fb7ef" stopOpacity="0.35" /></radialGradient>
      </defs>
      <circle cx={c} cy={c} r={R + 40} fill="url(#gl-h)" />
      <circle cx={c} cy={c} r={R} fill="url(#gl-g)" stroke="#8fb7ef55" strokeWidth={2} />
      {dots}
      {arcs}
      <circle cx={c} cy={c} r={R} fill="none" stroke="#c0bbff" strokeOpacity={0.12 + 0.05 * Math.sin(t)} strokeWidth={1.5} />
    </svg>
  );
};

/** Flat dotted map (equirectangular, lat -58..78) with arcs. w px wide. */
export const FlatMap: React.FC<{ w: number; prog: number[]; routes?: [string, string][] }> = ({ w, prog, routes = ROUTES }) => {
  const sx = w / 350, h = 136 * sx;
  const X = (lo: number) => (lo + 172) * sx, Y = (la: number) => (78 - la) * sx;
  return (
    <svg width={w} height={h + 20} viewBox={`0 -10 ${w} ${h + 20}`} style={{ overflow: "visible" }}>
      {LAND.map(([lo, la], i) => <circle key={i} cx={X(lo)} cy={Y(la)} r={sx * 1.35} fill="#c0d6f5" opacity={0.42} />)}
      {routes.map(([a, b], i) => {
        const p = prog[i] ?? 0;
        if (p <= 0) return null;
        const x1 = X(CITY[a][0]), y1 = Y(CITY[a][1]), x2 = X(CITY[b][0]), y2 = Y(CITY[b][1]);
        const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.hypot(x2 - x1, y2 - y1) * 0.22;
        const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
        return (
          <g key={i}>
            <path d={d} pathLength={1} fill="none" stroke="#fb633e" strokeOpacity={0.25} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${p} 2`} />
            <path d={d} pathLength={1} fill="none" stroke="#ffb482" strokeWidth={3.5} strokeLinecap="round" strokeDasharray={`${p} 2`} />
          </g>
        );
      })}
    </svg>
  );
};

export const SatelliteIcon: React.FC<{ size?: number; color?: string }> = ({ size = 90, color = "#c0bbff" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round">
    <rect x="40" y="40" width="20" height="20" rx="3" transform="rotate(45 50 50)" fill={color} fillOpacity={0.3} />
    <rect x="6" y="34" width="26" height="14" transform="rotate(45 19 41)" />
    <rect x="68" y="52" width="26" height="14" transform="rotate(45 81 59)" />
    <path d="M30 78 q20 14 40 0" strokeLinecap="round" />
  </svg>
);

/** Underwater scene: light shafts, haze, scrolling seabed with a winding cable and light pulses racing along it. */
export const Seabed: React.FC<{ t: number; horizon?: number; speed?: number; amp?: number; pulseSpeed?: number; seedPhase?: number; cableOpacity?: number }> = ({ t, horizon = 820, speed = 520, amp = 190, pulseSpeed = 1400, seedPhase = 0, cableOpacity = 1 }) => {
  const W3 = 3240, LEN = 6400, per = 2 * Math.PI * 230;
  const shift = (t * speed) % per;
  const ripple = 150;
  const pts: string[] = [];
  for (let y = LEN + per; y >= -per; y -= 40) pts.push(`${(W3 / 2 + amp * Math.sin(y / 230 + seedPhase)).toFixed(1)},${y}`);
  const d = "M" + pts.join(" L");
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "linear-gradient(180deg, #04101c 0%, #0a2742 46%, #0b1a2c 100%)" }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ position: "absolute", left: 120 + i * 220 + Math.sin(t * 0.4 + i * 1.7) * 40, top: -160, width: 150 + i * 14, height: 1500, transform: `rotate(${14 - i * 5 + Math.sin(t * 0.3 + i) * 3}deg)`, transformOrigin: "50% 0%", background: "linear-gradient(180deg, rgba(143,183,239,0.20), rgba(143,183,239,0))", filter: "blur(10px)", opacity: 0.55 }} />
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: horizon - 330, height: 520, background: "radial-gradient(ellipse 70% 50% at 50% 60%, rgba(100,160,230,0.35), transparent 70%)" }} />
      <div style={{ position: "absolute", left: -W3 / 2 + 540, width: W3, top: horizon, height: 1920 - horizon + 40, perspective: 760, perspectiveOrigin: "50% 0%", overflow: "hidden", maskImage: "linear-gradient(180deg, transparent 0%, #000 22%)", WebkitMaskImage: "linear-gradient(180deg, transparent 0%, #000 22%)" }}>
        <div style={{ position: "absolute", left: 0, width: W3, top: 0, height: LEN, transformOrigin: "50% 0%", transform: "rotateX(80deg)", background: `repeating-linear-gradient(0deg, rgba(190,220,255,0.16) 0 6px, transparent 5px ${ripple}px), radial-gradient(ellipse 30% 100% at 50% 0%, #2a5b8a 0%, transparent 100%), linear-gradient(90deg, #0d2038, #17314e 50%, #0d2038)`, backgroundPosition: `0 ${shift % ripple}px, 0 0`, backgroundSize: `100% ${ripple}px, 100% 100%` }}>
          <svg width={W3} height={LEN} style={{ position: "absolute", left: 0, top: 0, opacity: cableOpacity }}>
            <g transform={`translate(0 ${shift})`}>
              <path d={d} fill="none" stroke="#02060c" strokeWidth={46} strokeLinejoin="round" opacity={0.55} />
              <path d={d} fill="none" stroke="#2c3646" strokeWidth={30} strokeLinejoin="round" />
              <path d={d} fill="none" stroke="#56647a" strokeWidth={6} strokeLinejoin="round" transform="translate(-6 0)" />
              <path d={d} fill="none" stroke="#fb633e" strokeOpacity={0.35} strokeWidth={46} strokeLinecap="round" strokeDasharray="110 520" strokeDashoffset={-t * pulseSpeed} />
              <path d={d} fill="none" stroke="#ffe3c4" strokeWidth={16} strokeLinecap="round" strokeDasharray="110 520" strokeDashoffset={-t * pulseSpeed} />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
