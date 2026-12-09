import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, easeOutExpo, easeInOutCubic, smooth, lerp, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, type CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d24-How-Technology-Connects-The-World.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const GOLD = "#f2c36b";
const WARM = "#ffb482";
const BY = -90;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const head: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };
const mono = (size: number, color: string = C.cream, w = 600): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: w, fontSize: size, color, whiteSpace: "nowrap" });
const Shade: React.FC = () => <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 560, background: "linear-gradient(to bottom, rgba(13,10,8,0.8) 0%, rgba(13,10,8,0.4) 65%, transparent 100%)", pointerEvents: "none" }} />;
const cin = (a: number, b: number, dir: 1 | -1 = 1): CamKey[] => [
  { t: a, x: -46 * dir, y: BY, z: 140, ry: 2.4 * dir, rx: 1 },
  { t: (a + b) / 2, x: 0, y: BY - 6, z: 10, ry: 0, rx: 0 },
  { t: b, x: 46 * dir, y: BY, z: -110, ry: -2.4 * dir, rx: -1 },
];

/* warm light + falling soft particles */
const Glow: React.FC = () => {
  const t = useT();
  const f = 0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 1.1);
  return <div style={{ position: "absolute", inset: 0, background: `radial-gradient(900px 700px at 8% 96%, ${WARM}${Math.round(46 * f).toString(16).padStart(2, "0")} 0%, transparent 65%), radial-gradient(800px 600px at 96% 4%, ${GOLD}2a 0%, transparent 65%)`, pointerEvents: "none" }} />;
};
const Snow: React.FC = () => {
  const t = useT();
  const ps = React.useMemo(() => {
    const r = mulberry32(2424);
    return Array.from({ length: 64 }, () => ({ x: r() * 1080, y: r() * 1920, s: 3 + r() * 8, v: 22 + r() * 40, ph: r() * 6.28, o: 0.18 + r() * 0.4, w: r() < 0.3 }));
  }, []);
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {ps.map((p, i) => {
        const y = (((p.y + t * p.v) % 2000) + 2000) % 2000 - 40;
        const x = p.x + Math.sin(t * 0.5 + p.ph) * 34;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: p.s, height: p.s, borderRadius: 99, background: p.w ? "#fff4dc" : GOLD, opacity: p.o * (0.7 + 0.3 * Math.sin(t * 1.4 + p.ph)), filter: p.s > 8 ? "blur(2px)" : undefined }} />;
      })}
    </div>
  );
};

/* persistent timeline */
const STEPS = [
  { y: "1858", a: 3.125 }, { y: "1866", a: 8.125 }, { y: "1876", a: 12.5 }, { y: "1969", a: 16.25 }, { y: "1989", a: 20 }, { y: "Today", a: 24.375 },
];
const Timeline: React.FC = () => {
  const t = useT();
  const vis = smooth(clamp((t - 3.125) / 0.6)) * (1 - smooth(clamp((t - 34.1) / 0.3)));
  if (vis < 0.01) return null;
  const x0 = 150, x1 = 930;
  const gx = (i: number) => x0 + ((x1 - x0) * i) / (STEPS.length - 1);
  const prog = STEPS.reduce((acc, s, i) => (t >= s.a ? i + clamp((t - s.a) / 1) * 0 : acc), 0);
  const fillTo = i2x(t);
  function i2x(tt: number) {
    let v = 0;
    STEPS.forEach((s, i) => { if (i < STEPS.length - 1) { const n = STEPS[i + 1]; if (tt >= s.a) v = i + clamp((tt - s.a) / (n.a - s.a)); } else if (tt >= s.a) v = i; });
    return gx(v);
  }
  void prog;
  return (
    <div style={{ position: "absolute", left: 0, top: 1395, width: 1080, height: 80, opacity: vis }}>
      <div style={{ position: "absolute", left: x0, width: x1 - x0, top: 14, height: 3, background: "rgba(247,242,228,0.16)" }} />
      <div style={{ position: "absolute", left: x0, width: Math.max(0, fillTo - x0), top: 13, height: 5, background: `linear-gradient(90deg, ${WARM}, ${GOLD})`, boxShadow: `0 0 14px ${GOLD}` }} />
      {STEPS.map((s, i) => {
        const k = smooth(clamp((t - s.a) / 0.5));
        const cur = t >= s.a && (i === STEPS.length - 1 || t < STEPS[i + 1].a);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: gx(i) - 12, top: 4, width: 24, height: 24, borderRadius: 99, background: k > 0.5 ? GOLD : "#3a352d", border: `2px solid ${k > 0.5 ? "#fff4dc" : "rgba(247,242,228,0.3)"}`, boxShadow: cur ? `0 0 ${24 + 10 * Math.sin(t * 4)}px ${GOLD}` : k > 0.5 ? `0 0 10px ${GOLD}88` : "none", transform: `scale(${cur ? 1.25 : 1})` }} />
            <div style={{ position: "absolute", left: gx(i) - 60, width: 120, top: 38, textAlign: "center", ...mono(28, cur ? GOLD : "rgba(247,242,228,0.55)", cur ? 700 : 500) }}>{s.y}</div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/* headline year */
const Year: React.FC<{ y: string; sub?: string; at?: number }> = ({ y, sub, at = 0.3 }) => {
  const { lt } = useScene();
  const k = e(lt, at, 0.9);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 520, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 40}px)`, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 170, letterSpacing: "-0.05em", lineHeight: 1, background: `linear-gradient(180deg, #fff4dc 0%, ${GOLD} 60%, ${WARM} 100%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{y}</div>
      {sub && <div style={{ ...mono(36, C.cream, 600), marginTop: 6, letterSpacing: "0.06em" }}>{sub}</div>}
    </div>
  );
};
const SubLabel: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const { lt } = useScene();
  const k = e(lt, at);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1300, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
      <Chip text={text} color={GOLD} size={34} bg="rgba(20,14,8,0.8)" />
    </div>
  );
};

const wave = (w: number, y0: number, amp: number, len: number, ph: number) => {
  let d = `M0 ${y0}`;
  for (let x = 0; x <= w; x += 16) d += ` L${x} ${y0 + Math.sin((x / len) * 6.28 + ph) * amp}`;
  return d + ` L${w} 600 L0 600 Z`;
};

/* ───── hook: two computers, lo ───── */
const Monitor: React.FC<{ label: string; text: string; flick?: number; w?: number }> = ({ label, text, flick = 0, w = 300 }) => (
  <div style={{ width: w, textAlign: "center" }}>
    <div style={{ width: w, height: w * 0.72, borderRadius: 26, background: "#17130f", border: `4px solid ${flick > 0 ? "#ff5d6c" : GOLD}`, boxShadow: `0 0 50px ${flick > 0 ? "#ff5d6c55" : GOLD + "44"}, 0 30px 60px rgba(0,0,0,0.5)`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
      <div style={{ ...mono(w * 0.34, WARM, 800), opacity: 1 - flick * 0.6 }}>{text}<span style={{ opacity: Math.floor(useT() * 2.5) % 2 }}>▌</span></div>
      {flick > 0 && Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: i * (w * 0.08), height: 3, background: "#ff5d6c", opacity: 0.5 * flick * (0.5 + 0.5 * Math.sin(useT() * 40 + i)) }} />)}
    </div>
    <div style={{ width: w * 0.3, height: 20, background: "#2c251c", margin: "0 auto" }} />
    <div style={{ width: w * 0.6, height: 12, borderRadius: 6, background: "#2c251c", margin: "0 auto" }} />
    <div style={{ ...mono(34, C.cream, 700), marginTop: 18, letterSpacing: "0.12em" }}>{label}</div>
  </div>
);
const Lo: React.FC<{ a: number }> = ({ a }) => {
  const t = useT();
  // letters L, O travel from left to right monitor
  return (
    <>
      {["L", "O"].map((ch, i) => {
        const p = clamp((t - a - i * 0.45) / 0.9);
        return (
          <Plane key={ch} x={lerp(-200, 200, easeInOutCubic(p))} y={-30 + Math.sin(p * Math.PI) * -90} z={50} opacity={Math.sin(Math.PI * clamp(p * 1.02)) }>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 120, color: "#fff4dc", textShadow: `0 0 40px ${GOLD}` }}>{ch}</div>
          </Plane>
        );
      })}
    </>
  );
};
const Hook: React.FC = () => {
  const t = useT();
  const k = e(t, 0.2, 0.8);
  const rx = t > 1.1 + 0.45 + 0.9 ? 1 : 0;
  const typed = t > 1.1 ? (t > 1.55 + 0.9 ? "lo" : t > 1.55 ? "l" : "") : "";
  return (
    <World keys={cin(0, 3.125, 1)}>
      <Plane x={-290} y={30} z={20} opacity={k} scale={0.9 + 0.1 * k}><Monitor label="UCLA" text={t > 1.0 ? "lo" : ""} w={310} /></Plane>
      <Plane x={290} y={30} z={20} opacity={k} scale={0.9 + 0.1 * k}><Monitor label="SRI" text={rx ? typed : ""} w={310} /></Plane>
      <Lo a={1.0} />
    </World>
  );
};

/* ───── 1858 ───── */
const Sea: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const cable = e(lt, 1.0, 2.2);
  const bob = Math.sin(t * 1.6) * 8;
  return (
    <>
      <World keys={cin(3.125, 8.125, 1)}>
        <Plane x={0} y={-30} z={0} w={960} h={600}>
          <svg width={960} height={600} viewBox="0 0 960 600" style={{ overflow: "visible" }}>
            <defs>
              <linearGradient id="sea1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b3a52" /><stop offset="1" stopColor="#0f1420" /></linearGradient>
              <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff4dc" /><stop offset="1" stopColor="#fff4dc00" /></radialGradient>
            </defs>
            <circle cx={720} cy={90} r={130} fill="url(#moon)" opacity={0.55} />
            <circle cx={720} cy={90} r={40} fill="#fff4dc" opacity={0.9} />
            <path d={wave(960, 250, 10, 220, t * 1.1)} fill="url(#sea1)" opacity={0.9} />
            {/* ship */}
            <g transform={`translate(${300 - (1 - e(lt, 0.2, 1.2)) * 220} ${240 + bob}) rotate(${Math.sin(t * 1.6) * 2})`} opacity={e(lt, 0.1)}>
              <path d="M-120 0 L120 0 L90 46 L-90 46 Z" fill="#1a1510" stroke={GOLD} strokeWidth={3} />
              <path d="M-20 0 V-170 M50 0 V-140" stroke={GOLD} strokeWidth={5} />
              <path d="M-20 -165 L-100 -25 L-20 -25 Z M-14 -160 L40 -30 L-14 -30 Z" fill="#f7f2e4" opacity={0.85} />
              <path d="M54 -135 L110 -20 L54 -20 Z" fill="#f7f2e4" opacity={0.7} />
              <circle cx={-96} cy={-12} r={7} fill={GOLD} /><circle cx={-96} cy={-12} r={22} fill={GOLD} opacity={0.25} />
            </g>
            {/* cable paying out into the dark */}
            <path d={`M190 ${280 + bob} C 160 360, 280 420, 420 470 S 760 560, 940 540`} fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${cable} 1`} style={{ filter: `drop-shadow(0 0 8px ${GOLD})` }} />
            <path d={wave(960, 292, 14, 160, t * 1.7 + 1)} fill="#0b0e17" opacity={0.7} />
          </svg>
        </Plane>
      </World>
    </>
  );
};

/* ───── 1866 ───── */
const Link66: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const draw = e(lt, 0.8, 1.8);
  const pulse = ((t * 0.5) % 1);
  return (
    <World keys={cin(8.125, 12.5, -1)}>
      <Plane x={0} y={-30} z={0} w={960} h={560}>
        <svg width={960} height={560} viewBox="0 0 960 560" style={{ overflow: "visible" }}>
          <rect x={-20} y={30} width={1000} height={470} rx={34} fill="#161008" stroke="rgba(242,195,107,0.35)" strokeWidth={2} />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-20} ${90 + i * 48} H980`} stroke="rgba(242,195,107,0.08)" strokeWidth={1.5} />)}
          <path d="M700 120 C 780 100, 860 170, 980 150 L980 500 L640 500 C 600 400, 660 330, 640 260 C 620 200, 660 150, 700 120 Z" fill="#2a2013" stroke={GOLD} strokeWidth={3} opacity={e(lt, 0.2)} />
          <path d="M-20 340 C 150 300, 330 380, 520 300 S 690 250 745 262" fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 1`} style={{ filter: `drop-shadow(0 0 12px ${GOLD})` }} />
          {draw > 0.98 && <circle cx={lerp(-20, 745, pulse)} cy={lerp(340, 262, pulse) + Math.sin(pulse * 6.28) * 6} r={9} fill="#fff4dc" opacity={Math.sin(Math.PI * pulse)} />}
          <g opacity={e(lt, 2.6)}>
            <circle cx={745} cy={262} r={14 + 3 * Math.sin(t * 4)} fill={GOLD} />
            <circle cx={745} cy={262} r={32} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={0.5} />
            <text x={745} y={214} textAnchor="middle" fontFamily={FONT_SANS} fontWeight={800} fontSize={34} fill={C.cream}>Heart's Content</text>
            <text x={745} y={324} textAnchor="middle" fontFamily={FONT_MONO} fontSize={28} fill={WARM}>Newfoundland</text>
          </g>
        </svg>
      </Plane>
    </World>
  );
};

/* ───── 1876 ───── */
const Phone: React.FC<{ s?: number }> = ({ s = 120 }) => (
  <svg width={s} height={s * 1.4} viewBox="0 0 100 140" style={{ overflow: "visible" }}>
    <rect x={44} y={40} width={12} height={70} fill={GOLD} /><ellipse cx={50} cy={118} rx={34} ry={12} fill={GOLD} />
    <rect x={22} y={12} width={56} height={14} rx={7} fill={WARM} /><rect x={36} y={22} width={28} height={26} rx={5} fill={GOLD} />
  </svg>
);
const Voice: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const run = e(lt, 1.0, 1.2);
  return (
    <World keys={cin(12.5, 16.25, 1)}>
      {[-1, 1].map((d) => (
        <Plane key={d} x={d * 300} y={-60} z={0} opacity={e(lt, 0.2 + (d > 0 ? 0.2 : 0))} w={330} h={380}>
          <div style={{ width: "100%", height: "100%", borderRadius: 30, background: "linear-gradient(180deg,#2a2013,#16100a)", border: `3px solid ${GOLD}66`, boxShadow: `0 0 90px ${GOLD}33, inset 0 0 80px ${WARM}22`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
            <div style={{ position: "absolute", top: 26, left: 26, width: 70, height: 90, borderRadius: "40px 40px 6px 6px", border: `3px solid ${GOLD}88`, background: `${WARM}22` }} />
            <Phone s={150} />
          </div>
        </Plane>
      ))}
      <Plane x={0} y={-40} z={10} w={300} h={160}>
        <svg width={300} height={160} viewBox="0 0 300 160" style={{ overflow: "visible" }}>
          <path d="M-20 80 H320" stroke={GOLD} strokeWidth={4} strokeDasharray="1 0" opacity={0.7} />
          <path d={(() => { let d = "M-20 80"; for (let x = -20; x <= 320; x += 6) { const env = Math.exp(-Math.pow((x - (-20 + 340 * run)) / 70, 2)); d += ` L${x} ${80 + Math.sin(x * 0.18 - t * 18) * 52 * env}`; } return d; })()} fill="none" stroke="#fff4dc" strokeWidth={5} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${GOLD})` }} />
        </svg>
      </Plane>
      <Plane x={-300} y={228} opacity={e(lt, 1.6)} w={380}><div style={{ ...mono(32, C.cream, 600), textAlign: "center", whiteSpace: "normal", lineHeight: 1.25 }}>Patent<br /><span style={{ color: GOLD }}>March 7, 1876</span></div></Plane>
      <Plane x={300} y={228} opacity={e(lt, 2.2)} w={380}><div style={{ ...mono(32, C.cream, 600), textAlign: "center", whiteSpace: "normal", lineHeight: 1.25 }}>First call<br /><span style={{ color: GOLD }}>March 10, 1876</span></div></Plane>
    </World>
  );
};

/* ───── 1969 ───── */
const Arpa: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const crash = smooth(clamp((lt - 2.8) / 0.3));
  return (
    <World keys={cin(16.25, 20, -1)}>
      <Plane x={-290} y={20} z={10} opacity={e(lt, 0.2)}><Monitor label="UCLA" text={lt > 1.1 ? "lo" : ""} flick={crash} w={320} /></Plane>
      <Plane x={290} y={20} z={10} opacity={e(lt, 0.4)}><Monitor label="SRI" text={lt > 1.1 + 0.45 + 0.9 ? "lo" : lt > 1.55 ? "l" : ""} w={320} /></Plane>
      <Plane x={0} y={-30} z={0} w={160}><div style={{ height: 4, width: "100%", background: `repeating-linear-gradient(90deg, ${GOLD} 0 10px, transparent 10px 22px)`, opacity: e(lt, 0.6) * 0.7 }} /></Plane>
      <Lo a={16.25 + 1.0} />
      {void t}
    </World>
  );
};

/* ───── 1989 / 1991 ───── */
const Web: React.FC = () => {
  const { lt } = useScene();
  const link = e(lt, 2.0, 1.0);
  return (
    <World keys={cin(20, 24.375, 1)}>
      <Plane x={-250} y={0} z={20} ry={14} opacity={e(lt, 0.3)} w={340} h={440}>
        <div style={{ width: "100%", height: "100%", borderRadius: 18, background: "#f7f2e4", boxShadow: "0 40px 80px rgba(0,0,0,0.5)", padding: 30, position: "relative" }}>
          <div style={{ ...mono(26, "#5c585b", 700), marginBottom: 20 }}>PROPOSAL</div>
          {[1, 0.9, 0.95, 0.7, 1, 0.85, 0.6].map((w, i) => <div key={i} style={{ height: 12, width: `${w * 100}%`, background: i === 2 ? `${GOLD}` : "#cbc7bc", borderRadius: 6, marginBottom: 22 }} />)}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 20, textAlign: "center", ...mono(30, "#212023", 700) }}>March 1989</div>
        </div>
      </Plane>
      <Plane x={250} y={0} z={20} ry={-14} opacity={e(lt, 0.9)} w={340} h={440}>
        <div style={{ width: "100%", height: "100%", borderRadius: 22, background: "#16100a", border: `3px solid ${GOLD}`, overflow: "hidden", boxShadow: `0 0 70px ${GOLD}33, 0 40px 80px rgba(0,0,0,0.5)` }}>
          <div style={{ height: 54, background: "#2a2013", display: "flex", alignItems: "center", gap: 10, padding: "0 18px" }}>
            {[0, 1, 2].map((i) => <div key={i} style={{ width: 12, height: 12, borderRadius: 9, background: i ? "#4a4032" : WARM }} />)}
            <div style={{ marginLeft: 12, flex: 1, height: 26, borderRadius: 13, background: "#0f0b07" }} />
          </div>
          <div style={{ padding: 26 }}>
            <div style={{ height: 18, width: "60%", background: C.cream, borderRadius: 9, marginBottom: 24 }} />
            {[1, 0.9, 0.7].map((w, i) => <div key={i} style={{ height: 12, width: `${w * 100}%`, background: "#4a4032", borderRadius: 6, marginBottom: 18 }} />)}
            <div style={{ height: 14, width: "45%", background: GOLD, borderRadius: 7, marginBottom: 18, boxShadow: `0 0 14px ${GOLD}` }} />
            <div style={{ ...mono(26, WARM, 700), marginTop: 30, textAlign: "center" }}>WWW software</div>
          </div>
        </div>
      </Plane>
      <Plane x={0} y={20} z={40} w={200} h={40} opacity={link}>
        <svg width={200} height={40} viewBox="0 0 200 40" style={{ overflow: "visible" }}><path d="M0 20 H200" stroke={GOLD} strokeWidth={5} strokeLinecap="round" strokeDasharray={`${190 * link} 300`} style={{ filter: `drop-shadow(0 0 10px ${GOLD})` }} /><path d="M180 6 L200 20 L180 34" stroke={GOLD} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={link > 0.9 ? 1 : 0} /></svg>
      </Plane>
      <Plane x={250} y={290} opacity={e(lt, 1.6)} w={340}><div style={{ ...mono(32, GOLD, 700), textAlign: "center" }}>1991</div></Plane>
    </World>
  );
};

/* ───── today: light under every ocean ───── */
const ROUTES = [
  { a: [-210, -60], b: [210, -140], c: [0, -230] }, { a: [-250, 80], b: [200, 70], c: [0, 200] }, { a: [-120, -190], b: [-100, 190], c: [-250, 0] },
  { a: [130, -190], b: [150, 170], c: [260, 0] }, { a: [-200, 150], b: [240, -60], c: [20, 60] }, { a: [-70, -120], b: [220, 140], c: [80, 20] },
];
const Globe: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const spin = e(lt, 0, 1.0);
  const km = Math.round(1.5 * 10 * easeInOutCubic(clamp((lt - 1.0) / 2.2))) / 10;
  return (
    <>
      <World keys={cin(24.375, 28.125, -1)}>
        <Plane x={0} y={-40} z={-20} w={620} h={620} opacity={spin} rx={(1 - spin) * 30}>
          <svg width={620} height={620} viewBox="-310 -310 620 620" style={{ overflow: "visible" }}>
            <defs><radialGradient id="gl" cx="0.38" cy="0.32" r="0.8"><stop offset="0" stopColor="#3a2e1f" /><stop offset="0.7" stopColor="#14100a" /><stop offset="1" stopColor="#0a0805" /></radialGradient>
              <clipPath id="gc"><circle r={300} /></clipPath></defs>
            <circle r={300} fill="url(#gl)" stroke={GOLD} strokeWidth={3} style={{ filter: `drop-shadow(0 0 40px ${GOLD}55)` }} />
            <g clipPath="url(#gc)" opacity={0.18}>
              {Array.from({ length: 7 }, (_, i) => <ellipse key={i} rx={300} ry={Math.abs(Math.sin(((i + 1) * Math.PI) / 8)) * 300} fill="none" stroke={GOLD} strokeWidth={1.5} transform={`translate(0 0)`} />)}
              {Array.from({ length: 6 }, (_, i) => <ellipse key={i} rx={Math.abs(Math.cos((i * Math.PI) / 6 + t * 0.15)) * 300} ry={300} fill="none" stroke={GOLD} strokeWidth={1.5} />)}
            </g>
            <g clipPath="url(#gc)">
              {ROUTES.map((r, i) => {
                const k = e(lt, 0.6 + i * 0.3, 1.2);
                const p = ((t * 0.35 + i * 0.17) % 1);
                const bx = (1 - p) * (1 - p) * r.a[0] + 2 * (1 - p) * p * r.c[0] + p * p * r.b[0];
                const by = (1 - p) * (1 - p) * r.a[1] + 2 * (1 - p) * p * r.c[1] + p * p * r.b[1];
                return (
                  <g key={i}>
                    <path d={`M${r.a[0]} ${r.a[1]} Q ${r.c[0]} ${r.c[1]} ${r.b[0]} ${r.b[1]}`} fill="none" stroke={i % 2 ? WARM : GOLD} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${k} 1`} style={{ filter: `drop-shadow(0 0 8px ${GOLD})` }} />
                    {k > 0.95 && <circle cx={bx} cy={by} r={7} fill="#fff4dc" />}
                    <circle cx={r.a[0]} cy={r.a[1]} r={9} fill="#fff4dc" opacity={k} /><circle cx={r.b[0]} cy={r.b[1]} r={9} fill="#fff4dc" opacity={k} />
                  </g>
                );
              })}
            </g>
          </svg>
        </Plane>
      </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1236, textAlign: "center", opacity: e(lt, 1.2) }}>
        <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 78, color: C.cream, letterSpacing: "-0.04em" }}>{km.toFixed(1)} million+ km</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1322, display: "flex", justifyContent: "center", opacity: e(lt, 2.0) }}>
        <Chip text="submarine cable in service · early 2026" color={GOLD} size={30} bg="rgba(20,14,8,0.8)" />
      </div>
    </>
  );
};

/* ───── payoff ───── */
const Closer: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const k = easeInOutCubic(clamp((lt - 0.8) / 4.2));
  const dx = lerp(360, 70, k);
  return (
    <World keys={cin(28.125, 34.375, 1)}>
      {[-1, 1].map((d) => (
        <Plane key={d} x={d * dx} y={-10} z={20} opacity={e(lt, 0.3)}>
          <div style={{ width: 120, height: 120, borderRadius: 99, background: `radial-gradient(circle, #fff4dc 0%, ${GOLD} 40%, ${GOLD}00 72%)`, position: "absolute", left: -60, top: -60, opacity: 0.9 + 0.1 * Math.sin(t * 3 + d) }} />
        </Plane>
      ))}
      <Plane x={0} y={-10} z={0} opacity={smooth(clamp((k - 0.6) / 0.4))} scale={0.5 + 0.5 * k}>
        <div style={{ width: 360, height: 360, borderRadius: 999, background: `radial-gradient(circle, ${WARM}55 0%, transparent 70%)`, position: "absolute", left: -180, top: -180 }} />
      </Plane>
      {STEPS.map((s, i) => (
        <Plane key={i} x={(i - 2.5) * 140} y={250} opacity={e(lt, 0.6 + i * 0.35)} w={130}><div style={{ ...mono(32, GOLD, 700), textAlign: "center" }}>{s.y}</div></Plane>
      ))}
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} grid={false}>
    <Glow />
    <Scene a={0} b={3.125} enter={0}>
      <Hook />
      <Shade />
      <Kinetic text={"In 1969, two computers\nexchanged just *'lo'.*"} at={0.15} out={2.7} size={84} style={head} accent={GOLD} />
    </Scene>
    <Scene a={3.125} b={8.125}>
      <Sea />
      <Shade />
      <Kinetic text={"A cable beneath\nthe *Atlantic.*"} at={3.3} out={7.6} size={88} style={head} accent={GOLD} />
      <Year y="1858" sub="Aug 16, 1858" />
      <SubLabel text="it stopped working weeks later" at={3.3 + 2.4} />
    </Scene>
    <Scene a={8.125} b={12.5}>
      <Link66 />
      <Shade />
      <Kinetic text={"A link that\n*lasted.*"} at={8.3} out={12.0} size={88} style={head} accent={GOLD} />
      <Year y="1866" sub="July 27, 1866" />
      <SubLabel text="a permanent link" at={2.2} />
    </Scene>
    <Scene a={12.5} b={16.25}>
      <Voice />
      <Shade />
      <Kinetic text={"A voice\non a *wire.*"} at={12.7} out={15.8} size={88} style={head} accent={GOLD} />
      <Year y="1876" />
    </Scene>
    <Scene a={16.25} b={20}>
      <Arpa />
      <Shade />
      <Kinetic text={"The first *ARPANET*\nmessage."} at={16.45} out={19.5} size={86} style={head} accent={GOLD} />
      <Year y="1969" sub="Oct 29, 1969" />
      <SubLabel text="'lo' arrived, then it crashed" at={2.4} />
    </Scene>
    <Scene a={20} b={24.375}>
      <Web />
      <Shade />
      <Kinetic text={"The Web\ntakes *shape.*"} at={20.2} out={23.9} size={88} style={head} accent={GOLD} />
      <Year y="1989–91" />
    </Scene>
    <Scene a={24.375} b={28.125}>
      <Globe />
      <Shade />
      <Kinetic text={"Light under\nevery *ocean.*"} at={24.575} out={27.6} size={88} style={head} accent={GOLD} />
      <Year y="Today" />
    </Scene>
    <Scene a={28.125} b={34.375}>
      <Closer />
      <Shade />
      <Kinetic text={"Each step made distance\na little *smaller.*"} at={28.3} out={31.4} size={80} style={head} accent={GOLD} />
      <Kinetic text={"And people a little\n*closer.*"} at={31.6} out={33.9} size={86} style={head} accent={GOLD} />
    </Scene>
    <Scene a={34.375} b={39} exit={0.01}>
      <EndCard at={34.575} tagline={"Merry *Christmas*\nfrom DevFoundy"} />
    </Scene>
    <Timeline />
    <Snow />
  </VideoFrame>
);
