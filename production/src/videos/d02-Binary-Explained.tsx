import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, easeOutExpo, easeInOutCubic, smooth, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, sampleCam, BASE_Y, type CamKey } from "../kit/Camera";
import { Kinetic, Fade } from "../kit/Text";
import { Cell, Chip, useCount, bobY } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d02-Binary-Explained.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const LOW = C.blueLight, HIGH = C.orange;
const head = (top = SAFE.top - 20): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top });
const mono = (size: number, color: string, w = 700): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: w, fontSize: size, color, whiteSpace: "nowrap" });
const BITS = [0, 1, 0, 0, 0, 0, 0, 1];
const PV = [128, 64, 32, 16, 8, 4, 2, 1];
/** Cam keys for a scene with a table-top tilt (diagram plane leans back) and a lateral drift. */
const tilt = (a: number, b: number, rx0: number, rx1: number, dir: 1 | -1 = 1, z0 = 80, z1 = -120): CamKey[] => [
  { t: a, x: -40 * dir, y: BASE_Y + 130, z: z0 - 130, rx: rx0, ry: 4 * dir },
  { t: (a + b) / 2, x: 10 * dir, y: BASE_Y + 110, z: (z0 + z1) / 2 - 130, rx: (rx0 + rx1) / 2, ry: -1 * dir },
  { t: b, x: 40 * dir, y: BASE_Y + 90, z: z1 - 130, rx: rx1, ry: -4 * dir },
];

/* ---- hook: A -> 01000001 ---- */
const Hook: React.FC = () => {
  const t = useT();
  const aK = e(t, 0.2, 0.8);
  const split = easeInOutCubic(clamp((t - 1.5) / 0.9));
  return (
    <World keys={tilt(0, 3, 6, -2, 1, 200, 0)}>
      <Floaters chars="01" seed={21} count={18} color="#8e92ff" />
      <Plane x={0} y={-60} z={(1 - aK) * -500 + 40} rx={(1 - aK) * 50} opacity={smooth(clamp(aK * 2)) * (1 - split)} scale={1 + split * 0.3}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 560, lineHeight: 1, color: C.cream, letterSpacing: "-0.05em" }}>A</div>
      </Plane>
      <Plane x={0} y={60}>
        <div style={{ display: "flex", gap: 14 }}>
          {BITS.map((b, i) => {
            const k = e(t, 1.4 + i * 0.08, 0.7) * split;
            return (
              <div key={i} style={{ opacity: smooth(clamp(k * 2)), transform: `translateY(${(1 - k) * -160}px) rotateX(${(1 - k) * 80}deg)` }}>
                <Cell v={String(b)} size={96} on={b === 1} color={i === 1 ? C.orange : C.orange} />
              </div>
            );
          })}
        </div>
      </Plane>
    </World>
  );
};

/* ---- 1: transistor = switch ---- */
const Switch: React.FC<{ on: number; w?: number }> = ({ on, w = 480 }) => {
  // simple circuit: battery - switch - bulb on a loop. SVG 480 x 360
  const sx = 170, sy = 70, ex = 310;
  const ang = -38 * (1 - on);
  const glow = on;
  return (
    <svg width={w} height={w * 0.75} viewBox="0 0 480 360" style={{ overflow: "visible" }}>
      <path d="M60 70 H170 M310 70 H420 V290 H60 V70" fill="none" stroke={on > 0.5 ? C.orangeSoft : "#6f6a78"} strokeWidth={8} strokeLinecap="round" />
      {/* gate drive */}
      <line x1={240} y1={150} x2={240} y2={96} stroke={on > 0.5 ? C.orangeSoft : "#6f6a78"} strokeWidth={6} strokeDasharray="3 12" strokeLinecap="round" />
      <circle cx={sx} cy={sy} r={12} fill={C.cream} />
      <circle cx={ex} cy={sy} r={12} fill={C.cream} />
      <g transform={`rotate(${ang} ${sx} ${sy})`}>
        <line x1={sx} y1={sy} x2={ex} y2={sy} stroke={C.cream} strokeWidth={10} strokeLinecap="round" />
      </g>
      {/* bulb */}
      <circle cx={420} cy={180} r={44 + glow * 6} fill={`rgba(251,99,62,${0.12 + glow * 0.8})`} stroke={C.orange} strokeWidth={5} />
      <circle cx={420} cy={180} r={80} fill={`rgba(251,99,62,${glow * 0.18})`} />
      {/* battery */}
      <rect x={30} y={150} width={60} height={110} rx={10} fill="#2b2a33" stroke="#8e92ff" strokeWidth={4} />
      <text x={60} y={215} textAnchor="middle" fontFamily={FONT_MONO} fontSize={40} fontWeight={800} fill="#8e92ff">+</text>
      <text x={240} y={190} textAnchor="middle" fontFamily={FONT_MONO} fontSize={34} fontWeight={700} fill={on > 0.5 ? C.orangeSoft : "#8c8793"}>gate</text>
    </svg>
  );
};
const ChipGrid: React.FC<{ k: number }> = ({ k }) => {
  const t = useT();
  const n = 9, m = 11;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${m}, 56px)`, gap: 8, opacity: k }}>
      {Array.from({ length: n * m }, (_, i) => {
        const on = Math.sin(i * 12.9898 + Math.floor(t * 3 + i * 0.3) * 4.1) > 0;
        return <div key={i} style={{ width: 56, height: 56, borderRadius: 10, background: on ? "rgba(251,99,62,0.85)" : "rgba(142,146,255,0.14)", border: "1.5px solid rgba(142,146,255,0.35)", boxShadow: on ? "0 0 22px rgba(251,99,62,0.45)" : undefined }} />;
      })}
    </div>
  );
};
const Transistor: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  // on/off toggles on beats of 0.6: on 4.2-5.4, off 5.4-6.6, on 6.6-
  const onv = lt > 1.2 && lt < 2.4 ? e(lt, 1.2, 0.25) : lt >= 2.4 && lt < 3.6 ? 1 - e(lt, 2.4, 0.25) : lt >= 3.6 ? 0 : 0;
  const zoom = easeInOutCubic(clamp((lt - 3.6) / 1.5));
  const single = 1 - zoom;
  const grid = clamp((lt - 3.9) / 1.0);
  return (
    <World keys={tilt(3, 9, 8, -4, -1, 120, -100)}>
      <Floaters chars="01" seed={22} count={14} color="#8e92ff" />
      <Plane x={0} y={0} z={(1 - e(lt, 0.2, 0.8)) * -400} opacity={smooth(clamp(e(lt, 0.2, 0.8) * 2)) * single} scale={1.95 - zoom * 1.2}>
        <Switch on={onv} />
      </Plane>
      <Plane x={0} y={330} opacity={single * e(lt, 1.0, 0.5)}>
        <div style={{ display: "flex", gap: 30, alignItems: "center", ...mono(80, onv > 0.5 ? C.orange : "#8c8793") }}>
          <span>{onv > 0.5 ? "ON" : "OFF"}</span>
        </div>
      </Plane>
      <Plane x={0} y={20} z={-60 + (1 - zoom) * 300} opacity={grid} scale={1.0 + zoom * 0.05}>
        <ChipGrid k={1} />
      </Plane>
      {t < 0 && null}
    </World>
  );
};

/* ---- 2: voltage ruler ---- */
const Ruler: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const H = 700; // px for 0..5 V
  const y = (v: number) => H - (v / 5) * H;
  const probe = lt < 2.2 ? 0.4 : lt < 3.4 ? 0.4 + 1.0 * easeInOutCubic(clamp((lt - 2.2) / 1.0)) : 1.4 + 1.9 * easeInOutCubic(clamp((lt - 3.4) / 1.1));
  const read = probe < 0.8 ? "0" : probe < 2 ? "?" : "1";
  const rc = probe < 0.8 ? LOW : probe < 2 ? "#8c8793" : HIGH;
  const k = e(lt, 0.1, 0.9);
  return (
    <World keys={tilt(9, 14.4, -3, 5, 1, 60, -80)}>
      <Floaters chars="01" seed={23} count={12} color="#8e92ff" />
      <Plane x={-120} y={-50} z={(1 - k) * -400} ry={(1 - k) * 40} opacity={smooth(clamp(k * 2))}>
        <div style={{ position: "relative", width: 560, height: H }}>
          <div style={{ position: "absolute", left: 120, top: y(0.8), width: 220, height: H - y(0.8), background: `${LOW}33`, border: `2px solid ${LOW}`, borderRadius: "0 0 18px 18px" }} />
          <div style={{ position: "absolute", left: 120, top: y(2), width: 220, height: y(0.8) - y(2), background: "repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0 12px, transparent 12px 24px)", border: "2px dashed #6f6a78" }} />
          <div style={{ position: "absolute", left: 120, top: 0, width: 220, height: y(2), background: `${HIGH}33`, border: `2px solid ${HIGH}`, borderRadius: "18px 18px 0 0" }} />
          {[0, 1, 2, 3, 4, 5].map((v) => (
            <div key={v} style={{ position: "absolute", left: 0, top: y(v) - 18, width: 100, textAlign: "right", ...mono(32, "#9d98a4", 600) }}>{v} V</div>
          ))}
          <div style={{ position: "absolute", left: 360, top: y(0.4) - 38, ...mono(76, LOW, 800) }}>0</div>
          <div style={{ position: "absolute", left: 360, top: y(1.4) - 20, ...mono(34, "#8c8793", 600) }}>undefined</div>
          <div style={{ position: "absolute", left: 360, top: y(3.5) - 38, ...mono(76, HIGH, 800) }}>1</div>
          {/* probe */}
          <div style={{ position: "absolute", left: 96, width: 268, top: y(probe) - 3, height: 6, background: C.cream, borderRadius: 3, boxShadow: "0 0 24px rgba(247,242,228,0.7)" }} />
          <div style={{ position: "absolute", left: 350, top: y(probe) - 90, display: read === "?" ? "none" : "none" }} />
        </div>
      </Plane>
      <Plane x={300} y={-190} opacity={e(lt, 2.0, 0.6)} scale={1.15}>
        <div style={{ textAlign: "center" }}>
          <div style={mono(60, C.cream, 800)}>{probe.toFixed(1)} V</div>
          <div style={{ ...mono(90, rc, 800), marginTop: 6 }}>{read}</div>
        </div>
      </Plane>
      <Plane x={300} y={20} opacity={e(lt, 3.5, 0.6)}>
        <Chip text="TTL example" color="#9d98a4" size={32} />
      </Plane>
    </World>
  );
};

/* ---- 3: one bit, byte ---- */
const ByteBuild: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const flip = lt < 1.4 ? "0" : Math.floor((lt - 1.4) / 0.6) % 2 === 0 ? "1" : "0";
  const first = lt < 1.4 ? 0 : 1;
  const br = e(lt, 3.6, 0.8);
  return (
    <World keys={tilt(14.4, 19.8, 6, -3, -1, 60, -100)}>
      <Floaters chars="01" seed={24} count={12} color="#8e92ff" />
      <Plane x={0} y={20}>
        <div style={{ display: "flex", gap: 10 }}>
          {Array.from({ length: 8 }, (_, i) => {
            const k = i === 0 ? e(lt, 0.1, 0.6) : e(lt, 2.2 + (i - 1) * 0.15, 0.7);
            const v = i === 0 ? flip : String(BITS[i]);
            return (
              <div key={i} style={{ opacity: smooth(clamp(k * 2)), transform: `translate3d(${(1 - k) * 600 + (i === 0 ? 360 * (1 - e(lt, 2.0, 0.7)) : 0)}px, ${i === 0 ? (1 - k) * -100 : 0}px, ${(1 - k) * -200}px) scale(${i === 0 ? 1 + 0.7 * (1 - e(lt, 2.0, 0.7)) : 1})` }}>
                <Cell v={v} size={90} on={v === "1"} />
              </div>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={-110} opacity={e(lt, 0.9, 0.5) * (1 - clamp((lt - 2.2) / 0.5))}>
        <Chip text="1 bit" color={C.orangeSoft} size={44} />
      </Plane>
      <Plane x={0} y={150} opacity={br}>
        <svg width={900} height={90} viewBox="0 0 900 90" style={{ overflow: "visible" }}>
          <path d={`M0 10 V50 H${450 * br - 70} M${450 + 450 * (1 - br) + 70 - 0} 50 H900 V10`} fill="none" stroke={C.orangeSoft} strokeWidth={6} strokeLinecap="round" transform="translate(0,0)" />
        </svg>
      </Plane>
      <Plane x={0} y={260} opacity={br}>
        <Chip text="1 byte" color={C.orangeSoft} size={50} />
      </Plane>
      {t < 0 && null}
    </World>
  );
};

/* ---- 4: places double ---- */
const Places: React.FC = () => {
  const { lt } = useScene();
  const n = useCount(1, 256, 4.2, 5.2);
  return (
    <World keys={tilt(19.8, 25.2, -2, 5, 1, 120, -60)}>
      <Floaters chars="248" seed={25} count={12} color="#8e92ff" />
      <Plane x={0} y={-130}>
        <div style={{ display: "flex", gap: 10 }}>{BITS.map((b, i) => <Cell key={i} v={String(b)} size={90} on={false} />)}</div>
      </Plane>
      <Plane x={0} y={20}>
        <div style={{ display: "flex", gap: 10 }}>
          {PV.map((v, i) => {
            const idx = 7 - i; // right to left
            const k = e(lt, 0.4 + idx * 0.42, 0.6);
            return (
              <div key={v} style={{ width: 90, textAlign: "center", opacity: smooth(clamp(k * 2)), transform: `translate3d(0, ${(1 - k) * 80}px, ${(1 - k) * -250}px) rotateX(${(1 - k) * -60}deg)`, ...mono(v > 99 ? 40 : 46, idx === 7 ? C.orange : C.cream, 800) }}>{v}</div>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={140} opacity={e(lt, 0.8, 0.5)}>
        <div style={mono(34, "#9d98a4", 600)}>1  ×2  ×2  ×2  ×2  ×2  ×2  ×2</div>
      </Plane>
      <Plane x={0} y={340} opacity={e(lt, 3.6, 0.8)} z={(1 - e(lt, 3.6, 0.8)) * -300}>
        <div style={{ textAlign: "center" }}>
          <div style={mono(78, C.cream, 800)}>2<sup style={{ fontSize: 44 }}>8</sup> = <span style={{ color: C.orange }}>{n}</span></div>
          <div style={{ ...mono(40, "#9d98a4", 600), marginTop: 14 }}>patterns: 0 to 255</div>
        </div>
      </Plane>
    </World>
  );
};

/* ---- 5: 01000001 = 65 ---- */
const Sum: React.FC = () => {
  const { lt } = useScene();
  const glow = e(lt, 1.2, 0.6);
  const sum = e(lt, 3.0, 0.8);
  const total = Math.round(65 * e(lt, 3.0, 0.9));
  return (
    <World keys={tilt(25.2, 31.2, 5, -4, -1, 80, -140)}>
      <Floaters chars="01" seed={26} count={14} color="#8e92ff" />
      <Plane x={0} y={-150}>
        <div style={{ display: "flex", gap: 10 }}>
          {BITS.map((b, i) => {
            const k = e(lt, 0.1 + i * 0.07, 0.6);
            return (
              <div key={i} style={{ opacity: smooth(clamp(k * 2)), transform: `translate3d(0, ${(1 - k) * -100}px, ${(1 - k) * -300}px)` }}>
                <Cell v={String(b)} size={90} on={b === 1 && glow > 0.3} />
              </div>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={-20}>
        <div style={{ display: "flex", gap: 10 }}>
          {PV.map((v, i) => (
            <div key={v} style={{ width: 90, textAlign: "center", ...mono(v > 99 ? 38 : 44, BITS[i] === 1 && glow > 0.3 ? C.orange : "#6f6a78", 800), opacity: BITS[i] === 1 ? 0.6 + 0.4 * glow : 0.5 }}>{v}</div>
          ))}
        </div>
      </Plane>
      <Plane x={0} y={190} opacity={e(lt, 2.0, 0.6)}>
        <div style={mono(76, C.cream, 800)}><span style={{ color: C.orange }}>64</span> + <span style={{ color: C.orange }}>1</span></div>
      </Plane>
      <Plane x={0} y={330} opacity={sum} z={(1 - sum) * -400} scale={1 + (1 - sum) * 0.3}>
        <div style={{ ...mono(200, C.orange, 800), fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 500 }}>{total}</div>
      </Plane>
    </World>
  );
};

/* ---- 6: ASCII ---- */
const Ascii: React.FC = () => {
  const { lt } = useScene();
  const row = (at: number, bits: string, dec: string, ch: string, y: number, hi: boolean) => {
    const k = e(lt, at, 0.8);
    return (
      <Plane x={0} y={y} z={(1 - k) * -300} ry={(1 - k) * 30} opacity={smooth(clamp(k * 2))}>
        <div style={{ display: "flex", alignItems: "center", gap: 0, width: 880, height: 150, borderRadius: 26, border: `2px solid ${hi ? C.orange : "rgba(142,146,255,0.4)"}`, background: hi ? "rgba(251,99,62,0.12)" : "rgba(255,255,255,0.05)", overflow: "hidden" }}>
          <div style={{ flex: 1.9, textAlign: "center", ...mono(48, C.cream, 700) }}>{bits}</div>
          <div style={{ flex: 0.9, textAlign: "center", borderLeft: "1.5px solid rgba(255,255,255,0.15)", ...mono(60, C.orangeSoft, 800), lineHeight: "150px" }}>{dec}</div>
          <div style={{ flex: 0.9, textAlign: "center", borderLeft: "1.5px solid rgba(255,255,255,0.15)", ...mono(90, C.orange, 800), lineHeight: "150px" }}>{ch}</div>
        </div>
      </Plane>
    );
  };
  return (
    <World keys={tilt(31.2, 34.8, 3, -2, 1, 40, -80)}>
      <Floaters chars="01AaSCII" seed={27} count={12} color="#8e92ff" />
      <Plane x={0} y={-130} opacity={e(lt, 0.1, 0.5)}>
        <div style={{ display: "flex", width: 880, ...mono(30, "#9d98a4", 600) }}>
          <div style={{ flex: 1.9, textAlign: "center" }}>binary</div><div style={{ flex: 0.9, textAlign: "center" }}>number</div><div style={{ flex: 0.9, textAlign: "center" }}>letter</div>
        </div>
      </Plane>
      {row(0.2, "100 0001", "65", "A", 10, true)}
      {row(1.4, "110 0001", "97", "a", 190, false)}
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"How does a chip\nstore the letter *A?*"} at={0.15} out={2.9} size={96} accent={C.blueLight} style={head(SAFE.top - 30)} />
    </Scene>
    <Scene a={3} b={9}>
      <Kinetic text={"A transistor\nis a *switch*"} at={3.2} out={8.6} size={92} accent={C.blueLight} style={head()} />
      <Transistor />
    </Scene>
    <Scene a={9} b={14.4}>
      <Kinetic text={"Two voltages.\nTwo *symbols.*"} at={9.2} out={14.0} size={92} accent={C.blueLight} style={head()} />
      <Ruler />
    </Scene>
    <Scene a={14.4} b={19.8}>
      <Kinetic text={"One bit.\nEight bits = *byte.*"} at={14.6} out={19.4} size={92} accent={C.blueLight} style={head()} />
      <ByteBuild />
    </Scene>
    <Scene a={19.8} b={25.2}>
      <Kinetic text={"Each place\n*doubles*"} at={20.0} out={24.8} size={92} accent={C.blueLight} style={head()} />
      <Places />
    </Scene>
    <Scene a={25.2} b={31.2}>
      <Kinetic text={"01000001 = 64 + 1\n= *65*"} at={25.4} out={30.8} size={88} accent={C.blueLight} style={head()} />
      <Sum />
    </Scene>
    <Scene a={31.2} b={34.8}>
      <Kinetic text={"Agreed table:\n65 = *A*"} at={31.4} out={34.4} size={92} accent={C.blueLight} style={head()} />
      <Ascii />
      <Fade at={32.6} out={34.5} style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 40, color: "#e8e3ea" }}>Meaning comes from the encoding.</Fade>
    </Scene>
    <Scene a={34.8} b={38.4} exit={0.01}>
      <EndCard at={35.0} tagline={"More at *DevFoundy Academy*"} url />
    </Scene>
  </VideoFrame>
);
