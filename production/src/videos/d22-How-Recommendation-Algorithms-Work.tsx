import React from "react";
import { C, FONT_MONO, FONT_SANS, SCHOOL, SAFE, clamp, easeOutExpo, easeOutBack, easeInOutCubic, smooth, mulberry32, lerp } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, sampleCam, type CamKey } from "../kit/Camera";
import { Kinetic, Fade } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d22-How-Recommendation-Algorithms-Work.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const ACC = "#8e92ff";
const PAL = [ACC, SCHOOL.ai, SCHOOL.programming, SCHOOL.cs, SCHOOL.creative, SCHOOL.professional, SCHOOL.education];
const BY = -90;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const Shade: React.FC = () => <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 640, background: "linear-gradient(to bottom, rgba(13,12,17,0.86) 0%, rgba(13,12,17,0.6) 55%, transparent 100%)", pointerEvents: "none" }} />;
const head: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };

/** A content card: coloured artwork block + two "text" bars. */
const Card: React.FC<{ w?: number; h?: number; col: string; kind?: number; glow?: number; edge?: string; dim?: number }> = ({ w = 150, h = 210, col, kind = 0, glow = 0, edge, dim = 0 }) => (
  <div style={{ width: w, height: h, borderRadius: w * 0.14, background: `linear-gradient(165deg, ${col}f2 0%, ${col}66 62%, #1b1a22 100%)`, border: `${edge ? 4 : 1.5}px solid ${edge ?? "rgba(255,255,255,0.22)"}`, boxShadow: `0 ${h * 0.12}px ${h * 0.3}px rgba(0,0,0,0.5), 0 0 ${glow * w * 0.6}px ${edge ?? col}${glow > 0 ? "aa" : "00"}`, position: "relative", overflow: "hidden", opacity: 1 - dim * 0.7 }}>
    <svg width={w} height={h * 0.62} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0 }}>
      {kind % 3 === 0 && <circle cx="50" cy="52" r="26" fill="rgba(255,255,255,0.35)" />}
      {kind % 3 === 1 && <polygon points="50,24 78,76 22,76" fill="rgba(255,255,255,0.35)" />}
      {kind % 3 === 2 && <rect x="26" y="28" width="48" height="48" rx="10" fill="rgba(255,255,255,0.35)" />}
    </svg>
    <div style={{ position: "absolute", left: w * 0.1, bottom: h * 0.17, width: w * 0.62, height: h * 0.05, borderRadius: 99, background: "rgba(13,12,17,0.6)" }} />
    <div style={{ position: "absolute", left: w * 0.1, bottom: h * 0.08, width: w * 0.4, height: h * 0.04, borderRadius: 99, background: "rgba(13,12,17,0.4)" }} />
  </div>
);

/** Deterministic card field in depth. */
type FC = { x: number; y: number; z: number; col: string; kind: number; rz: number; ph: number };
const field = (n: number, seed: number, zMin: number, zMax: number): FC[] => {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: (r() - 0.5) * 2300, y: (r() - 0.5) * 2500, z: zMin + r() * (zMax - zMin), col: PAL[Math.floor(r() * PAL.length)], kind: Math.floor(r() * 3), rz: (r() - 0.5) * 24, ph: r() * 6.28 }));
};
const FIELD = field(230, 22, -3800, -150);
const fog = (camZ: number, z: number) => {
  const d = 1500 + camZ - z;
  return smooth(clamp((d - 380) / 500)) * (1 - smooth(clamp((d - 3000) / 1700)));
};

const Wall: React.FC<{ keys: CamKey[]; fade?: number; gone?: (i: number) => { dy: number; o: number } | null }> = ({ keys, fade = 1, gone }) => {
  const t = useT();
  const cz = sampleCam(keys, t, "z");
  return (
    <>
      {FIELD.map((c, i) => {
        const g = gone ? gone(i) : null;
        const o = fog(cz, c.z) * fade * (g ? g.o : 1);
        if (o < 0.01) return null;
        return (
          <Plane key={i} x={c.x + Math.sin(t * 0.4 + c.ph) * 14} y={c.y + Math.cos(t * 0.5 + c.ph) * 18 + (g ? g.dy : 0)} z={c.z} rz={c.rz + (g ? g.dy * 0.03 : 0)} opacity={o * 0.9}>
            <Card col={c.col} kind={c.kind} />
          </Plane>
        );
      })}
    </>
  );
};

const User: React.FC<{ at: number; y: number; scale?: number }> = ({ at, y, scale = 1 }) => {
  const t = useT();
  const k = e(t, at, 0.8);
  return (
    <div style={{ position: "absolute", left: 540 - 90, top: y, width: 180, height: 180, opacity: k, transform: `scale(${(0.6 + 0.4 * k) * scale})` }}>
      {[0, 1].map((i) => {
        const p = ((t * 0.6 + i * 0.5) % 1);
        return <div key={i} style={{ position: "absolute", inset: -p * 70, borderRadius: 999, border: `3px solid ${ACC}`, opacity: (1 - p) * 0.5 }} />;
      })}
      <div style={{ position: "absolute", inset: 0, borderRadius: 999, background: "linear-gradient(160deg,#2a2940,#15141f)", border: `3px solid ${ACC}`, boxShadow: `0 20px 60px rgba(0,0,0,0.6), 0 0 50px ${ACC}55` }}>
        <svg viewBox="0 0 100 100" width={180} height={180}>
          <circle cx="50" cy="38" r="15" fill={C.cream} />
          <path d="M22 80 a28 24 0 0 1 56 0 Z" fill={C.cream} />
        </svg>
      </div>
    </div>
  );
};

/* ───────── 0–3 hook ───────── */
const HOOK_KEYS: CamKey[] = [{ t: 0, z: 200, y: BY, ry: 7, rx: 2 }, { t: 1.5, z: -350, y: BY, ry: 1, rx: 0 }, { t: 3, z: -900, y: BY, ry: -5, rx: -2 }];
const Hook: React.FC = () => (
  <World keys={HOOK_KEYS}>
    <Wall keys={HOOK_KEYS} />
  </World>
);

/* ───────── 3–7 huge catalogue ───────── */
const S1_KEYS: CamKey[] = [{ t: 3, z: -900, y: BY, ry: -5, rx: -2 }, { t: 5, z: -1150, y: BY, ry: 4, rx: 1 }, { t: 7, z: -1500, y: BY, ry: 10, rx: 0 }];
const Catalogue: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  return (
    <>
      <World keys={S1_KEYS}>
        <Wall keys={S1_KEYS} />
      </World>
      <User at={3.5} y={1130} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center", opacity: e(lt, 1.2), transform: `translateY(${(1 - e(lt, 1.2)) * 30}px)` }}>
        <Chip text="huge catalogue" color={C.cream} size={44} bg="rgba(13,12,17,0.7)" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1060 + 0 * t, textAlign: "center", opacity: 0 }} />
    </>
  );
};

/* ───────── 7–11 candidate generation (funnel) ───────── */
const S2_KEYS: CamKey[] = [{ t: 7, z: -1500, y: BY, ry: 10, rx: 0 }, { t: 9, z: -1300, y: BY, ry: 0, rx: 4 }, { t: 11, z: -700, y: BY - 20, ry: -6, rx: 2 }];
const KEEP = 12;
const CL = Array.from({ length: KEEP }, (_, i) => ({ x: ((i % 4) - 1.5) * 205, y: (Math.floor(i / 4) - 1) * 265 + 20 }));
const KEPT = (() => {
  // choose the 12 field cards nearest the screen centre (so shortlisted ones are visible when the wall is thick)
  return FIELD.map((c, i) => ({ i, d: Math.abs(c.x) * 0.9 + Math.abs(c.y + 100) * 0.8 + Math.abs(c.z + 1900) * 0.15 })).sort((a, b) => a.d - b.d).slice(0, KEEP).map((o) => o.i);
})();
const Funnel: React.FC = () => {
  const t = useT();
  const { lt } = useScene();
  const sweep = easeInOutCubic(clamp((t - 7.5) / 2.2));
  const ringZ = lerp(-300, -3200, sweep);
  const move = easeInOutCubic(clamp((t - 9.7) / 1.1));
  const gone = (i: number) => {
    const k = KEPT.indexOf(i);
    const c = FIELD[i];
    if (k >= 0) return null;
    const passed = clamp((t - 7.5 - ((-300 - c.z) / 2900) * 2.2 * 0.9) / 0.9);
    const p = easeInOutCubic(passed);
    return { dy: p * 1100, o: 1 - smooth(clamp(p * 1.4)) };
  };
  return (
    <World keys={S2_KEYS}>
      <Wall keys={S2_KEYS} gone={gone} />
      {/* kept cards glow and fly to the cluster */}
      {KEPT.map((fi, k) => {
        const c = FIELD[fi];
        const lit = smooth(clamp((t - 7.5 - ((-300 - c.z) / 2900) * 1.98) / 0.4));
        const x = lerp(c.x, CL[k].x, move), y = lerp(c.y, CL[k].y, move), z = lerp(c.z, -640, move);
        return (
          <Plane key={fi} x={x} y={y} z={z} rz={lerp(c.rz, 0, move)} opacity={Math.max(fog(sampleCam(S2_KEYS, t, "z"), c.z), move)}>
            <Card col={c.col} kind={c.kind} glow={lit} edge={lit > 0.3 ? C.orangeSoft : undefined} />
          </Plane>
        );
      })}
      {/* funnel rings sweeping away from the viewer */}
      {sweep < 1 && sweep > 0 &&
        [0, 1, 2, 3, 4].map((i) => (
          <Plane key={i} x={0} y={-60} z={ringZ + i * 150} opacity={(1 - i * 0.18) * smooth(clamp(sweep * 6)) * (1 - smooth(clamp((sweep - 0.85) / 0.15)))}>
            <div style={{ width: 1500 - i * 170, height: 1500 - i * 170, borderRadius: 999, border: `${6 - i}px solid ${C.orangeSoft}`, boxShadow: `0 0 60px ${C.orange}88, inset 0 0 60px ${C.orange}44` }} />
          </Plane>
        ))}
    </World>
  );
};
const Candidates: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const counter = Math.round(lerp(12000, 12, easeInOutCubic(clamp((t - 7.5) / 2.2))));
  return (
    <>
      <Funnel />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1290, display: "flex", justifyContent: "center", alignItems: "center", gap: 26, opacity: e(lt, 0.9) }}>
        <Chip text="1/3  candidate generation" color={C.orangeSoft} size={36} bg="rgba(13,12,17,0.75)" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1352, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 700, fontSize: 40, color: C.cream, opacity: e(lt, 1.2) * 0.85 }}>
        {counter.toLocaleString("en-US")} <span style={{ color: "#9d98a4", fontSize: 28 }}>cards left (illustrative)</span>
      </div>
    </>
  );
};

/* ───────── 11–17 similar items: content-based (3D feature space orbit) ───────── */
const S3_KEYS: CamKey[] = [
  { t: 11, z: 0, y: BY - 30, ry: -48, rx: 14 },
  { t: 14, z: 120, y: BY - 30, ry: 4, rx: -4 },
  { t: 17, z: 150, y: BY - 30, ry: 52, rx: 10 },
];
type Pt = { x: number; y: number; z: number; col: string; kind: number };
const POINTS: Pt[] = (() => {
  const r = mulberry32(2203);
  const centres = [{ x: -330, y: -80, z: 80, col: ACC }, { x: 400, y: 160, z: -280, col: SCHOOL.programming }, { x: 80, y: -310, z: -120, col: SCHOOL.creative }, { x: 170, y: 400, z: 300, col: SCHOOL.professional }];
  const out: Pt[] = [];
  centres.forEach((c, ci) => {
    const n = ci === 0 ? 7 : 5;
    for (let i = 0; i < n; i++) out.push({ x: c.x + (r() - 0.5) * 420, y: c.y + (r() - 0.5) * 340, z: c.z + (r() - 0.5) * 420, col: c.col, kind: ci });
  });
  return out;
})();
const LIKED = { x: -330, y: -80, z: 80 };
const NEIGH = POINTS.map((p, i) => ({ i, d: Math.hypot(p.x - LIKED.x, p.y - LIKED.y, p.z - LIKED.z) })).sort((a, b) => a.d - b.d).slice(0, 5).map((o) => o.i); // first is nearest (may be near the liked point)
const Bill: React.FC<{ x: number; y: number; z: number; opacity?: number; scale?: number; children: React.ReactNode }> = ({ x, y, z, opacity, scale, children }) => {
  const t = useT();
  return (
    <Plane x={x} y={y} z={z} ry={sampleCam(S3_KEYS, t, "ry")} rx={sampleCam(S3_KEYS, t, "rx")} opacity={opacity} scale={scale}>
      {children}
    </Plane>
  );
};
const Space: React.FC = () => {
  const t = useT();
  const { lt } = useScene();
  const R = easeInOutCubic(clamp((t - 13.6) / 1.6)) * 470;
  return (
    <World keys={S3_KEYS}>
      {/* axes */}
      <Plane x={0} y={0} z={0}><div style={{ width: 1100, height: 3, background: "rgba(192,187,255,0.35)" }} /></Plane>
      <Plane x={0} y={0} z={0}><div style={{ width: 3, height: 860, background: "rgba(192,187,255,0.35)" }} /></Plane>
      <Plane x={0} y={0} z={0} ry={90}><div style={{ width: 900, height: 3, background: "rgba(192,187,255,0.35)" }} /></Plane>
      <Bill x={640} y={36} z={0} opacity={e(lt, 0.8)}><span style={{ fontFamily: FONT_MONO, fontSize: 34, color: C.blueLight, whiteSpace: "nowrap" }}>genre →</span></Bill>
      <Bill x={110} y={-430} z={0} opacity={e(lt, 0.8)}><span style={{ fontFamily: FONT_MONO, fontSize: 34, color: C.blueLight, whiteSpace: "nowrap" }}>↑ topic</span></Bill>
      {POINTS.map((p, i) => {
        const k = e(lt, 0.3 + i * 0.07, 0.8);
        const isN = NEIGH.includes(i);
        const litK = isN ? smooth(clamp((R - Math.hypot(p.x - LIKED.x, p.y - LIKED.y, p.z - LIKED.z) + 40) / 60)) : 0;
        const dim = R > 20 && !isN ? smooth(clamp((t - 14.4) / 0.6)) * 0.85 : 0;
        return (
          <Bill key={i} x={p.x} y={p.y + (1 - k) * 120} z={p.z} opacity={smooth(clamp(k * 2))} scale={0.8 + 0.2 * k}>
            <Card w={150} h={210} col={p.col} kind={p.kind} glow={litK} edge={litK > 0.3 ? C.orange : undefined} dim={dim} />
          </Bill>
        );
      })}
      {/* the liked card */}
      <Bill x={LIKED.x} y={LIKED.y} z={LIKED.z} opacity={e(lt, 1.2)} scale={1.25 + 0.06 * Math.sin(t * 6)}>
        <Card w={150} h={210} col={ACC} kind={0} glow={1} edge={C.cream} />
        <div style={{ position: "absolute", right: -18, top: -18, width: 46, height: 46, borderRadius: 99, background: C.orange, display: "flex", alignItems: "center", justifyContent: "center", color: "#17161b", fontSize: 28, fontWeight: 800, fontFamily: FONT_SANS }}>♥</div>
      </Bill>
      {R > 4 && (
        <Bill x={LIKED.x} y={LIKED.y} z={LIKED.z} opacity={0.75 * (1 - smooth(clamp((t - 15.8) / 0.8)) * 0.5)}>
          <div style={{ width: R * 2, height: R * 2, marginLeft: 0, borderRadius: 999, border: `4px solid ${C.orangeSoft}`, boxShadow: `0 0 50px ${C.orange}77, inset 0 0 70px ${C.orange}33`, transform: "translate(0,0)", position: "absolute", left: -R, top: -R }} />
        </Bill>
      )}
    </World>
  );
};
const Items: React.FC = () => {
  const { lt } = useScene();
  return (
    <>
      <Space />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1400, display: "flex", justifyContent: "center", opacity: e(lt, 2.4), transform: `translateY(${(1 - e(lt, 2.4)) * 24}px)` }}>
        <Chip text="items like the ones you liked" color={C.orangeSoft} size={34} bg="rgba(13,12,17,0.78)" />
      </div>
    </>
  );
};

/* ───────── 17–23 similar people: collaborative filtering ───────── */
const S4_KEYS: CamKey[] = [
  { t: 17, x: -100, y: BY + 40, z: 80, ry: 20, rx: -12 },
  { t: 20, x: 40, y: BY - 10, z: -120, ry: -8, rx: -4 },
  { t: 23, x: 90, y: BY - 20, z: -300, ry: -14, rx: 3 },
];
const ROWS = [
  { n: "A", tag: "you", v: [1, 1, 1, 0, 0, 0] },
  { n: "B", tag: "", v: [1, 1, 1, 0, 1, 0] },
  { n: "C", tag: "", v: [0, 0, 1, 1, 0, 1] },
  { n: "D", tag: "", v: [0, 1, 0, 0, 0, 1] },
];
const CW = 128;
const Matrix: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const gx = (c: number) => (c - 2.5) * CW + 52;
  const gy = (r: number) => (r - 1.5) * CW - 60;
  const overlap = e(lt, 3.4, 0.7);
  const reco = e(lt, 4.1, 0.7);
  return (
    <World keys={S4_KEYS}>
      {/* column item cards */}
      {Array.from({ length: 6 }, (_, c) => {
        const k = e(lt, 0.3 + c * 0.09, 0.8);
        const hot = c === 4 ? reco : 0;
        return (
          <Plane key={c} x={gx(c)} y={gy(0) - CW - 36 + (1 - k) * -80} z={(1 - k) * -300} opacity={smooth(clamp(k * 2))}>
            <Card w={96} h={134} col={PAL[(c * 2 + 1) % PAL.length]} kind={c} glow={hot} edge={hot > 0.3 ? C.orangeSoft : undefined} />
          </Plane>
        );
      })}
      {ROWS.map((row, r) => {
        const k = e(lt, 0.4 + r * 0.12, 0.8);
        const isAB = r < 2;
        return (
          <React.Fragment key={r}>
            <Plane x={gx(-1) - 20} y={gy(r)} z={(1 - k) * -300} opacity={smooth(clamp(k * 2))} w={130}>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 56, color: r === 0 ? C.orangeSoft : C.cream, width: 130, textAlign: "center" }}>{row.n}</div>
            </Plane>
            {row.tag && (
              <Plane x={gx(-1) - 20} y={gy(r) + 52} z={(1 - k) * -300} opacity={k} w={130}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 26, color: C.orangeSoft, letterSpacing: "0.1em", width: 130, textAlign: "center" }}>you</div>
              </Plane>
            )}
            {row.v.map((v, c) => {
              const tt = 1.2 + r * 0.55 + c * 0.1 + (r >= 2 ? 0.9 : 0);
              const on = v === 1 ? e(lt, tt, 0.5) : 0;
              const shared = isAB && v === 1 && c < 3 ? overlap : 0;
              const recoCell = r === 0 && c === 4 ? reco : 0;
              return (
                <Plane key={c} x={gx(c)} y={gy(r)} z={on * 18 + shared * 24 + recoCell * 40} opacity={smooth(clamp(k * 2))}>
                  <div style={{ width: CW - 14, height: CW - 14, borderRadius: 22, background: recoCell > 0.2 ? `${C.orange}` : v ? `${PAL[(c * 2 + 1) % PAL.length]}${shared > 0.5 ? "ff" : "bb"}` : "rgba(255,255,255,0.06)", border: `2px solid ${shared > 0.5 ? C.cream : "rgba(255,255,255,0.14)"}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: recoCell > 0 ? `0 0 ${60 * recoCell}px ${C.orange}` : shared > 0.3 ? `0 0 34px ${PAL[(c * 2 + 1) % PAL.length]}88` : undefined, transform: `scale(${v ? 0.55 + 0.45 * on : 1})` }}>
                    {v === 1 && on > 0.1 && (
                      <svg width={54} height={54} viewBox="0 0 24 24"><path d="M4 12.5 L9.5 18 L20 6.5" fill="none" stroke="#14131a" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" /></svg>
                    )}
                    {r === 0 && c === 4 && recoCell > 0.1 && <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 56, color: "#14131a" }}>?</span>}
                  </div>
                </Plane>
              );
            })}
          </React.Fragment>
        );
      })}
      {/* bracket joining A and B */}
      <Plane x={gx(5) + 90} y={gy(0.5)} z={0} opacity={overlap * (1 - reco * 0.3)}>
        <div style={{ width: 34, height: CW + 30, borderRight: `5px solid ${C.cream}`, borderTop: `5px solid ${C.cream}`, borderBottom: `5px solid ${C.cream}`, borderRadius: "0 20px 20px 0", transform: "translate(-50%,-50%)" }} />
      </Plane>
      {void t}
    </World>
  );
};
const People: React.FC = () => {
  const { lt } = useScene();
  return (
    <>
      <Matrix />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1400, display: "flex", justifyContent: "center", opacity: e(lt, 3.3), transform: `translateY(${(1 - e(lt, 3.3)) * 24}px)` }}>
        <Chip text="people like you liked this" color={C.orangeSoft} size={36} bg="rgba(13,12,17,0.78)" />
      </div>
    </>
  );
};

/* ───────── 23–28 scoring ───────── */
const S5_KEYS: CamKey[] = [
  { t: 23, x: 0, y: BY - 40, z: -220, ry: -8, rx: 7 },
  { t: 25.5, x: 10, y: BY, z: -60, ry: 2, rx: 2 },
  { t: 28, x: 20, y: BY + 20, z: 80, ry: 8, rx: -2 },
];
const CANDS = [
  { s: 0.62, col: SCHOOL.programming, kind: 1 },
  { s: 0.91, col: ACC, kind: 0 },
  { s: 0.47, col: SCHOOL.creative, kind: 2 },
  { s: 0.84, col: SCHOOL.cs, kind: 1 },
  { s: 0.73, col: SCHOOL.professional, kind: 0 },
];
const ORDER = [1, 3, 4, 0, 2]; // sorted by score desc
const RH = 134;
const Scoring: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const sort = easeInOutCubic(clamp((lt - 3.0) / 1.1));
  return (
    <>
      <World keys={S5_KEYS}>
        {CANDS.map((c, i) => {
          const k = e(lt, 0.3 + i * 0.14, 0.8);
          const rank = ORDER.indexOf(i);
          const y = lerp((i - 2) * RH, (rank - 2) * RH, sort);
          const sc = clamp((lt - 1.4 - i * 0.18) / 0.9);
          const val = c.s * easeOutExpo(sc);
          const top = rank === 0 ? sort : 0;
          return (
            <Plane key={i} x={0} y={y - 40} z={(1 - k) * -500 + top * 40} ry={(1 - k) * 30} opacity={smooth(clamp(k * 2))} w={830} h={RH - 18}>
              <div style={{ width: "100%", height: "100%", borderRadius: 30, display: "flex", alignItems: "center", gap: 28, padding: "0 26px", background: "linear-gradient(160deg,#25242d,#17161d)", border: `2px solid ${top > 0.5 ? C.orangeSoft : "rgba(192,187,255,0.2)"}`, boxShadow: `0 24px 60px rgba(0,0,0,0.5)${top > 0.5 ? `, 0 0 50px ${C.orange}55` : ""}` }}>
                <Card w={74} h={104} col={c.col} kind={c.kind} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 14, width: "70%", borderRadius: 99, background: "rgba(247,242,228,0.55)", marginBottom: 14 }} />
                  <div style={{ height: 14, width: "45%", borderRadius: 99, background: "rgba(247,242,228,0.25)", marginBottom: 20 }} />
                  <div style={{ height: 12, borderRadius: 99, background: "rgba(255,255,255,0.08)", position: "relative" }}>
                    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${val * 100}%`, borderRadius: 99, background: c.col }} />
                  </div>
                </div>
                <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 68, color: top > 0.5 ? C.orangeSoft : C.cream, width: 170, textAlign: "right" }}>{val.toFixed(2)}</div>
              </div>
            </Plane>
          );
        })}
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1410, display: "flex", justifyContent: "center", gap: 16, opacity: e(lt, 1.0) }}>
        <Chip text="predicted relevance" color={C.orangeSoft} size={34} bg="rgba(13,12,17,0.78)" />
        <Chip text="illustrative" color="#9d98a4" size={34} bg="rgba(13,12,17,0.78)" />
      </div>
      {void t}
    </>
  );
};

/* ───────── 28–32 re-rank ───────── */
const S6_KEYS: CamKey[] = [
  { t: 28, x: 20, y: BY + 20, z: 80, ry: 8, rx: -2 },
  { t: 30, x: -5, y: BY, z: -50, ry: -3, rx: 2 },
  { t: 32, x: -20, y: BY - 20, z: -160, ry: -8, rx: 5 },
];
const RR = [
  { id: "a", col: ACC, kind: 0 }, // dup A1
  { id: "b", col: ACC, kind: 1 }, // dup A2 (similar)
  { id: "x", col: SCHOOL.creative, kind: 2 }, // disliked
  { id: "d", col: SCHOOL.programming, kind: 1 },
  { id: "f", col: SCHOOL.professional, kind: 0 }, // fresh
];
const Rerank: React.FC = () => {
  const { lt } = useScene();
  // slots (final)
  const posOf = (id: string): { slot: number; out: number } => {
    const ix = { a: 0, b: 1, x: 2, d: 3, f: 4 } as Record<string, number>;
    const s0 = ix[id];
    const rm = easeInOutCubic(clamp((lt - 1.5) / 0.7)); // x leaves, others close up
    const fr = easeInOutCubic(clamp((lt - 2.2) / 0.8)); // fresh rises to slot 1
    const sp = easeInOutCubic(clamp((lt - 3.0) / 0.7)); // duplicate spreads
    // after removal order: a b d f -> slots 0 1 2 3 ; fresh moves to slot 1: a f b d ; spread: a f d b
    let s = s0;
    if (id === "x") return { slot: 2, out: rm };
    if (id === "d") s = lerp(lerp(3, 2, rm), 3, fr * 0) + 0;
    if (id === "d") s = lerp(3, 2, rm) + fr * 1 - sp * 1; // d: 3 ->2 -> 3 -> 2
    if (id === "b") s = 1 + fr * 1 + sp * 1; // b: 1 -> 2 -> 3
    if (id === "f") s = lerp(4, 3, rm) - fr * 2; // f: 4->3->1
    if (id === "a") s = 0;
    // fix d path precisely: d slot 3 -> (rm) 2 -> (fr, b moves 1->2 pushes d to 3) -> (sp: b to 3, d to 2)
    if (id === "d") s = lerp(3, 2, rm) + fr - sp;
    return { slot: s, out: 0 };
  };
  return (
    <>
      <World keys={S6_KEYS}>
        {RR.map((c, i) => {
          const k = e(lt, 0.2 + i * 0.1, 0.7);
          const { slot, out } = posOf(c.id);
          const y = (slot - 2) * RH - 40;
          const isX = c.id === "x";
          const isF = c.id === "f";
          const fresh = isF ? smooth(clamp((lt - 2.0) / 0.4)) : 0;
          const bad = isX ? smooth(clamp((lt - 0.9) / 0.4)) : 0;
          const x = isX ? -out * 900 : 0;
          const dupl = (c.id === "a" || c.id === "b") ? 1 - smooth(clamp((lt - 3.0) / 0.7)) * 0 : 0;
          return (
            <Plane key={c.id} x={x} y={y} z={(1 - k) * -500 + fresh * 50} rz={isX ? -out * 16 : 0} ry={(1 - k) * -30} opacity={smooth(clamp(k * 2)) * (1 - out * 0.8)} w={830} h={RH - 18}>
              <div style={{ width: "100%", height: "100%", borderRadius: 30, display: "flex", alignItems: "center", gap: 28, padding: "0 26px", background: bad > 0 ? `linear-gradient(160deg,#3a1d26,#1f1217)` : "linear-gradient(160deg,#25242d,#17161d)", border: `2px solid ${fresh > 0.5 ? SCHOOL.professional : bad > 0.3 ? "#ff5d6c" : "rgba(192,187,255,0.2)"}`, boxShadow: `0 24px 60px rgba(0,0,0,0.5)${fresh > 0.5 ? `, 0 0 50px ${SCHOOL.professional}66` : ""}` }}>
                <Card w={74} h={104} col={c.col} kind={c.kind} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 14, width: "70%", borderRadius: 99, background: "rgba(247,242,228,0.55)", marginBottom: 14 }} />
                  <div style={{ height: 14, width: "45%", borderRadius: 99, background: "rgba(247,242,228,0.25)" }} />
                </div>
                {isX && <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 34, color: "#ff8a96", border: "2px solid #ff5d6c", borderRadius: 99, padding: "8px 20px", whiteSpace: "nowrap" }}>✕ disliked</div>}
                {isF && fresh > 0.2 && <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 34, color: SCHOOL.professional, border: `2px solid ${SCHOOL.professional}`, borderRadius: 99, padding: "8px 20px", whiteSpace: "nowrap" }}>↑ fresh</div>}
                {c.id === "b" && <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 32, color: C.blueLight, whiteSpace: "nowrap", opacity: 1 - smooth(clamp((lt - 2.9) / 0.4)) * 0.0 }}>≈ similar</div>}
                {c.id === "a" && <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 32, color: C.blueLight, whiteSpace: "nowrap" }}>≈ similar</div>}
              </div>
            </Plane>
          );
        })}
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1410, display: "flex", justifyContent: "center", opacity: e(lt, 0.9) }}>
        <Chip text="diversity · freshness · fairness" color={C.orangeSoft} size={34} bg="rgba(13,12,17,0.78)" />
      </div>
      {void dupl0}
    </>
  );
};
const dupl0 = 0;

/* ───────── 32–38 payoff ───────── */
const S7_KEYS: CamKey[] = [
  { t: 32, x: -40, y: BY, z: 160, ry: 12, rx: -5 },
  { t: 35, x: 10, y: BY - 20, z: -40, ry: -3, rx: 2 },
  { t: 38, x: 40, y: BY, z: -200, ry: -10, rx: 4 },
];
const STAGES = [
  { n: "1", t: "similar items + people", c: SCHOOL.cs },
  { n: "2", t: "a score", c: ACC },
  { n: "3", t: "a final tweak", c: SCHOOL.professional },
];
const Recap: React.FC = () => {
  const { lt } = useScene();
  return (
    <World keys={S7_KEYS}>
      {STAGES.map((s, i) => {
        const k = e(lt, 1.0 + i * 0.5, 0.8);
        const y = (i - 1) * 235 - 65;
        return (
          <React.Fragment key={i}>
            {i > 0 && (
              <Plane x={0} y={y - 118} z={0} opacity={k}>
                <div style={{ width: 6, height: 62 * k, background: `linear-gradient(${STAGES[i - 1].c},${s.c})`, transform: "translate(-50%,-50%)", borderRadius: 4 }} />
              </Plane>
            )}
            <Plane x={0} y={y} z={(1 - k) * -600} rx={(1 - k) * 45} opacity={smooth(clamp(k * 2))} w={820} h={170}>
              <div style={{ width: "100%", height: "100%", borderRadius: 40, display: "flex", alignItems: "center", gap: 36, padding: "0 40px", background: "linear-gradient(160deg,#25242d,#17161d)", border: `2.5px solid ${s.c}`, boxShadow: `0 30px 80px rgba(0,0,0,0.55), 0 0 60px ${s.c}33` }}>
                <div style={{ width: 96, height: 96, borderRadius: 99, background: s.c, color: "#14131a", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 56, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{s.n}</div>
                <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 50, color: C.cream, letterSpacing: "-0.03em", lineHeight: 1.05 }}>{s.t}</div>
              </div>
            </Plane>
          </React.Fragment>
        );
      })}
      {[0, 1, 2, 3].map((i) => {
        const k = e(lt, 3.6 + i * 0.25, 0.8);
        return (
          <Plane key={i} x={(i - 1.5) * 150} y={340} z={(1 - k) * -500} rx={(1 - k) * 50} opacity={smooth(clamp(k * 2))}>
            <div style={{ position: "relative" }}>
              <Card w={110} h={150} col={[ACC, SCHOOL.professional, SCHOOL.programming, SCHOOL.cs][i]} kind={i} glow={i === 0 ? 1 : 0} edge={i === 0 ? C.orangeSoft : undefined} />
              <div style={{ position: "absolute", left: 6, top: 6, width: 38, height: 38, borderRadius: 99, background: C.cream, color: "#14131a", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
            </div>
          </Plane>
        );
      })}
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Shade />
      <Kinetic text={"How does an app\n*guess* what you'll like?"} at={0.15} out={2.6} size={92} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={3} b={7} enter={0.4}>
      <Catalogue />
      <Shade />
      <Kinetic text={"Too many options\nto *rank.*"} at={3.2} out={6.6} size={90} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={7} b={11}>
      <Candidates />
      <Shade />
      <Kinetic text={"Step one:\n*shortlist* candidates"} at={7.2} out={10.6} size={88} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={11} b={17}>
      <Items />
      <Kinetic text={"Similar *items,*\nsimilar taste."} at={11.2} out={16.5} size={88} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={17} b={23}>
      <People />
      <Kinetic text={"Similar *people*\nlike similar things."} at={17.2} out={22.5} size={80} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={23} b={28}>
      <Scoring />
      <Kinetic text={"Step two:\n*score* each one."} at={23.2} out={27.5} size={88} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={28} b={32}>
      <Rerank />
      <Kinetic text={"Step three:\n*re-rank* the list."} at={28.2} out={31.5} size={88} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={32} b={38}>
      <Recap />
      <Kinetic text={"Similar items, similar\npeople, then a *score.*"} at={32.2} out={37.4} size={74} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={38} b={42} exit={0.01}>
      <EndCard at={38.2} tagline={"Technology with *purpose.*"} />
    </Scene>
  </VideoFrame>
);
