import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, lerp, easeOutExpo, easeInOutCubic, smooth, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, BASE_Y, type CamKey } from "../kit/Camera";
import { Kinetic, Fade } from "../kit/Text";
import { Chip, bobY } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import { Beam3D } from "./d01-What-Is-DevFoundy.parts";
import meta from "./d04-How-AI-Learns.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const AI = SCHOOL.ai;
const RED = "#ff5d6c";
const PRESERVE: React.CSSProperties = { transformStyle: "preserve-3d" };
const head = (top = SAFE.top - 20): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top });
const mono = (size: number, color: string, w = 700): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: w, fontSize: size, color, whiteSpace: "nowrap" });

/* ---------- real data + real gradient descent ---------- */
const PTS = (() => {
  const r = mulberry32(404);
  return Array.from({ length: 16 }, () => {
    const X = (r() - 0.5) * 1.9;
    return { X, Y: -0.8 * X + 0.05 + (r() - 0.5) * 0.5, z: (r() - 0.5) * 300 };
  });
})();
const lossOf = (w: number, b: number) => PTS.reduce((s, p) => s + (b + w * p.X - p.Y) ** 2, 0) / PTS.length;
const PATH = (() => {
  let w = 0.05, b = 0.0;
  const out: { w: number; b: number; L: number }[] = [];
  for (let i = 0; i <= 150; i++) {
    out.push({ w, b, L: lossOf(w, b) });
    const gw = (2 / PTS.length) * PTS.reduce((s, p) => s + (b + w * p.X - p.Y) * p.X, 0);
    const gb = (2 / PTS.length) * PTS.reduce((s, p) => s + (b + w * p.X - p.Y), 0);
    w -= 0.07 * gw; b -= 0.07 * gb;
  }
  return out;
})();
const L0 = PATH[0].L;
const at = (idx: number) => {
  const i = clamp(idx, 0, 150), a = Math.floor(i), f = i - a;
  const p = PATH[a], q = PATH[Math.min(150, a + 1)];
  return { w: lerp(p.w, q.w, f), b: lerp(p.b, q.b, f), L: lerp(p.L, q.L, f) };
};
const SX = 380, SY = 300;

/* ---------- scatter in 3D ---------- */
const Scatter: React.FC<{ w: number; b: number; k?: number; sticks?: number; line?: number; labels?: boolean }> = ({ w, b, k = 1, sticks = 0, line = 0, labels }) => {
  const t = useT();
  const ang = (Math.atan2(-w * SY, SX) * 180) / Math.PI; // screen y down
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, ...PRESERVE }}>
      {/* axes */}
      <div style={{ position: "absolute", left: -SX - 40, top: SY + 40, width: 2 * SX + 80, height: 3, background: "rgba(192,187,255,0.35)", opacity: k }} />
      <div style={{ position: "absolute", left: -SX - 40, top: -SY - 40, width: 3, height: 2 * SY + 80, background: "rgba(192,187,255,0.35)", opacity: k }} />
      <div style={{ position: "absolute", left: -SX - 40, top: SY + 60, ...mono(30, "#9d98a4", 600), opacity: k }}>weight →</div>
      <div style={{ position: "absolute", left: -SX - 40, top: -SY - 96, ...mono(30, "#9d98a4", 600), opacity: k }}>↑ fuel economy</div>
      {/* sticks */}
      {PTS.map((p, i) => {
        const pred = b + w * p.X;
        const y1 = -p.Y * SY, y2 = -pred * SY;
        const kk = easeOutExpo(clamp(sticks * 1.6 - i * 0.04));
        const top = Math.min(y1, y2), h = Math.abs(y2 - y1) * kk;
        const start = y1 < y2 ? top : y1 - h;
        return <div key={"s" + i} style={{ position: "absolute", left: p.X * SX - 2, top: start, width: 4, height: h, background: RED, opacity: 0.85 * Math.min(1, sticks * 3), transform: `translateZ(${p.z}px)`, borderRadius: 2, boxShadow: `0 0 12px ${RED}88` }} />;
      })}
      {/* line */}
      <div style={{ position: "absolute", left: -SX * 1.15, top: -b * SY - 3.5, width: SX * 2.3, height: 7, borderRadius: 4, background: `linear-gradient(90deg, transparent, ${C.orange} 12%, ${C.orange} 88%, transparent)`, opacity: smooth(clamp(line)), boxShadow: `0 0 26px ${C.orange}99`, transformOrigin: "50% 50%", transform: `rotate(${ang}deg) scaleX(${0.3 + 0.7 * easeOutExpo(clamp(line))})` }} />
      {/* points */}
      {PTS.map((p, i) => {
        const kk = e(k * 3.2, i * 0.12, 0.7);
        const sz = 34 + (p.z + 150) / 300 * 12;
        return (
          <div key={i} style={{ position: "absolute", left: p.X * SX - sz / 2, top: -p.Y * SY - sz / 2 + bobY(t, i, 3) * 0.3, width: sz, height: sz, borderRadius: "50%", opacity: smooth(clamp(kk * 2)), background: `radial-gradient(circle at 35% 30%, #fff 0%, ${AI} 35%, #6a5bb8 100%)`, boxShadow: `0 0 30px ${AI}99`, transform: `translateZ(${p.z + (1 - kk) * -700}px)` }} />
        );
      })}
      {labels && [0, 5, 11].map((i) => (
        <div key={"l" + i} style={{ position: "absolute", left: PTS[i].X * SX + 30, top: -PTS[i].Y * SY - 62, ...mono(28, C.cream, 600), transform: `translateZ(${PTS[i].z}px)`, background: "rgba(13,12,17,0.6)", padding: "2px 10px", borderRadius: 8 }}>label</div>
      ))}
    </div>
  );
};

const Meter: React.FC<{ L: number; k?: number }> = ({ L, k = 1 }) => {
  const frac = clamp(L / L0);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: k }}>
      <div style={mono(34, "#c0bbff", 700)}>loss</div>
      <div style={{ width: 70, height: 360, borderRadius: 18, background: "rgba(255,255,255,0.07)", border: "1.5px solid rgba(255,255,255,0.18)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${frac * 100}%`, background: `linear-gradient(0deg, ${AI}, ${RED})` }} />
      </div>
      <div style={mono(46, C.cream, 800)}>{L.toFixed(2)}</div>
    </div>
  );
};

/* ---------- scenes ---------- */
const Hook: React.FC = () => {
  const t = useT();
  const keys: CamKey[] = [
    { t: 0, x: 220, y: BASE_Y + 40, z: 100, ry: 38, rx: 6 },
    { t: 1.6, x: 0, y: BASE_Y, z: -140, ry: 6, rx: 0 },
    { t: 3, x: -120, y: BASE_Y - 20, z: -260, ry: -14, rx: -2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="●○" seed={41} count={16} color={AI} />
      <Plane x={0} y={60} style={PRESERVE} scale={0.95}><Scatter w={0} b={0} k={t / 2.4} /></Plane>
    </World>
  );
};

const Examples: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 3, x: -260, y: BASE_Y + 20, z: -60, ry: -34, rx: 4 },
    { t: 6, x: 60, y: BASE_Y - 10, z: -220, ry: 4, rx: -2 },
    { t: 9, x: 260, y: BASE_Y - 20, z: -120, ry: 30, rx: 2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="●" seed={42} count={14} color={AI} />
      <Plane x={0} y={20} style={PRESERVE} scale={1.12}><Scatter w={0} b={0} labels={lt > 2} /></Plane>
      <Plane x={0} y={470} opacity={e(lt, 2.2, 0.6)}><Chip text="illustrative data" color="#9d98a4" size={32} /></Plane>
    </World>
  );
};

const Model: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const s = at(0);
  const keys: CamKey[] = [
    { t: 9, x: 200, y: BASE_Y + 40, z: 40, ry: 22, rx: 3 },
    { t: 12, x: -30, y: BASE_Y + 20, z: -80, ry: -4, rx: -1 },
    { t: 15, x: -160, y: BASE_Y + 10, z: -20, ry: -20, rx: 2 },
  ];
  const dial = (label: string, val: number, k: number, x: number) => {
    const ang = -120 + (val + 1) * 120; // near zero: needle mid
    return (
      <Plane x={x} y={400} z={(1 - k) * -300} opacity={smooth(clamp(k * 2))}>
        <div style={{ width: 230, textAlign: "center" }}>
          <svg width={200} height={130} viewBox="0 0 200 130" style={{ overflow: "visible" }}>
            <path d="M20 110 A80 80 0 0 1 180 110" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={14} strokeLinecap="round" />
            <path d="M20 110 A80 80 0 0 1 100 30" fill="none" stroke={AI} strokeWidth={14} strokeLinecap="round" opacity={0.0} />
            <g transform={`rotate(${ang / 2.2} 100 110)`}><line x1={100} y1={110} x2={100} y2={42} stroke={C.orange} strokeWidth={8} strokeLinecap="round" /></g>
            <circle cx={100} cy={110} r={12} fill={C.cream} />
          </svg>
          <div style={mono(34, "#c0bbff", 700)}>{label}</div>
          <div style={mono(44, C.cream, 800)}>{val.toFixed(2)}</div>
        </div>
      </Plane>
    );
  };
  return (
    <World keys={keys}>
      <Floaters chars="●" seed={43} count={12} color={AI} />
      <Plane x={0} y={-130} style={PRESERVE} scale={0.82}><Scatter w={s.w} b={s.b} line={e(lt, 0.5, 1.0)} /></Plane>
      <Plane x={0} y={215} opacity={e(lt, 2.0, 0.6)} z={(1 - e(lt, 2.0, 0.6)) * -200}>
        <div style={mono(46, C.cream, 700)}>y′ = <span style={{ color: C.orange }}>b</span> + <span style={{ color: C.orange }}>w</span>₁x₁</div>
      </Plane>
      {dial("weight", s.w, e(lt, 3.0, 0.7), -170)}
      {dial("bias", s.b, e(lt, 3.5, 0.7), 170)}
      {t < 0 && null}
    </World>
  );
};

const LossScene: React.FC = () => {
  const { lt } = useScene();
  const s = at(0);
  const keys: CamKey[] = [
    { t: 15, x: -180, y: BASE_Y + 20, z: -40, ry: -24, rx: 3 },
    { t: 18, x: 20, y: BASE_Y, z: -160, ry: 2, rx: -2 },
    { t: 21, x: 200, y: BASE_Y + 10, z: -80, ry: 18, rx: 2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="●" seed={44} count={12} color={RED} />
      <Plane x={-40} y={-40} style={PRESERVE} scale={0.8}><Scatter w={s.w} b={s.b} line={1} sticks={clamp((lt - 0.6) / 2.2)} /></Plane>
      <Plane x={410} y={-10} z={60} opacity={e(lt, 1.8, 0.6)}><Meter L={s.L * clamp((lt - 0.6) / 2.4)} k={1} /></Plane>
      <Plane x={0} y={350} opacity={e(lt, 3.0, 0.6)}>
        <div style={mono(40, "#d8d3de", 600)}>bigger sticks → <span style={{ color: RED }}>higher loss</span></div>
      </Plane>
    </World>
  );
};

/* loss-surface bowl in manual 3D */
const WR = [-1.9, 0.5], BR = [-0.8, 0.8];
const LMAX = lossOf(WR[0], BR[1]);
const project = (x: number, y: number, z: number, ay: number, ax: number) => {
  const ca = Math.cos(ay), sa = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
  const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
  const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
  const f = 1500 / (1500 + z2 + 420);
  return [x1 * f, y2 * f, z2] as const;
};
const surf = (wi: number, bi: number) => {
  const w = lerp(WR[0], WR[1], wi), b = lerp(BR[0], BR[1], bi);
  return { X: (wi - 0.5) * 700, Z: (bi - 0.5) * 700, Y: 300 - (lossOf(w, b) / LMAX) * 520 * 1.0 * 0.9 - 0 };
};
const Bowl: React.FC<{ idx: number; ay: number; ax: number; k: number }> = ({ idx, ay, ax, k }) => {
  const n = 18;
  const rows: string[] = [], cols: string[] = [];
  const P = (wi: number, bi: number) => { const s = surf(wi, bi); const p = project(s.X, -(s.Y - 300) - 0, s.Z, ay, ax); return p; };
  for (let a = 0; a <= n; a++) {
    let r = "", c = "";
    for (let q = 0; q <= n; q++) {
      const p1 = P(a / n, q / n), p2 = P(q / n, a / n);
      r += `${q ? "L" : "M"}${p1[0].toFixed(1)} ${(-p1[1]).toFixed(1)}`;
      c += `${q ? "L" : "M"}${p2[0].toFixed(1)} ${(-p2[1]).toFixed(1)}`;
    }
    rows.push(r); cols.push(c);
  }
  const cur = at(idx);
  const toU = (w: number, b: number) => [(w - WR[0]) / (WR[1] - WR[0]), (b - BR[0]) / (BR[1] - BR[0])];
  let trail = "";
  for (let i = 0; i <= Math.floor(idx); i++) {
    const [wu, bu] = toU(PATH[i].w, PATH[i].b); const p = P(wu, bu); trail += `${i ? "L" : "M"}${p[0].toFixed(1)} ${(-p[1] - 14).toFixed(1)}`;
  }
  const [cu, cv] = toU(cur.w, cur.b); const bp = P(cu, cv);
  return (
    <svg width={900} height={640} viewBox="-450 -320 900 640" style={{ overflow: "visible", opacity: k }}>
      {rows.map((d, i) => <path key={"r" + i} d={d} fill="none" stroke={AI} strokeOpacity={0.5} strokeWidth={2} />)}
      {cols.map((d, i) => <path key={"c" + i} d={d} fill="none" stroke="#8e92ff" strokeOpacity={0.35} strokeWidth={2} />)}
      <path d={trail} fill="none" stroke={C.orangeSoft} strokeWidth={5} strokeLinecap="round" />
      <circle cx={bp[0]} cy={-bp[1] - 26} r={26} fill={C.orange} stroke="#fff" strokeWidth={3} />
      <circle cx={bp[0]} cy={-bp[1] - 26} r={46} fill={C.orange} opacity={0.22} />
    </svg>
  );
};

const Downhill: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const p = easeInOutCubic(clamp((lt - 1.0) / 6.2));
  const idx = Math.floor(p * 70 * 2) / 2 + 0; // small visible steps
  const s = at(idx);
  const keys: CamKey[] = [
    { t: 21, x: 0, y: BASE_Y, z: 150, ry: 0, rx: 4 },
    { t: 25, x: 40, y: BASE_Y - 10, z: -100, ry: 8, rx: 0 },
    { t: 29, x: -30, y: BASE_Y - 20, z: -180, ry: -6, rx: 3 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="●" seed={45} count={10} color={AI} />
      <Plane x={0} y={-40} scale={1.0} style={PRESERVE} z={(1 - e(lt, 0.1, 0.9)) * -500} opacity={smooth(clamp(e(lt, 0.1, 0.9) * 2))}>
        <Bowl idx={idx} ay={0.55 + t * 0.07 - 0.1} ax={0.5} k={1} />
      </Plane>
      <Plane x={-50} y={380} style={PRESERVE} scale={0.66}><Scatter w={s.w} b={s.b} line={1} sticks={1} /></Plane>
      <Plane x={410} y={370} scale={0.66} z={40}><Meter L={s.L} /></Plane>
    </World>
  );
};

const Curve: React.FC = () => {
  const { lt } = useScene();
  const p = clamp((lt - 0.5) / 4.0);
  const idx = Math.floor(easeInOutCubic(p) * 150);
  const Wd = 760, Hd = 440;
  let d = "";
  for (let i = 0; i <= idx; i++) d += `${i ? "L" : "M"}${(i / 150) * Wd} ${Hd - (PATH[i].L / L0) * (Hd - 20)}`;
  const cur = PATH[idx];
  const done = e(lt, 4.6, 0.6);
  const keys: CamKey[] = [
    { t: 29, x: 150, y: BASE_Y + 20, z: 60, ry: 20, rx: 3 },
    { t: 32.5, x: -20, y: BASE_Y, z: -140, ry: 0, rx: -1 },
    { t: 36, x: -150, y: BASE_Y + 10, z: -60, ry: -18, rx: 2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="●" seed={46} count={10} color={AI} />
      <Plane x={0} y={20} z={(1 - e(lt, 0.1, 0.8)) * -400} opacity={smooth(clamp(e(lt, 0.1, 0.8) * 2))} ry={(1 - e(lt, 0.1, 0.8)) * 30}>
        <div style={{ position: "relative", width: Wd + 80, height: Hd + 100, padding: 40, boxSizing: "border-box", borderRadius: 30, background: "linear-gradient(160deg, #201f27, #15141b)", border: "1.5px solid rgba(192,187,255,0.2)", boxShadow: "0 40px 90px rgba(0,0,0,0.55)" }}>
          <div style={{ position: "absolute", left: 40, top: 8, ...mono(30, "#9d98a4", 600) }}>loss</div>
          <div style={{ position: "absolute", right: 40, bottom: 6, ...mono(30, "#9d98a4", 600) }}>step →</div>
          <svg width={Wd} height={Hd + 30} style={{ position: "absolute", left: 40, top: 40, overflow: "visible" }}>
            <line x1={0} y1={Hd} x2={Wd} y2={Hd} stroke="rgba(255,255,255,0.25)" strokeWidth={2} />
            <path d={d} fill="none" stroke={C.orange} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={(idx / 150) * Wd} cy={Hd - (cur.L / L0) * (Hd - 20)} r={14} fill={C.cream} />
          </svg>
        </div>
      </Plane>
      <Plane x={-250} y={380} opacity={e(lt, 0.8, 0.6)}><div style={mono(52, C.cream, 800)}>step {idx}</div></Plane>
      <Plane x={230} y={380} opacity={done} z={(1 - done) * -200}>
        <div style={{ padding: "12px 32px", borderRadius: 999, background: `${SCHOOL.programming}22`, border: `2px solid ${SCHOOL.programming}`, ...mono(44, SCHOOL.programming, 800) }}>converged</div>
      </Plane>
      <Plane x={0} y={480} opacity={e(lt, 1.0, 0.6)}><Chip text="illustrative" color="#9d98a4" size={30} /></Plane>
    </World>
  );
};

const LAYERS = [3, 5, 5, 2];
const Network: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const nodes = LAYERS.map((n, li) => Array.from({ length: n }, (_, i) => ({ x: li * 250 - 375, y: (i - (n - 1) / 2) * 150 - 140, z: (li % 2 ? 60 : -60) + (i % 2) * 40 })));
  const keys: CamKey[] = [
    { t: 36, x: 0, y: BASE_Y, z: -200, ry: 6, rx: 0 },
    { t: 37.5, x: 0, y: BASE_Y, z: -120, ry: -6, rx: 2 },
    { t: 39, x: 0, y: BASE_Y - 10, z: -40, ry: -14, rx: 3 },
  ];
  const lineK = 1 - e(lt, 0.3, 0.9);
  const bp = (t - 37.3) % 1.4; // backward pulse
  const beams: React.ReactNode[] = [];
  for (let li = 0; li < LAYERS.length - 1; li++)
    nodes[li].forEach((a, i) => nodes[li + 1].forEach((b, j) => {
      const k = e(lt, 0.5 + li * 0.25, 0.7);
      const pulse = lt > 1.4 ? clamp(1 - Math.abs(bp / 1.4 - (LAYERS.length - 2 - li) / (LAYERS.length - 1) - 0.1) * 5) : 0;
      beams.push(<Beam3D key={`${li}-${i}-${j}`} a={[a.x, a.y, a.z]} b={[b.x, b.y, b.z]} p={k} color={pulse > 0.2 ? C.orange : AI} width={pulse > 0.2 ? 5 : 2} o={0.3 + pulse * 0.6} />);
    }));
  return (
    <World keys={keys}>
      <Floaters chars="●" seed={47} count={10} color={AI} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, ...PRESERVE }}>
        {beams}
        {nodes.map((layer, li) => layer.map((n, i) => {
          const k = e(lt, 0.3 + li * 0.25 + i * 0.05, 0.7);
          return <Plane key={`${li}-${i}`} x={n.x} y={n.y} z={n.z} opacity={smooth(clamp(k * 2))} scale={0.4 + 0.6 * k}><div style={{ width: 54, height: 54, borderRadius: "50%", background: `radial-gradient(circle at 35% 30%, #fff, ${AI} 40%, #6a5bb8)`, boxShadow: `0 0 30px ${AI}aa` }} /></Plane>;
        }))}
      </div>
      <Plane x={0} y={-140} opacity={lineK}><div style={{ width: 760, height: 7, background: C.orange, borderRadius: 4, transform: `scaleX(${lineK})`, boxShadow: `0 0 26px ${C.orange}` }} /></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} brandUntil={0.1}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"How does a model\nlearn from *examples?*"} at={0.15} out={2.9} size={92} accent={AI} style={head(SAFE.top - 30)} />
    </Scene>
    <Scene a={3} b={9}>
      <Kinetic text={"Start with *examples*"} at={3.2} out={8.6} size={92} accent={AI} style={head()} />
      <Examples />
    </Scene>
    <Scene a={9} b={15}>
      <Kinetic text={"A model =\n*adjustable* numbers"} at={9.2} out={14.6} size={88} accent={AI} style={head()} />
      <Model />
    </Scene>
    <Scene a={15} b={21}>
      <Kinetic text={"Loss =\n*how wrong*"} at={15.2} out={20.6} size={92} accent={AI} style={head()} />
      <LossScene />
    </Scene>
    <Scene a={21} b={29}>
      <Kinetic text={"Nudge the numbers\n*downhill*"} at={21.2} out={28.6} size={90} accent={AI} style={head()} />
      <Downhill />
    </Scene>
    <Scene a={29} b={36}>
      <Kinetic text={"Repeat until it\nstops *improving*"} at={29.2} out={35.6} size={88} accent={AI} style={head()} />
      <Curve />
    </Scene>
    <Scene a={36} b={39}>
      <Kinetic text={"Bigger models,\n*same idea*"} at={36.2} out={38.7} size={92} accent={AI} style={head()} />
      <Network />
      <Fade at={37.0} out={38.8} style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 38, color: "#e8e3ea", textShadow: "0 2px 18px #0d0c11" }}>Backpropagation computes the nudges</Fade>
    </Scene>
    <Scene a={39} b={42} exit={0.01}>
      <EndCard at={39.1} tagline={"Start with *Introduction to*\n*Artificial Intelligence*"} url />
    </Scene>
  </VideoFrame>
);
