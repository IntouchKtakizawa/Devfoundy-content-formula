import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, easeInOutCubic, easeOutExpo, mulberry32, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, driftKeys } from "../kit/Camera";
import type { CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import { Globe, FlatMap, SatelliteIcon, Seabed, ROUTES } from "./d18-How-The-Internet-Crosses-Oceans.parts";
import meta from "./d18-How-The-Internet-Crosses-Oceans.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const BL = "#8fb7ef";
const BEAT = 60 / M.bpm;
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;
const T = (n: number) => n * BEAT; // time of beat n

/** Marine snow: deterministic specks drifting up through the frame. */
const Snow: React.FC<{ seed?: number }> = ({ seed = 1 }) => {
  const t = useT();
  const items = React.useMemo(() => { const r = mulberry32(seed * 13 + 3); return Array.from({ length: 40 }, () => ({ x: r() * 1080, y: r() * 1920, s: 2 + r() * 5, v: 10 + r() * 30, p: r() * 6 })); }, [seed]);
  return (
    <>
      {items.map((d, i) => (
        <div key={i} style={{ position: "absolute", left: d.x + Math.sin(t * 0.5 + d.p) * 16, top: (((d.y - t * d.v) % 1920) + 1920) % 1920, width: d.s, height: d.s, borderRadius: d.s, background: "#c9dcf5", opacity: 0.12 + 0.2 * Math.abs(Math.sin(t + d.p)) }} />
      ))}
    </>
  );
};

/* ---------- 0: HOOK ---------- */
const Hook: React.FC = () => {
  const t = useT();
  return (
    <>
      <Seabed t={t + 2} horizon={900} speed={420} pulseSpeed={1500} />
      <Snow seed={1} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 700, background: "linear-gradient(180deg, rgba(4,12,22,0.75), transparent)" }} />
    </>
  );
};

/* ---------- 1: not satellites ---------- */
const GlobeScene: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const prog = ROUTES.map((_, i) => (i < 8 ? e(lt, 0.8 + i * 0.22, 0.9) : 0));
  const k = e(lt, 0.2, 1.0);
  const sat = 1 - smooth(clamp((lt - 1.6) / 1.0)) * 0.9;
  const n = Math.round(99 * easeOutExpo(clamp((lt - 1.4) / 1.6)));
  return (
    <>
      <World keys={[{ t: T(5), x: -60, y: -90 - 40, z: 120, ry: 6, rx: 2 }, { t: T(9), x: 20, y: -100, z: -20, ry: -2, rx: 0 }, { t: T(13), x: 60, y: -100 + 20, z: -150, ry: -7, rx: -2 }]}>
        <Plane x={0} y={-215} z={(1 - k) * -700} rx={(1 - k) * -40} opacity={clamp(k * 2)}>
          <Globe R={262} lon0={-62 + lt * 12} prog={prog} t={t} />
        </Plane>
        <Plane x={345} y={-430 + Math.sin(lt * 1.3) * 12} z={60} opacity={e(lt, 0.4, 0.5) * sat}>
          <SatelliteIcon size={96} />
        </Plane>
        <Plane x={0} y={190} z={(1 - e(lt, 1.2, 0.8)) * -300} opacity={e(lt, 1.2, 0.6)}>
          <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 20 }}>
              <span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 54, color: C.orangeSoft }}>over</span>
              <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 150, color: C.cream, letterSpacing: "-0.05em", lineHeight: 1 }}>{n}%</span>
            </div>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 40, color: "#d8d3de", marginTop: 6 }}>of intercontinental data</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#8c9bb3", marginTop: 12, letterSpacing: "0.04em" }}>TeleGeography, 2023 fact-check</div>
          </div>
        </Plane>
      </World>
    </>
  );
};

/* ---------- 2: light pulses in fibre ---------- */
const BITS = "10110010011101001011".split("");
const Fibre: React.FC = () => {
  const { lt } = useScene();
  const SP = 130;
  const off = (lt * 230) % (SP * BITS.length);
  const k = e(lt, 0.1, 0.8);
  const slots = Array.from({ length: 18 }, (_, i) => i);
  return (
    <World keys={[{ t: T(13), x: 220, y: -150, z: -60, ry: -22, rx: 4 }, { t: T(20), x: -120, y: -110, z: 120, ry: -8, rx: 0 }]}>
      <Plane x={0} y={-170} ry={-26} rz={-3} z={(1 - k) * -400} opacity={k}>
        <div style={{ position: "relative", width: 1800, height: 150 }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 75, background: "linear-gradient(180deg, rgba(190,220,255,0.30), rgba(120,170,230,0.08) 45%, rgba(190,220,255,0.22))", border: "2px solid rgba(190,220,255,0.35)", boxShadow: "0 30px 80px rgba(0,0,0,0.5), inset 0 0 40px rgba(143,183,239,0.15)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 71, height: 8, background: "rgba(251,99,62,0.25)" }} />
          {slots.map((i) => {
            const idx = (i + Math.floor(off / SP)) % BITS.length;
            const x = i * SP - (off % SP) + 20;
            const on = BITS[idx] === "1";
            return (
              <React.Fragment key={i}>
                {on ? <div style={{ position: "absolute", left: x, top: 50, width: 90, height: 50, borderRadius: 30, background: "#ffe3c4", boxShadow: "0 0 50px 16px rgba(251,99,62,0.65)" }} /> : <div style={{ position: "absolute", left: x + 38, top: 68, width: 14, height: 14, borderRadius: 14, background: "rgba(255,255,255,0.18)" }} />}
                <div style={{ position: "absolute", left: x - 10, top: 190, width: 100, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 84, color: on ? C.orangeSoft : "#59647a" }}>{BITS[idx]}</div>
              </React.Fragment>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={270} opacity={e(lt, 1.0, 0.6)} z={(1 - e(lt, 1.0, 0.6)) * -250}>
        <Chip text="each flash is a bit" color={C.orangeSoft} size={36} />
      </Plane>
      <Plane x={0} y={395} opacity={e(lt, 2.2, 0.6)} z={(1 - e(lt, 2.2, 0.6)) * -250}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width={50} height={50} viewBox="0 0 50 50"><circle cx={25} cy={25} r={18} fill="none" stroke={BL} strokeWidth={4} /><circle cx={25} cy={25} r={3} fill={BL} /></svg>
          <span style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 38, color: "#d8d3de", whiteSpace: "nowrap" }}>strand ≈ width of a <span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", color: BL }}>human hair</span></span>
        </div>
      </Plane>
    </World>
  );
};

/* ---------- 3: garden hose ---------- */
const HoseSection: React.FC = () => (
  <svg width={310} height={310} viewBox="-155 -155 310 310">
    <circle r={150} fill="#2f8f5b" />
    <circle r={150} fill="none" stroke="#4fc183" strokeWidth={4} opacity={0.6} />
    <circle r={96} fill="#0b2740" stroke="#1b5a40" strokeWidth={8} />
    <circle r={70} fill="#143a5c" opacity={0.7} />
  </svg>
);
const CableSection: React.FC = () => (
  <svg width={310} height={310} viewBox="-155 -155 310 310">
    <circle r={150} fill="#232c3a" stroke="#4a5a72" strokeWidth={4} />
    <circle r={122} fill="#161c27" />
    {Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 126} cy={Math.sin(a) * 126} r={9} fill="#9aa7bb" />; })}
    <circle r={92} fill="#b9804e" />
    <circle r={72} fill="#2a2f3a" />
    {[[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * Math.PI * 2) * 30, Math.sin((i / 6) * Math.PI * 2) * 30])].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={12} fill="#ffe3c4" stroke="#fb633e" strokeWidth={3} />)}
  </svg>
);
const Profile: React.FC<{ p: number }> = ({ p }) => {
  const seabed = "M0 175 L520 175 Q640 175 700 130 L888 62 L888 250 L0 250 Z";
  return (
    <svg width={888} height={250} viewBox="0 0 888 250" style={{ overflow: "visible" }}>
      <rect x={0} y={20} width={888} height={160} fill="rgba(60,120,190,0.12)" />
      <path d="M0 24 q30 -9 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" fill="none" stroke="#8fb7ef" strokeWidth={4} opacity={0.7} />
      <path d={seabed} fill="#1a2c44" stroke="#3b5578" strokeWidth={3} />
      {/* deep: on the floor */}
      <path d="M0 168 L520 168" pathLength={1} stroke="#ffb482" strokeWidth={9} strokeLinecap="round" strokeDasharray={`${clamp(p * 1.6)} 2`} fill="none" />
      {/* near shore: buried + armoured */}
      <path d="M520 168 Q640 168 698 146 L840 95" pathLength={1} stroke="#fb633e" strokeWidth={11} strokeLinecap="round" strokeDasharray={`${clamp(p * 1.6 - 0.6)} 2`} fill="none" transform="translate(0 24)" />
      <path d="M520 168 Q640 168 698 146 L840 95" pathLength={1} stroke="#17110f" strokeWidth={3} strokeDasharray={`${clamp(p * 1.6 - 0.6) * 0.04} 0.02`} strokeLinecap="butt" fill="none" transform="translate(0 24)" opacity={0.9} />
    </svg>
  );
};
const Hose: React.FC = () => {
  const { lt } = useScene();
  const a = e(lt, 0.2, 0.8), b = e(lt, 0.5, 0.8);
  return (
    <World keys={[{ t: T(20), x: 0, y: -110, z: 80, ry: 8, rx: 3 }, { t: T(24), x: 30, y: -80, z: -40, ry: -5, rx: 0 }, { t: T(27), x: 0, y: -60, z: -120, ry: -9, rx: -2 }]}>
      <Plane x={-215} y={-250} z={(1 - a) * -600} ry={(1 - a) * 60} opacity={a}><HoseSection /></Plane>
      <Plane x={215} y={-250} z={(1 - b) * -600} ry={(1 - b) * -60} opacity={b}><CableSection /></Plane>
      <Plane x={0} y={-250} opacity={e(lt, 1.2, 0.5)}><div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 110, color: C.orangeSoft }}>≈</div></Plane>
      <Plane x={-215} y={-50} opacity={a}><div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 40, color: "#d8d3de", whiteSpace: "nowrap" }}>garden hose</div></Plane>
      <Plane x={215} y={-50} opacity={b}><div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 40, color: C.cream, whiteSpace: "nowrap" }}>undersea cable</div></Plane>
      <Plane x={0} y={190} z={(1 - e(lt, 1.6, 0.8)) * -350} rx={(1 - e(lt, 1.6, 0.8)) * 40} opacity={e(lt, 1.6, 0.6)}>
        <div style={{ position: "relative" }}>
          <Profile p={clamp((lt - 1.8) / 1.6)} />
          <div style={{ position: "absolute", left: 18, top: 52, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 30, color: "#ffb482", opacity: e(lt, 2.2, 0.5), whiteSpace: "nowrap" }}>deep sea: laid on the floor</div>
          <div style={{ position: "absolute", left: 18, top: 96, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 30, color: "#ff8a6a", opacity: e(lt, 3.0, 0.5), whiteSpace: "nowrap" }}>near shore: buried + armoured</div>
        </div>
      </Plane>
    </World>
  );
};

/* ---------- 4: repeaters ---------- */
const Repeaters: React.FC = () => {
  const { lt } = useScene();
  const RX = [-280, 80, 440];
  const X0 = -640, SEG = 360;
  const amp = (x: number) => 1 - 0.72 * (((x - X0) % SEG) / SEG);
  const pulses = [0, 1, 2].map((i) => X0 + ((((lt * 190 + i * 480) % 1440) + 1440) % 1440));
  const k = e(lt, 0.1, 0.8);
  const saw = [X0, ...RX.flatMap((x) => [x - 0.01, x]), 820].map((x) => `${x - X0},${150 - amp(x) * 140}`).join(" ");
  return (
    <World keys={[{ t: T(27), x: -180, y: -140, z: -40, ry: 16, rx: 5 }, { t: T(34), x: 160, y: -90, z: 110, ry: -6, rx: 1 }]}>
      <Plane x={0} y={-250} ry={-14} z={(1 - k) * -500} opacity={k}>
        <div style={{ position: "relative", width: 1500, height: 160 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 74, height: 12, background: "linear-gradient(90deg,#2c3646,#56647a,#2c3646)", borderRadius: 6 }} />
          {RX.map((x, i) => {
            const near = Math.max(...pulses.map((p) => Math.max(0, 1 - Math.abs(p - x) / 90)));
            return (
              <div key={i} style={{ position: "absolute", left: 750 + x - 50, top: 10, width: 100, height: 140, borderRadius: 20, background: "#1b2230", border: `3px solid ${near > 0.2 ? "#ffb482" : "#4a5a72"}`, boxShadow: near > 0.2 ? `0 0 ${60 * near}px ${C.orange}aa` : "0 20px 50px rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width={46} height={70} viewBox="0 0 46 70"><path d="M28 4 L6 40 H22 L16 66 L40 28 H24 Z" fill={near > 0.2 ? "#ffe3c4" : "#6b7a93"} /></svg>
              </div>
            );
          })}
          {pulses.map((p, i) => {
            const a = amp(p);
            const s = 20 + 56 * a;
            return <div key={i} style={{ position: "absolute", left: 750 + p - s / 2, top: 80 - s / 2, width: s, height: s, borderRadius: s, background: "#ffe3c4", opacity: 0.35 + 0.65 * a, boxShadow: `0 0 ${50 * a}px ${18 * a}px rgba(251,99,62,${0.8 * a})` }} />;
          })}
        </div>
      </Plane>
      <Plane x={0} y={-30} ry={-14} opacity={e(lt, 0.9, 0.6)}>
        <div style={{ position: "relative", width: 1500, height: 190 }}>
          <div style={{ position: "absolute", left: 560, top: 0, fontFamily: FONT_MONO, fontSize: 28, color: "#8c9bb3", letterSpacing: "0.06em" }}>SIGNAL STRENGTH</div>
          <svg width={1460} height={190} viewBox="0 0 1460 190" style={{ position: "absolute", left: 30, top: 30, overflow: "visible" }}>
            <polyline points={saw.split(" ").map((s) => { const [x, y] = s.split(","); return `${+x + 0},${+y + 0}`; }).join(" ")} fill="none" stroke="#8fb7ef" strokeWidth={5} strokeLinejoin="round" opacity={0.8} />
            {pulses.map((p, i) => <circle key={i} cx={p - X0} cy={150 - amp(p) * 140} r={10} fill="#ffe3c4" />)}
          </svg>
        </div>
      </Plane>
      <Plane x={0} y={240} opacity={e(lt, 1.8, 0.6)} z={(1 - e(lt, 1.8, 0.6)) * -250}>
        <Chip text="powered along the cable" color={C.orangeSoft} size={36} />
      </Plane>
    </World>
  );
};

/* ---------- 5: cable ship ---------- */
const Ship: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-170 0 L170 0 L205 -52 L-140 -52 Z" fill="#e8e4d8" transform="translate(0 52)" />
    <path d="M-170 52 L170 52 L130 98 L-135 98 Z" fill="#3b4a63" />
    <rect x={-120} y={-8} width={92} height={60} fill="#f7f2e4" />
    <rect x={-100} y={-40} width={58} height={34} fill="#f7f2e4" />
    <rect x={-92} y={-32} width={42} height={14} fill="#1b2a44" />
    <path d="M70 52 L70 -24 L112 52" fill="none" stroke="#fb633e" strokeWidth={8} strokeLinejoin="round" />
    <circle cx={-6} cy={34} r={34} fill="#2a2f3a" stroke="#ffb482" strokeWidth={5} />
    <path d="M-170 52 L-190 38" stroke="#fb633e" strokeWidth={7} strokeLinecap="round" />
  </g>
);
const CableShip: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const repair = clamp((lt - 2.0) / 0.4);
  const scroll = lt < 2.0 ? lt * 150 : 2.0 * 150;
  const q = easeInOutCubic(clamp((lt - 2.6) / 1.5));
  const SY = 150 + Math.sin(t * 1.6) * 5;
  const SX = 520;
  const sea = 150, floor = 400;
  const wave = "M0 " + sea + Array.from({ length: 30 }, (_, i) => ` q 20 ${i % 2 ? 9 : -9} 40 0`).join("");
  // cable behind ship (laid), gap for the cut, rest
  const endX = 470 + 30 * q, endY = floor - 190 * q;
  const k = e(lt, 0.1, 0.8);
  const n = Math.round(170 * easeOutExpo(clamp((lt - 2.9) / 1.2)));
  return (
    <World keys={[{ t: T(34), x: -30, y: -120, z: -50, ry: 4, rx: 3 }, { t: T(41), x: 30, y: -90, z: 70, ry: -3, rx: 0 }]}>
      <Plane x={0} y={-150} z={(1 - k) * -500} opacity={k}>
        <svg width={888} height={470} viewBox="0 0 888 470" style={{ overflow: "visible" }}>
          <rect x={0} y={sea} width={888} height={floor - sea + 60} fill="rgba(60,120,190,0.16)" />
          <path d={wave} fill="none" stroke="#8fb7ef" strokeWidth={5} opacity={0.8} />
          <path d={`M0 ${floor + 10} H888 V470 H0 Z`} fill="#1a2c44" stroke="#3b5578" strokeWidth={3} />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={(((i * 90 - scroll) % 1080) + 1080) % 1080 - 100} cy={floor + 40 + (i % 3) * 14} r={5} fill="#3b5578" />)}
          {/* seabed cable: before the cut */}
          <path d={lt < 2.0 ? `M0 ${floor} H${SX - 340}` : `M0 ${floor} H430 Q470 ${floor} ${endX} ${endY}`} fill="none" stroke="#ffb482" strokeWidth={9} strokeLinecap="round" />
          {lt >= 2.0 && <path d={`M640 ${floor} H888`} fill="none" stroke="#ffb482" strokeWidth={9} strokeLinecap="round" />}
          {lt < 2.0 && <path d={`M${SX - 330} ${floor} C ${SX - 330} ${floor - 100}, ${SX - 200} ${SY + 100}, ${SX - 190} ${SY + 55}`} fill="none" stroke="#ffb482" strokeWidth={9} strokeLinecap="round" />}
          {lt >= 2.0 && <line x1={SX} y1={SY + 55} x2={endX} y2={endY} stroke="#c9dcf5" strokeWidth={3} opacity={repair} strokeDasharray="8 8" />}
          {lt >= 2.0 && repair > 0 && <circle cx={endX} cy={endY} r={11} fill="#ffe3c4" />}
          {lt >= 2.0 && <g opacity={repair}><path d={`M455 ${floor - 24} l30 30 m0 -30 l-30 30`} stroke="#ff5d6c" strokeWidth={7} strokeLinecap="round" opacity={clamp(1 - q * 3)} transform="translate(25 -10)" /></g>}
          <g transform="scale(0.85)" style={{ transformOrigin: "0 0" }}><Ship x={SX / 0.85} y={(SY - 20) / 0.85} /></g>
          <text x={48} y={80} fill="#ffb482" fontFamily={FONT_MONO} fontSize={32} fontWeight={700} letterSpacing={2}>{lt < 2.0 ? "LAYING CABLE" : "REPAIRING A CUT"}</text>
        </svg>
      </Plane>
      <Plane x={0} y={285} opacity={e(lt, 2.7, 0.6)} z={(1 - e(lt, 2.7, 0.6)) * -300}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 130, color: C.cream, letterSpacing: "-0.05em", lineHeight: 1 }}>{n}<span style={{ color: C.orange }}>+</span></div>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 38, color: "#d8d3de" }}>repairs worldwide in 2025</div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#8c9bb3", marginTop: 8 }}>ICPC figure, via ITU</div>
        </div>
      </Plane>
    </World>
  );
};

/* ---------- 6: whole map ---------- */
const MapScene: React.FC = () => {
  const { lt } = useScene();
  const prog = ROUTES.map((_, i) => e(lt, 0.3 + i * 0.12, 0.9));
  const k = e(lt, 0.1, 0.9);
  const swap = smooth(clamp((lt - 2.3) / 0.4));
  const km = (1.5 * easeOutExpo(clamp((lt - 0.7) / 1.3))).toFixed(1);
  return (
    <World keys={[{ t: T(41), x: 60, y: -100, z: 60, ry: 10, rx: 8 }, { t: T(48), x: -40, y: -100, z: -90, ry: -4, rx: 2 }]}>
      <Plane x={0} y={-230} z={(1 - k) * -600} rx={(1 - k) * 50 + 6} opacity={clamp(k * 2)}>
        <FlatMap w={888} prog={prog} />
      </Plane>
      <Plane x={0} y={150} opacity={1 - swap}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap", opacity: e(lt, 0.6, 0.5) }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 150, color: C.cream, letterSpacing: "-0.05em", lineHeight: 1 }}>{km}<span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 64, color: C.orangeSoft, letterSpacing: 0 }}>&nbsp;million km</span></div>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 38, color: "#d8d3de", marginTop: 4 }}>in service</div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#8c9bb3", marginTop: 8 }}>early 2026</div>
        </div>
      </Plane>
      <Plane x={0} y={150} opacity={swap} z={(1 - swap) * -200}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 130, color: C.cream, letterSpacing: "-0.05em", lineHeight: 1 }}>600<span style={{ color: C.orange }}>+</span></div>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 38, color: "#d8d3de", marginTop: 4 }}>active and planned systems tracked</div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#8c9bb3", marginTop: 8 }}>TeleGeography, 2026</div>
        </div>
      </Plane>
    </World>
  );
};

/* ---------- 7: payoff ---------- */
const Payoff: React.FC = () => {
  const t = useT();
  return (
    <>
      <Seabed t={t * 1.3} horizon={760} speed={520} amp={280} pulseSpeed={1900} seedPhase={2} />
      <Snow seed={2} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 760, background: "linear-gradient(180deg, rgba(4,12,22,0.8), transparent)" }} />
    </>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} grid={false}>
    <Scene a={0} b={T(5)} enter={0}>
      <Hook />
      <Kinetic text={"Undersea cables carry\nover *99%* of\nintercontinental data."} at={0} out={T(5) - 0.5} size={72} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={T(5)} b={T(13)}>
      <Kinetic text={"Not satellites.\n*Cables.*"} at={T(5) + 0.2} out={T(13) - 0.5} size={92} style={head} accent={C.orangeSoft} />
      <GlobeScene />
    </Scene>
    <Scene a={T(13)} b={T(20)}>
      <Kinetic text={"Data travels as\n*light pulses.*"} at={T(13) + 0.2} out={T(20) - 0.5} size={92} style={head} accent={C.orangeSoft} />
      <Fibre />
    </Scene>
    <Scene a={T(20)} b={T(27)}>
      <Kinetic text={"As wide as a\n*garden hose.*"} at={T(20) + 0.2} out={T(27) - 0.5} size={92} style={head} accent={C.orangeSoft} />
      <Hose />
    </Scene>
    <Scene a={T(27)} b={T(34)}>
      <Kinetic text={"Repeaters boost\nthe *fading light.*"} at={T(27) + 0.2} out={T(34) - 0.5} size={86} style={head} accent={C.orangeSoft} />
      <Repeaters />
    </Scene>
    <Scene a={T(34)} b={T(41)}>
      <Kinetic text={"Ships lay and\n*repair* cable."} at={T(34) + 0.2} out={T(41) - 0.5} size={92} style={head} accent={C.orangeSoft} />
      <CableShip />
    </Scene>
    <Scene a={T(41)} b={T(48)}>
      <Kinetic text={"A planet-sized\n*network.*"} at={T(41) + 0.2} out={T(48) - 0.5} size={92} style={head} accent={C.orangeSoft} />
      <MapScene />
    </Scene>
    <Scene a={T(48)} b={T(58)}>
      <Payoff />
      <Kinetic text={"Message another\n*continent?*"} at={T(48) + 0.2} out={T(48) + 3.0} size={92} style={head} accent={C.orangeSoft} />
      <Kinetic text={"Your data mostly rides\n*light through glass*\non the *seabed.*"} at={T(48) + 3.3} out={T(58) - 0.5} size={76} style={head} accent={C.orangeSoft} />
    </Scene>
    <Scene a={T(58)} b={40} exit={0.01}>
      <EndCard at={T(58) + 0.2} tagline={"Learn the technology.\n*Build the future.*"} />
    </Scene>
  </VideoFrame>
);
