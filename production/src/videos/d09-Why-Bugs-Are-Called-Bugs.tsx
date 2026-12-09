import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, easeOutExpo, easeInOutCubic, easeOutBack, smooth, lerp, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d09-Why-Bugs-Are-Called-Bugs.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const AMBER = "#f2c36b", PAPER = "#e9dcc0", PAPER2 = "#d9c9a6", INK = "#2b2118", RED = "#ff5d4d", GREEN = "#5bd47f";
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };
const P3: React.CSSProperties = { transformStyle: "preserve-3d" };
const NW: React.CSSProperties = { whiteSpace: "nowrap" };

/** Stylised moth (flat vector). `flap` 0..1 openness. */
const Moth: React.FC<{ size?: number; flap?: number; tone?: string }> = ({ size = 220, flap = 1, tone = "#cdb892" }) => (
  <svg width={size} height={size * 0.8} viewBox="0 0 200 160" style={{ overflow: "visible" }}>
    <g transform="translate(100 80)">
      <g transform={`scale(${0.25 + 0.75 * flap} 1)`}>
        <ellipse cx="-52" cy="-26" rx="56" ry="30" transform="rotate(-18 -52 -26)" fill={tone} stroke={INK} strokeWidth="3" />
        <ellipse cx="52" cy="-26" rx="56" ry="30" transform="rotate(18 52 -26)" fill={tone} stroke={INK} strokeWidth="3" />
        <ellipse cx="-38" cy="22" rx="38" ry="24" transform="rotate(14 -38 22)" fill="#b69f78" stroke={INK} strokeWidth="3" />
        <ellipse cx="38" cy="22" rx="38" ry="24" transform="rotate(-14 38 22)" fill="#b69f78" stroke={INK} strokeWidth="3" />
        <circle cx="-62" cy="-30" r="8" fill="#6d5a3d" /><circle cx="62" cy="-30" r="8" fill="#6d5a3d" />
        <circle cx="-34" cy="14" r="6" fill="#6d5a3d" /><circle cx="34" cy="14" r="6" fill="#6d5a3d" />
      </g>
      <ellipse cx="0" cy="4" rx="11" ry="42" fill="#5b4a33" stroke={INK} strokeWidth="3" />
      <circle cx="0" cy="-42" r="12" fill="#5b4a33" stroke={INK} strokeWidth="3" />
      <path d="M-4 -52 Q-22 -80 -40 -78 M4 -52 Q22 -80 40 -78" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  </svg>
);

const Relay: React.FC<{ on: boolean; w?: number }> = ({ on, w = 118 }) => (
  <div style={{ width: w, height: w * 1.3, borderRadius: 10, background: "linear-gradient(180deg, #4a3a28, #2e2318)", border: `2px solid ${on ? AMBER : "#6b563c"}`, position: "relative", boxShadow: on ? `0 0 26px ${AMBER}66` : "0 10px 24px rgba(0,0,0,0.5)" }}>
    <div style={{ position: "absolute", left: w * 0.18, right: w * 0.18, top: w * 0.5, height: w * 0.55, borderRadius: 8, background: "repeating-linear-gradient(180deg, #b87a3c 0 5px, #7a4f26 5px 9px)" }} />
    <div style={{ position: "absolute", left: w * 0.2, top: w * 0.16, width: w * 0.14, height: w * 0.14, borderRadius: w, background: on ? "#ffe3a1" : "#8a8f99" }} />
    <div style={{ position: "absolute", right: w * 0.2, top: w * 0.16 + (on ? 0 : w * 0.06), width: w * 0.14, height: w * 0.14, borderRadius: w, background: on ? "#ffe3a1" : "#8a8f99" }} />
  </div>
);

/** Parchment page with ruled lines. */
const Page: React.FC<{ w: number; h: number; children?: React.ReactNode; rot?: number }> = ({ w, h, children, rot = 0 }) => (
  <div style={{ width: w, height: h, background: `linear-gradient(160deg, ${PAPER} 0%, ${PAPER2} 100%)`, borderRadius: 8, boxShadow: "0 40px 90px rgba(0,0,0,0.6), inset 0 0 80px rgba(120,80,30,0.25)", position: "relative", transform: `rotate(${rot}deg)`, overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(180deg, transparent 0 53px, rgba(60,40,20,0.22) 53px 55px)", backgroundPosition: "0 36px" }} />
    {children}
  </div>
);

/* ---------- HOOK ---------- */
const Hook: React.FC = () => {
  const t = useT();
  const k = e(t, 0.05, 0.8);
  const flap = 0.5 + 0.5 * Math.cos(t * 26);
  const x = Math.sin(t * 2.3) * 40 + (1 - k) * 380, y = -30 + Math.cos(t * 3.1) * 22 - (1 - k) * 200;
  const keys: CamKey[] = [{ t: 0, x: 40, y: -80, z: -200, ry: -8, rx: 6, rz: 2 }, { t: 3, x: -30, y: -100, z: 60, ry: 6, rx: -2, rz: -1 }];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={9} count={10} color={AMBER} size={140} />
      <Plane x={0} y={260} z={-120} opacity={0.9}><Relay on={Math.sin(t * 9) > 0} w={150} /></Plane>
      <Plane x={x} y={y} z={80} rz={Math.sin(t * 2.3) * 14} scale={1.5} opacity={k}><Moth flap={flap} /></Plane>
    </World>
  );
};

/* ---------- S1: Edison letter ---------- */
const Letter: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.2, 1.0);
  const ul = e(lt, 2.4, 0.9);
  const keys: CamKey[] = [
    { t: 3, x: -90, y: -90, z: -260, ry: 10, rx: 4, rz: -1 },
    { t: 6, x: 20, y: -110, z: -40, ry: -3, rx: 0 },
    { t: 9, x: 90, y: -120, z: 110, ry: -9, rx: -2, rz: 1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={10} count={10} color={AMBER} size={140} />
      <Plane x={0} y={-10} z={(1 - k) * -500} rx={(1 - k) * 40} rz={-3} opacity={k} style={P3}>
        <Page w={720} h={860}>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", left: 60, top: 70 + i * 54, width: 380 + (i % 2) * 120, height: 8, borderRadius: 4, background: "rgba(43,33,24,0.5)", opacity: e(lt, 0.6 + i * 0.2, 0.5) }} />)}
          <div style={{ position: "absolute", left: 56, top: 330, fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 190, color: INK, opacity: e(lt, 1.7, 0.6), ...NW }}>Bugs</div>
          <div style={{ position: "absolute", left: 58, top: 548, height: 10, width: 400 * ul, borderRadius: 5, background: "#b8321c" }} />
          {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 60, top: 640 + i * 54, width: 520 - i * 90, height: 8, borderRadius: 4, background: "rgba(43,33,24,0.5)", opacity: e(lt, 1.0 + i * 0.2, 0.5) }} />)}
        </Page>
      </Plane>
      <Plane x={170} y={-250} z={90} rz={5} opacity={e(lt, 3.2, 0.7)}>
        <div style={{ ...NW, fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 40, color: "#b8321c", background: "#f6ecd3", padding: "10px 22px", borderRadius: 6, boxShadow: "0 14px 30px rgba(0,0,0,0.4)" }}>Edison, 1878</div>
      </Plane>
      <Plane x={0} y={440} z={(1 - e(lt, 3.8, 0.7)) * -200} opacity={e(lt, 3.8, 0.7)}><Chip text="faults and difficulties" color={AMBER} size={36} /></Plane>
      <Plane x={0} y={520} opacity={e(lt, 4.4, 0.7)}><div style={{ ...NW, fontFamily: FONT_MONO, fontSize: 28, color: "#9d98a4" }}>letter cited by Wikipedia</div></Plane>
    </World>
  );
};

/* ---------- S2: calendar + Mark II ---------- */
const Date1947: React.FC = () => {
  const { lt } = useScene();
  const flip = easeInOutCubic(clamp((lt - 0.6) / 0.9));
  const k = e(lt, 0.1, 0.8);
  const rack = e(lt, 2.0, 0.9);
  const keys: CamKey[] = [
    { t: 9, x: 110, y: -150, z: -200, ry: -12, rx: 6, rz: 2 },
    { t: 12, x: -20, y: -170, z: 10, ry: 3, rx: -1 },
    { t: 15, x: -110, y: -190, z: 150, ry: 10, rx: -4, rz: -1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={11} count={10} color={AMBER} size={140} />
      <Plane x={0} y={-265} z={(1 - k) * -400} opacity={k} style={P3}>
        <div style={{ width: 560, height: 340, borderRadius: 22, background: PAPER, boxShadow: "0 40px 90px rgba(0,0,0,0.6)", overflow: "hidden", position: "relative", transform: `rotateX(${-flip * 0 }deg)` }}>
          <div style={{ height: 84, background: "#b8321c", color: "#fbeedb", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 44, letterSpacing: "0.2em" }}>SEPTEMBER</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 84, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 40, perspective: 800 }}>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 190, color: INK, transform: `rotateX(${-flip * 0}deg)`, opacity: 1 }}>{flip < 0.5 ? 8 : 9}</div>
            <div style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 120, color: "#b8321c", opacity: smooth(clamp((flip - 0.5) * 3)) }}>1947</div>
          </div>
        </div>
      </Plane>
      <Plane x={0} y={115} z={(1 - rack) * -500} rx={14 - (1 - rack) * 30} opacity={rack} style={P3}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 118px)", gap: 18 }}>
          {Array.from({ length: 18 }, (_, i) => <Relay key={i} w={118} on={Math.sin(lt * 7 + i * 1.9 + (i % 3) * 2) > 0.2} />)}
        </div>
      </Plane>
      <Plane x={0} y={395} opacity={e(lt, 1.6, 0.7)} z={(1 - e(lt, 1.6, 0.7)) * -200}><Chip text="Harvard University · Cambridge, MA" color={AMBER} size={32} /></Plane>
      <Plane x={0} y={465} opacity={e(lt, 2.6, 0.7)}><Chip text="Harvard Mark II · relay machine" color={C.blueLight} size={32} /></Plane>
    </World>
  );
};

/* ---------- S3: moth in a relay ---------- */
const Metal: React.CSSProperties = { background: "linear-gradient(180deg, #c8ced9 0%, #7d8595 60%, #565d6b 100%)", border: "3px solid #3b414d" };
const Stuck: React.FC = () => {
  const { lt } = useScene();
  const arrive = e(lt, 0.9, 1.0);
  const twIn = easeInOutCubic(clamp((lt - 3.6) / 0.8));
  const pinch = easeInOutCubic(clamp((lt - 4.3) / 0.3));
  const twOut = easeInOutCubic(clamp((lt - 4.8) / 0.9));
  const tx = lerp(620, 0, twIn) + twOut * 640;
  const mothX = lt < 4.8 ? (1 - arrive) * 300 : twOut * 640;
  const mothY = lt < 4.8 ? -(1 - arrive) * 420 : -twOut * 80;
  const mothO = lt < 5.9 ? 1 : 0;
  const bad = lt > 2.2 && lt < 5.1;
  const good = lt >= 5.1;
  const flap = lt < 1.9 ? 0.5 + 0.5 * Math.cos(lt * 26) : 0.15;
  const keys: CamKey[] = [
    { t: 15, x: 0, y: -80, z: -120, ry: 0, rx: 4 },
    { t: 17.5, x: 0, y: -60, z: 240, ry: 0, rx: 0 },
    { t: 21, x: 0, y: -90, z: 360, ry: -3, rx: -1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={12} count={8} color={AMBER} size={140} />
      <Plane x={-250} y={20} z={0} rz={-4}><div style={{ ...Metal, width: 360, height: 70, borderRadius: 14 }} /></Plane>
      <Plane x={-90} y={60} z={0}><div style={{ ...Metal, width: 120, height: 150, borderRadius: 14 }} /></Plane>
      <Plane x={250} y={20} z={0} rz={4}><div style={{ ...Metal, width: 360, height: 70, borderRadius: 14 }} /></Plane>
      <Plane x={90} y={60} z={0}><div style={{ ...Metal, width: 120, height: 150, borderRadius: 14 }} /></Plane>
      <Plane x={0} y={260} z={-30}><div style={{ width: 560, height: 120, borderRadius: 16, background: "repeating-linear-gradient(90deg, #b87a3c 0 10px, #7a4f26 10px 18px)", border: "3px solid #3b2a18" }} /></Plane>
      {/* spark when stuck */}
      {bad && Math.sin(lt * 25) > 0.2 && <Plane x={0} y={20} z={20}><div style={{ width: 24, height: 24, borderRadius: 24, background: "#fff", boxShadow: `0 0 40px 18px ${AMBER}` }} /></Plane>}
      <Plane x={mothX} y={20 + mothY} z={40} rz={lt < 4.8 ? (1 - arrive) * 30 : 0} scale={0.95} opacity={mothO * smooth(clamp(lt / 0.5))}><Moth flap={flap} size={230} /></Plane>
      {/* tweezers */}
      {lt > 3.5 && lt < 6 && (
        <Plane x={tx} y={20 + mothY * 0.0} z={70}>
          <div style={{ position: "relative", width: 0, height: 0 }}>
            <div style={{ position: "absolute", left: 0, top: -9 - (1 - pinch) * 14, width: 520, height: 10, borderRadius: 5, background: "#d3d8e2", border: "2px solid #3b414d", transformOrigin: "0 50%", transform: `rotate(${-(1 - pinch) * 2.2}deg)` }} />
            <div style={{ position: "absolute", left: 0, top: 4 + (1 - pinch) * 14, width: 520, height: 10, borderRadius: 5, background: "#d3d8e2", border: "2px solid #3b414d", transformOrigin: "0 50%", transform: `rotate(${(1 - pinch) * 2.2}deg)` }} />
          </div>
        </Plane>
      )}
      <Plane x={0} y={-290} opacity={e(lt, 0.3, 0.7)}><div style={{ ...NW, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 32, color: "#9d98a4", letterSpacing: "0.12em" }}>RELAY CONTACTS</div></Plane>
      <Plane x={0} y={400} opacity={e(lt, 0.5, 0.6)}>
        <div style={{ display: "flex", gap: 22, alignItems: "center", ...NW }}>
          <span style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: C.cream }}>OUTPUT</span>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 44, padding: "8px 28px", borderRadius: 12, border: `3px solid ${good ? GREEN : bad ? RED : "#6b6770"}`, color: good ? GREEN : bad ? RED : "#9d98a4", background: good ? "#5bd47f1c" : bad ? "#ff5d4d1c" : "transparent" }}>{good ? "✓ OK" : bad ? "✕ WRONG" : "…"}</div>
        </div>
      </Plane>
    </World>
  );
};

/* ---------- S4: logbook ---------- */
const Log: React.FC = () => {
  const { lt } = useScene();
  const words = ["First", "actual", "case", "of", "bug", "being", "found."];
  const k = e(lt, 0.2, 1.0);
  const moth = e(lt, 1.2, 0.7);
  const keys: CamKey[] = [
    { t: 21, x: -100, y: -100, z: -260, ry: 12, rx: 8, rz: -2 },
    { t: 24, x: 20, y: -120, z: -20, ry: -2, rx: 1 },
    { t: 27, x: 100, y: -130, z: 120, ry: -9, rx: -3, rz: 1.5 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={13} count={10} color={AMBER} size={140} />
      <Plane x={0} y={20} z={(1 - k) * -500} rx={(1 - k) * 30} rz={1.5} opacity={k} style={P3}>
        <Page w={780} h={880}>
          <div style={{ position: "absolute", left: 56, top: 26, ...NW, fontFamily: FONT_MONO, fontSize: 30, fontWeight: 700, color: "rgba(43,33,24,0.55)", letterSpacing: "0.12em" }}>LOGBOOK</div>
          {[0, 1].map((i) => <div key={i} style={{ position: "absolute", left: 56, top: 128 + i * 54, width: 420 - i * 80, height: 8, borderRadius: 4, background: "rgba(43,33,24,0.45)" }} />)}
          {/* taped moth */}
          <div style={{ position: "absolute", left: 470, top: 90, transform: `scale(${0.7 + 0.3 * moth}) rotate(-8deg)`, opacity: moth }}>
            <Moth size={210} flap={0.2} tone="#b9a47d" />
            <div style={{ position: "absolute", left: -6, top: 36, width: 230, height: 40, background: "rgba(255,244,200,0.55)", border: "1px solid rgba(120,100,50,0.4)", transform: "rotate(-4deg)" }} />
          </div>
          <div style={{ position: "absolute", left: 56, top: 360, width: 668, lineHeight: 1.12, fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 88, color: INK }}>
            {words.map((w, i) => <span key={i} style={{ display: "inline-block", marginRight: 22, opacity: e(lt, 2.0 + i * 0.32, 0.4), transform: `translateY(${(1 - e(lt, 2.0 + i * 0.32, 0.4)) * 20}px)` }}>{w}</span>)}
          </div>
          {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 56, top: 720 + i * 54, width: 500 - i * 120, height: 8, borderRadius: 4, background: "rgba(43,33,24,0.4)" }} />)}
        </Page>
      </Plane>
      <Plane x={0} y={500} opacity={e(lt, 1.0, 0.7)}><div style={{ ...NW, fontFamily: FONT_MONO, fontSize: 28, color: "#9d98a4" }}>stylised recreation, not the original page</div></Plane>
    </World>
  );
};

/* ---------- S5: lecture ---------- */
const Lecture: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.15, 0.9);
  const beam = e(lt, 0.4, 0.9);
  const keys: CamKey[] = [
    { t: 27, x: 120, y: -90, z: -240, ry: -14, rx: 6, rz: 2 },
    { t: 29.5, x: 0, y: -120, z: 0, ry: 0, rx: 0 },
    { t: 31.5, x: -80, y: -120, z: 120, ry: 8, rx: -2, rz: -1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={14} count={10} color={AMBER} size={140} />
      {/* projection screen with the log page */}
      <Plane x={110} y={-80} z={(1 - k) * -500 - 60} ry={-10} opacity={k} style={P3}>
        <div style={{ width: 600, height: 500, borderRadius: 10, background: "#14131a", border: "3px solid #3a383d", boxShadow: `0 0 120px ${AMBER}33`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ transform: "scale(0.62)" }}><Page w={780} h={640}>
            <div style={{ position: "absolute", left: 56, top: 120, ...NW, fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 80, color: INK }}>First actual case…</div>
            <div style={{ position: "absolute", left: 420, top: 330 }}><Moth size={200} flap={0.2} tone="#b9a47d" /></div>
          </Page></div>
        </div>
      </Plane>
      {/* light cone */}
      <Plane x={110} y={170} z={-40} opacity={0.18 * beam}><div style={{ width: 760, height: 360, background: `linear-gradient(180deg, ${AMBER}, transparent)`, clipPath: "polygon(30% 0, 70% 0, 100% 100%, 0 100%)" }} /></Plane>
      {/* speaker silhouette + lectern */}
      <Plane x={-300} y={110} z={(1 - k) * -300 + 40} opacity={k}>
        <svg width="320" height="560" viewBox="0 0 320 560">
          <circle cx="150" cy="90" r="58" fill="#2a2733" />
          <path d="M70 560 L82 250 Q150 190 218 250 L240 560 Z" fill="#2a2733" />
          <path d="M92 250 Q60 330 40 420" stroke="#2a2733" strokeWidth="34" fill="none" strokeLinecap="round" />
          <rect x="30" y="400" width="250" height="160" rx="10" fill="#1d1b24" stroke="#3a383d" strokeWidth="3" />
        </svg>
      </Plane>
      <Plane x={0} y={470} opacity={e(lt, 1.0, 0.7)} z={(1 - e(lt, 1.0, 0.7)) * -200}><Chip text="Grace Hopper, public lectures" color={AMBER} size={32} /></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} brandUntil={0}>
    <Scene a={0} b={3} enter={0}>
      <Kinetic text={"Was the first computer\nbug a real *bug?*"} at={0.1} out={2.6} size={82} style={head} accent={AMBER} />
      <Hook />
    </Scene>
    <Scene a={3} b={9}>
      <Kinetic text={"“Bug” was\n*engineer slang* first"} at={3.15} out={8.5} size={82} style={head} accent={AMBER} />
      <Letter />
    </Scene>
    <Scene a={9} b={15}>
      <Kinetic text={"9 September\n*1947*"} at={9.15} out={14.5} size={92} style={head} accent={AMBER} />
      <Date1947 />
    </Scene>
    <Scene a={15} b={21}>
      <Kinetic text={"A moth in\na *relay*"} at={15.15} out={20.5} size={92} style={head} accent={AMBER} />
      <Stuck />
    </Scene>
    <Scene a={21} b={27}>
      <Kinetic text={"“First actual case of\nbug being *found*”"} at={21.15} out={26.5} size={74} style={head} accent={AMBER} />
      <Log />
    </Scene>
    <Scene a={27} b={31.5}>
      <Kinetic text={"Hopper helped\n*popularise* the story"} at={27.15} out={29.1} size={76} style={head} accent={AMBER} />
      <Kinetic text={"The moth was the\nfirst *literal* bug."} at={30} size={80} style={head} accent={AMBER} />
      <Lecture />
    </Scene>
    <Scene a={31.5} b={35.5} exit={0.01}>
      <EndCard at={31.7} tagline={"Tech history, *explained.*"} />
    </Scene>
  </VideoFrame>
);
