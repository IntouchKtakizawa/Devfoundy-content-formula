import React from "react";
import { C, FONT_MONO, FONT_SANS, SCHOOL, SAFE, clamp, easeOutExpo, easeInOutCubic, smooth, lerp } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, driftKeys, type CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d23-How-GPS-Works.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const MINT = SCHOOL.education;
const SKY = SCHOOL.cs;
const BY = -90;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const head: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };
const Shade: React.FC = () => <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 600, background: "linear-gradient(to bottom, rgba(13,12,17,0.8) 0%, rgba(13,12,17,0.45) 60%, transparent 100%)", pointerEvents: "none" }} />;
const mono = (size: number, color: string = C.cream, w = 700): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: w, fontSize: size, color, whiteSpace: "nowrap" });

const Sat: React.FC<{ s?: number; clock?: boolean; rot?: number }> = ({ s = 150, clock, rot = 0 }) => (
  <svg width={s} height={s} viewBox="0 0 100 100" style={{ overflow: "visible", transform: `rotate(${rot}deg)`, filter: `drop-shadow(0 8px 20px rgba(0,0,0,0.5))` }}>
    {[-1, 1].map((d) => (
      <g key={d} transform={`translate(${50 + d * 38} 50)`}>
        <rect x={-17} y={-9} width={34} height={18} rx={2} fill="#2c3f9a" stroke={SKY} strokeWidth={1.5} />
        <path d="M-6 -9V9M6 -9V9M-17 0H17" stroke={SKY} strokeWidth={1} opacity={0.7} />
      </g>
    ))}
    <rect x={33} y={34} width={34} height={32} rx={6} fill="#d8d3de" />
    <rect x={33} y={34} width={34} height={9} rx={4} fill={C.orangeSoft} />
    <path d="M50 34 V22" stroke="#d8d3de" strokeWidth={3} />
    <circle cx={50} cy={20} r={5} fill={MINT} />
    {clock && (
      <g transform="translate(50 56)">
        <circle r={9} fill="#14131a" stroke={C.cream} strokeWidth={2} />
        <path d="M0 -6V0L4 3" stroke={C.orange} strokeWidth={2} fill="none" strokeLinecap="round" />
      </g>
    )}
  </svg>
);

const Phone: React.FC<{ s?: number; glow?: number }> = ({ s = 130, glow = 0 }) => (
  <svg width={s * 0.55} height={s} viewBox="0 0 55 100" style={{ overflow: "visible", filter: `drop-shadow(0 0 ${glow * 30}px ${MINT})` }}>
    <rect x={2} y={2} width={51} height={96} rx={10} fill="#1d1c24" stroke={C.cream} strokeWidth={3} />
    <rect x={8} y={12} width={39} height={72} rx={4} fill="#262532" />
    <circle cx={27.5} cy={48} r={8} fill={C.orange} />
    <circle cx={27.5} cy={48} r={14} fill="none" stroke={C.orange} strokeWidth={2} opacity={0.5} />
    <rect x={20} y={90} width={15} height={3} rx={1.5} fill={C.cream} opacity={0.6} />
  </svg>
);

const Clock: React.FC<{ s: number; min: number; col?: string; label?: string }> = ({ s, min, col = C.cream, label }) => (
  <div style={{ width: s, textAlign: "center" }}>
    <svg width={s} height={s} viewBox="-50 -50 100 100">
      <circle r={46} fill="#17161d" stroke={col} strokeWidth={4} />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-1} y={-42} width={2} height={i % 3 === 0 ? 8 : 4} fill={col} opacity={0.7} transform={`rotate(${i * 30})`} />)}
      <path d="M0 0V-30" stroke={col} strokeWidth={4} strokeLinecap="round" transform={`rotate(${min * 6})`} />
      <path d="M0 0V-20" stroke={C.orangeSoft} strokeWidth={5} strokeLinecap="round" transform={`rotate(${min / 2})`} />
      <circle r={4} fill={col} />
    </svg>
    {label && <div style={{ ...mono(32, col, 600), marginTop: 10, textAlign: "center" }}>{label}</div>}
  </div>
);

const Sphere: React.FC<{ r: number; col: string; o?: number; dash?: boolean }> = ({ r, col, o = 1, dash }) => (
  <div style={{ width: r * 2, height: r * 2, borderRadius: 999, background: `radial-gradient(circle at 35% 30%, ${col}33 0%, ${col}12 55%, ${col}06 100%)`, border: `3px ${dash ? "dashed" : "solid"} ${col}`, boxShadow: `inset 0 0 ${r * 0.3}px ${col}33, 0 0 40px ${col}22`, opacity: o }} />
);

/* ───── 0–3 hook ───── */
const Hook: React.FC = () => {
  const t = useT();
  return (
    <World keys={driftKeys(0, 3, 1, 120)}>
      <Plane x={0} y={-300} z={40}><Sat s={230} clock /></Plane>
      {[0, 1, 2].map((i) => {
        const p = (t * 0.55 + i / 3) % 1;
        return <Plane key={i} x={0} y={-300} z={0} opacity={(1 - p) * 0.6 * e(t, 0.2)}><div style={{ width: p * 1400, height: p * 1400, borderRadius: 999, border: `4px solid ${MINT}`, position: "absolute", left: -p * 700, top: -p * 700 }} /></Plane>;
      })}
      <Plane x={0} y={190} z={40} opacity={e(t, 0.5)} scale={0.8 + 0.2 * e(t, 0.5)}><Phone s={270} glow={0.5} /></Plane>
    </World>
  );
};

/* ───── 3–7.2 only broadcast ───── */
const Broadcast: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  return (
    <>
      <World keys={driftKeys(3, 7.2, -1, 100)}>
        <Plane x={0} y={-300} z={40}><Sat s={230} clock /></Plane>
        {[0, 1, 2, 3].map((i) => {
          const p = (lt * 0.5 + i / 4) % 1;
          return <Plane key={i} x={0} y={-300} opacity={(1 - p) * 0.55}><div style={{ width: p * 1300, height: p * 1300, borderRadius: 999, border: `4px solid ${MINT}`, position: "absolute", left: -p * 650, top: -p * 650 }} /></Plane>;
        })}
        {/* two tags travelling to the phone */}
        {["my position", "time sent"].map((txt, i) => {
          const p = ((lt - 0.8 - i * 0.55) / 1.9) % 1;
          if (lt < 0.8 + i * 0.55) return null;
          const k = easeInOutCubic(p < 0 ? p + 1 : p);
          return (
            <Plane key={i} x={(i ? 150 : -150) * (1 - k * 0.25)} y={lerp(-200, 40, k)} z={30} opacity={Math.sin(Math.PI * Math.min(1, k * 1.05))}>
              <Chip text={txt} color={i ? C.orangeSoft : MINT} size={36} bg="rgba(13,12,17,0.85)" />
            </Plane>
          );
        })}
        <Plane x={0} y={190} z={40}><Phone s={270} glow={0.4 + 0.3 * Math.sin(t * 5)} /></Plane>
        {/* arrows only point down */}
        {[-1, 1].map((d) => (
          <Plane key={d} x={d * 200} y={190} opacity={e(lt, 1.4)}>
            <svg width={60} height={100} viewBox="0 0 60 100"><path d="M30 6V80M10 60L30 84L50 60" stroke={MINT} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Plane>
        ))}
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1410, display: "flex", justifyContent: "center", opacity: e(lt, 2.2) }}>
        <Chip text="receiver only listens" color={MINT} size={36} bg="rgba(13,12,17,0.8)" />
      </div>
    </>
  );
};

/* ───── 7.2–12 delay ───── */
const Delay: React.FC = () => {
  const { lt } = useScene();
  const w = easeInOutCubic(clamp((lt - 1.0) / 2.4));
  const sec = (0.0674 * w).toFixed(3);
  return (
    <>
      <World keys={driftKeys(7.2, 12, 1, 90)}>
        <Plane x={-250} y={-330} z={40}><Sat s={170} clock /></Plane>
        <Plane x={-250} y={130} z={40}><Phone s={190} glow={w > 0.98 ? 1 : 0.2} /></Plane>
        <Plane x={-250} y={-110}><div style={{ width: 4, height: 340, background: `repeating-linear-gradient(${MINT} 0 14px, transparent 14px 28px)`, opacity: 0.7 }} /></Plane>
        <Plane x={-250} y={lerp(-245, 65, w)} z={50} opacity={e(lt, 0.8)}><div style={{ width: 46, height: 46, borderRadius: 99, background: MINT, boxShadow: `0 0 40px ${MINT}` }} /></Plane>
        <Plane x={-410} y={-110} opacity={e(lt, 0.5)} w={150}><div style={{ ...mono(34, "#9d98a4", 600), textAlign: "center", whiteSpace: "normal", lineHeight: 1.15 }}>20,200 km</div></Plane>
        {/* stopwatch */}
        <Plane x={260} y={-190} z={20} opacity={e(lt, 0.7)} rx={(1 - e(lt, 0.7)) * 40}>
          <div style={{ width: 400, padding: "26px 0", borderRadius: 36, background: "linear-gradient(160deg,#25242d,#17161d)", border: `2px solid ${MINT}88`, textAlign: "center", boxShadow: "0 30px 70px rgba(0,0,0,0.5)" }}>
            <div style={mono(30, "#9d98a4", 600)}>delay</div>
            <div style={mono(96, w > 0.98 ? C.orangeSoft : C.cream, 800)}>{sec}<span style={{ fontSize: 44 }}> s</span></div>
          </div>
        </Plane>
        <Plane x={0} y={300} z={30} opacity={e(lt, 2.0)} w={960}>
          <div style={{ textAlign: "center" }}>
            <div style={mono(38, C.cream, 700)}>distance = speed of light × delay</div>
            <div style={{ ...mono(34, "#9d98a4", 600), marginTop: 14 }}>20,200 km ÷ 299,792 km/s ≈ <span style={{ color: C.orangeSoft }}>0.067 s</span></div>
            <div style={{ ...mono(30, MINT, 600), marginTop: 14 }}>minimum, straight overhead</div>
          </div>
        </Plane>
      </World>
    </>
  );
};

/* ───── 12–17.4 trilateration ───── */
const Tri: React.FC = () => {
  const { lt } = useScene();
  const s1 = e(lt, 0.4, 0.9), s2 = e(lt, 1.9, 0.9), s3 = e(lt, 3.5, 0.9);
  const S1 = { x: -190, y: -190 }, S2 = { x: 190, y: -190 }, S3 = { x: 0, y: 270 };
  const R = 300, R3 = 420;
  // intersection ellipse of spheres 1 & 2 and the two points where sphere 3 cuts it
  const rx = 90, ry = Math.sqrt(R * R - 190 * 190);
  let pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 720; i++) {
    const a = (i / 720) * Math.PI * 2, a2 = ((i + 1) / 720) * Math.PI * 2;
    const f = (a_: number) => Math.hypot(rx * Math.cos(a_) - S3.x, -190 + ry * Math.sin(a_) - S3.y) - R3;
    if (f(a) * f(a2) < 0) pts.push({ x: rx * Math.cos(a), y: -190 + ry * Math.sin(a) });
  }
  return (
    <>
      <World keys={driftKeys(12, 17.4, -1, 80)}>
        <Plane x={S1.x} y={S1.y} z={-40} opacity={s1}><Sphere r={R * s1} col={SKY} /></Plane>
        <Plane x={S2.x} y={S2.y} z={-40} opacity={s2}><Sphere r={R * s2} col={C.blueLight} /></Plane>
        <Plane x={S3.x} y={S3.y} z={-40} opacity={s3}><Sphere r={R3 * s3} col={MINT} /></Plane>
        <Plane x={S1.x} y={S1.y - 10} z={30} opacity={s1}><Sat s={110} /></Plane>
        <Plane x={S2.x} y={S2.y - 10} z={30} opacity={s2}><Sat s={110} /></Plane>
        <Plane x={S3.x} y={S3.y} z={30} opacity={s3}><Sat s={110} /></Plane>
        {/* circle where two spheres meet */}
        <Plane x={0} y={-190} z={20} opacity={s2 * e(lt, 2.6)}><div style={{ width: rx * 2, height: ry * 2, borderRadius: 999, border: `6px solid ${C.orangeSoft}`, boxShadow: `0 0 40px ${C.orange}88` }} /></Plane>
        {pts.slice(0, 2).map((p, i) => (
          <Plane key={i} x={p.x} y={p.y} z={60} opacity={s3 * e(lt, 4.2)}>
            <div style={{ width: 44, height: 44, borderRadius: 99, background: i === 0 ? C.orange : "#ff5d6c", border: `4px solid ${C.cream}`, boxShadow: `0 0 40px ${i === 0 ? C.orange : "#ff5d6c"}` }} />
          </Plane>
        ))}
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1415, display: "flex", justifyContent: "center", opacity: 1 }}>
        {lt < 1.9 && <Chip text="one sphere: anywhere on the shell" color={SKY} size={32} bg="rgba(13,12,17,0.82)" />}
        {lt >= 1.9 && lt < 3.5 && <Chip text="two spheres: a circle" color={C.orangeSoft} size={32} bg="rgba(13,12,17,0.82)" />}
        {lt >= 3.5 && <Chip text="three: two points, one impossible" color={MINT} size={32} bg="rgba(13,12,17,0.82)" />}
      </div>
    </>
  );
};

/* ───── 17.4–22.2 fourth satellite & clock ───── */
const Fourth: React.FC = () => {
  const { lt } = useScene();
  const fix = easeInOutCubic(clamp((lt - 2.0) / 1.6));
  const err = (1 - fix) * 120;
  const sats = [{ x: -300, y: -330, c: SKY }, { x: 300, y: -330, c: C.blueLight }, { x: -330, y: 90, c: MINT }, { x: 330, y: 90, c: SCHOOL.creative }];
  const P = { x: 0, y: -110 };
  return (
    <>
      <World keys={driftKeys(17.4, 22.2, 1, 80)}>
        {sats.map((s, i) => {
          const k = e(lt, 0.2 + i * 0.18, 0.7);
          const r = Math.hypot(s.x - P.x, s.y - P.y) + err + (i === 3 ? 0 : 0);
          return (
            <React.Fragment key={i}>
              <Plane x={s.x} y={s.y} z={-30} opacity={k * (0.9)}><div style={{ width: r * 2, height: r * 2, borderRadius: 999, border: `4px solid ${s.c}`, opacity: 0.8, position: "absolute", left: -r, top: -r }} /></Plane>
              <Plane x={s.x} y={s.y} z={30} opacity={k}><Sat s={90} /></Plane>
            </React.Fragment>
          );
        })}
        <Plane x={P.x} y={P.y} z={50} opacity={e(lt, 1.0)}><div style={{ width: 40, height: 40, borderRadius: 99, background: fix > 0.97 ? C.orange : C.cream, boxShadow: fix > 0.97 ? `0 0 70px ${C.orange}` : "none" }} /></Plane>
        <Plane x={0} y={270} z={30} opacity={e(lt, 0.8)} w={900}>
          <div style={{ display: "flex", justifyContent: "center", gap: 46, alignItems: "center" }}>
            <Clock s={150} min={err * 3} col={fix > 0.97 ? MINT : "#ff8a96"} />
            <div>
              <div style={mono(36, "#9d98a4", 600)}>1 ms clock error</div>
              <div style={mono(52, C.orangeSoft, 800)}>≈ 300 km</div>
            </div>
          </div>
        </Plane>
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1415, display: "flex", justifyContent: "center", opacity: e(lt, 3.0) }}>
        <Chip text="4 unknowns: x, y, z, clock" color={MINT} size={32} bg="rgba(13,12,17,0.82)" />
      </div>
    </>
  );
};

/* ───── 22.2–25.2 constellation ───── */
const Ring: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const planes = [0, 1, 2, 3, 4, 5];
  const keys: CamKey[] = [{ t: 22.2, y: BY, ry: -35, rx: 14 }, { t: 25.2, y: BY, ry: 35, rx: 6 }];
  return (
    <>
      <World keys={keys}>
        <Plane x={0} y={-60} z={0} opacity={e(lt, 0.1)}><div style={{ width: 340, height: 340, borderRadius: 999, background: "radial-gradient(circle at 35% 30%, #5b8cff 0%, #2a3f9a 55%, #121634 100%)", boxShadow: "0 0 80px rgba(91,140,255,0.35)", position: "absolute", left: -170, top: -170 }} /></Plane>
        {planes.map((pi) => (
          <Plane key={pi} x={0} y={-60} z={0} ry={pi * 30} opacity={e(lt, 0.2 + pi * 0.08)}>
            <div style={{ transform: "rotateX(62deg)", transformStyle: "preserve-3d", position: "absolute", left: 0, top: 0 }}>
              <div style={{ width: 860, height: 860, borderRadius: 999, border: `2.5px solid ${MINT}88`, position: "absolute", left: -430, top: -430 }} />
              {[0, 1, 2, 3].map((si) => {
                const a = (si / 4) * Math.PI * 2 + t * 0.9 + pi * 0.6;
                return <div key={si} style={{ position: "absolute", left: Math.cos(a) * 430 - 20, top: Math.sin(a) * 430 - 20, width: 40, height: 40, borderRadius: 99, background: C.cream, border: `6px solid ${MINT}`, boxShadow: `0 0 24px ${MINT}`, transform: "rotateX(-62deg)" }} />;
              })}
            </div>
          </Plane>
        ))}
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1415, display: "flex", justifyContent: "center", gap: 14, opacity: e(lt, 1.0) }}>
        <Chip text="24+ satellites" color={MINT} size={34} bg="rgba(13,12,17,0.82)" />
        <Chip text="~20,200 km up" color={C.cream} size={34} bg="rgba(13,12,17,0.82)" />
      </div>
    </>
  );
};

/* ───── 25.2–28.2 relativity ───── */
const Einstein: React.FC = () => {
  const { lt } = useScene();
  const drift = clamp((lt - 0.6) / 1.3);
  const fixed = smooth(clamp((lt - 1.9) / 0.6));
  const satMin = 180 * lt + 38 * 3 * drift * (1 - fixed);
  const gndMin = 180 * lt;
  return (
    <>
      <World keys={driftKeys(25.2, 28.2, -1, 70)}>
        <Plane x={-250} y={-90} z={30} opacity={e(lt, 0.1)}><Clock s={340} min={gndMin} label="ground clock" col={C.cream} /></Plane>
        <Plane x={250} y={-90} z={30} opacity={e(lt, 0.25)}><Clock s={340} min={satMin} label="satellite clock" col={fixed > 0.5 ? MINT : "#ff8a96"} /></Plane>
        <Plane x={250} y={-340} opacity={e(lt, 0.5)}><Sat s={90} clock /></Plane>
        <Plane x={0} y={200} z={40} w={900} opacity={e(lt, 0.9)}>
          <div style={{ textAlign: "center", ...mono(58, fixed > 0.5 ? MINT : C.orangeSoft, 800) }}>{fixed > 0.5 ? "corrected" : "+38 µs per day"}</div>
        </Plane>
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1415, display: "flex", justifyContent: "center", opacity: e(lt, 1.8) }}>
        <Chip text="built into the system" color={MINT} size={34} bg="rgba(13,12,17,0.82)" />
      </div>
    </>
  );
};

/* ───── 28.2–34.2 payoff ───── */
const Payoff: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const pos = [{ x: -300, y: -330 }, { x: 300, y: -330 }, { x: -340, y: -110 }, { x: 340, y: -110 }];
  return (
    <>
      <World keys={driftKeys(28.2, 34.2, 1, 90)}>
        {pos.map((p, i) => {
          const k = e(lt, 0.5 + i * 0.25, 0.7);
          const ph = (t * 0.7 + i * 0.25) % 1;
          return (
            <React.Fragment key={i}>
              <Plane x={p.x} y={p.y} z={30} opacity={k}><Sat s={110} clock /></Plane>
              <Plane x={lerp(p.x, 0, ph * 0.85)} y={lerp(p.y + 40, 150, ph * 0.85)} z={40} opacity={k * (1 - ph) * 0.9}><div style={{ width: 22, height: 22, borderRadius: 99, background: MINT, boxShadow: `0 0 24px ${MINT}` }} /></Plane>
            </React.Fragment>
          );
        })}
        <Plane x={0} y={150} z={50} opacity={e(lt, 0.3)}><Phone s={270} glow={0.7} /></Plane>
        <Plane x={0} y={0} z={0}>
          <svg width={1} height={1} style={{ overflow: "visible", position: "absolute" }}>
            {pos.map((p, i) => <line key={i} x1={p.x} y1={p.y + 50} x2={0} y2={110} stroke={MINT} strokeWidth={3} strokeDasharray="4 14" strokeLinecap="round" opacity={e(lt, 0.8 + i * 0.2) * 0.7} />)}
          </svg>
        </Plane>
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1415, display: "flex", justifyContent: "center", gap: 14, opacity: e(lt, 3.0) }}>
        <Chip text="where you are" color={C.orangeSoft} size={36} bg="rgba(13,12,17,0.82)" />
        <Chip text="what time it is" color={MINT} size={36} bg="rgba(13,12,17,0.82)" />
      </div>
    </>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Shade />
      <Kinetic text={"GPS satellites don't\nknow *where you are.*"} at={0.15} out={2.5} size={90} style={head} accent={MINT} />
    </Scene>
    <Scene a={3} b={7.2}>
      <Broadcast />
      <Shade />
      <Kinetic text={"Satellites only\n*broadcast.*"} at={3.2} out={6.7} size={90} style={head} accent={MINT} />
    </Scene>
    <Scene a={7.2} b={12}>
      <Delay />
      <Shade />
      <Kinetic text={"Signals take\n*time* to arrive."} at={7.4} out={11.5} size={90} style={head} accent={MINT} />
    </Scene>
    <Scene a={12} b={17.4}>
      <Tri />
      <Shade />
      <Kinetic text={"Three distances\npin a *point.*"} at={12.2} out={16.9} size={90} style={head} accent={MINT} />
    </Scene>
    <Scene a={17.4} b={22.2}>
      <Fourth />
      <Shade />
      <Kinetic text={"A fourth\nfixes the *clock.*"} at={17.6} out={21.7} size={90} style={head} accent={MINT} />
    </Scene>
    <Scene a={22.2} b={25.2}>
      <Ring />
      <Shade />
      <Kinetic text={"A ring of 24\nor *more.*"} at={22.4} out={24.8} size={90} style={head} accent={MINT} />
    </Scene>
    <Scene a={25.2} b={28.2}>
      <Einstein />
      <Shade />
      <Kinetic text={"*Einstein* corrections\nincluded."} at={25.4} out={27.8} size={84} style={head} accent={MINT} />
    </Scene>
    <Scene a={28.2} b={34.2}>
      <Payoff />
      <Shade />
      <Kinetic text={"Your receiver just\n*listens.*"} at={28.4} out={33.7} size={90} style={head} accent={MINT} />
    </Scene>
    <Scene a={34.2} b={38.4} exit={0.01}>
      <EndCard at={34.4} tagline={"Learn the technology.\nBuild the *future.*"} />
    </Scene>
  </VideoFrame>
);
