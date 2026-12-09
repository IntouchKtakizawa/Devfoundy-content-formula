import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, SAFE, clamp, easeOutExpo, easeInOutCubic, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, driftKeys, CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip, Panel } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d13-Why-Restarting-Fixes-Problems.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const MINT = M.accent;
const RED = "#ff5d6c";
const APPS = [SCHOOL.cs, SCHOOL.cs, SCHOOL.programming, SCHOOL.ai];
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;
const N = 40;
const pctColor = (p: number) => (p < 50 ? MINT : p < 80 ? SCHOOL.professional : RED);

const Grid: React.FC<{ cell: (i: number) => { c: string | null; k: number } }> = ({ cell }) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(8,98px)", gap: 10 }}>
    {Array.from({ length: N }, (_, i) => {
      const { c, k } = cell(i);
      return <div key={i} style={{ width: 98, height: 98, borderRadius: 18, background: c ?? "rgba(255,255,255,0.05)", border: `1.5px solid ${c ?? "rgba(255,255,255,0.11)"}`, boxShadow: c ? `0 0 ${26 * k}px ${c}66` : undefined, transform: `scale(${c ? 0.55 + 0.45 * k : 1})`, opacity: c ? Math.min(1, k * 2) : 1 }} />;
    })}
  </div>
);

const Meter: React.FC<{ pct: number; show?: number }> = ({ pct, show = 1 }) => (
  <div style={{ width: 860, opacity: show }}>
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
      <span style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 96, color: pctColor(pct) }}>{pct}%</span>
      <span style={{ fontFamily: FONT_MONO, fontWeight: 600, fontSize: 30, color: "#9d98a4", letterSpacing: "0.12em" }}>RAM USED · ILLUSTRATIVE</span>
    </div>
    <div style={{ height: 30, borderRadius: 15, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: pctColor(pct), borderRadius: 15, boxShadow: `0 0 28px ${pctColor(pct)}88` }} />
    </div>
  </div>
);

const PowerIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: `drop-shadow(0 0 ${size * 0.12}px ${color}88)` }}>
    <path d="M30 24 A34 34 0 1 0 70 24" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
    <line x1="50" y1="8" x2="50" y2="48" stroke={color} strokeWidth="9" strokeLinecap="round" />
  </svg>
);

const Hook: React.FC = () => {
  const t = useT();
  const k = Math.max(0.4, e(t, 0, 0.8));
  const off = t > 1.25 && t < 1.85;
  const col = off ? "#4a4852" : MINT;
  const pulse = t > 1.85 ? e(t, 1.85, 0.9) : 0;
  return (
    <World keys={driftKeys(0, 3, 1, 240)}>
      <Floaters chars="01" seed={13} count={14} color="#9fe3cf" />
      {[0, 1, 2].map((i) => (
        <Plane key={i} y={110} z={-40} rx={70} opacity={(1 - pulse) * 0.5 * (t > 1.85 ? 1 : 0)} scale={1 + (pulse + i * 0.35) * 1.4}>
          <div style={{ width: 300, height: 300, borderRadius: 300, border: `4px solid ${MINT}`, opacity: 1 - clamp(pulse + i * 0.2) }} />
        </Plane>
      ))}
      <Plane y={110} z={-20 + (1 - k) * -400} ry={24 * Math.sin(t * 1.3)} opacity={k} scale={off ? 0.92 : 1}>
        <div style={{ width: 380, height: 380, borderRadius: 100, background: "linear-gradient(160deg,#25242d,#17161c)", border: `2px solid ${col}66`, boxShadow: `0 50px 100px rgba(0,0,0,0.5), 0 0 ${off ? 0 : 90}px ${MINT}33`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <PowerIcon size={230} color={col} />
        </div>
      </Plane>
    </World>
  );
};

const Ram: React.FC = () => {
  const { lt } = useScene();
  const cell = (i: number) => {
    if (i < 4) { const k = e(lt, 1.4 + i * 0.22, 0.6); return { c: k > 0.01 ? APPS[i] : null, k }; }
    return { c: null, k: 0 };
  };
  const appsOn = [0, 1, 2, 3].filter((i) => lt > 1.4 + i * 0.22).length;
  const pct = Math.round((appsOn / N) * 100);
  const cam: CamKey[] = [{ t: 3, x: -80, y: -80, z: -100, rx: 12, ry: 8 }, { t: 5.4, x: 0, y: -90, z: 20, rx: 8, ry: 0 }, { t: 7.8, x: 70, y: -90, z: 120, rx: 6, ry: -6 }];
  return (
    <World keys={cam}>
      <Floaters chars="01" seed={2} count={12} color="#9fe3cf" />
      <Plane y={-60} rx={-18} z={(1 - e(lt, 0.3, 0.9)) * -500} opacity={e(lt, 0.3, 0.6)}><Grid cell={cell} /></Plane>
      <Plane y={285} opacity={e(lt, 0.9, 0.7)}><Meter pct={pct} /></Plane>
      <Plane y={405} opacity={e(lt, 2.8, 0.6)}>
        <div style={{ display: "flex", gap: 22 }}>
          <Chip text="Browser" color={SCHOOL.cs} size={32} /><Chip text="Editor" color={SCHOOL.programming} size={32} /><Chip text="Chat" color={SCHOOL.ai} size={32} />
        </div>
      </Plane>
    </World>
  );
};

const Leak: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const grow = easeInOutCubic(clamp((lt - 0.3) / 3.4));
  const n = 4 + 34 * grow;
  const cell = (i: number) => {
    if (i < 4) return { c: APPS[i], k: 1 };
    const k = clamp(n - i);
    return { c: k > 0.01 ? RED : null, k };
  };
  const pct = Math.round((n / N) * 100);
  const slow = lt > 2.4;
  const oom = e(lt, 3.9, 0.4);
  const cam: CamKey[] = [{ t: 7.8, x: 80, y: -80, z: -80, rx: 8, ry: -8 }, { t: 10.2, x: 0, y: -90, z: 40, rx: 14, ry: 0 }, { t: 12.6, x: -60, y: -90, z: 120, rx: 10, ry: 6 }];
  return (
    <World keys={cam}>
      <Floaters chars="01" seed={3} count={12} color="#ffb0ba" />
      <Plane y={-60} rx={-18}><Grid cell={cell} /></Plane>
      <Plane y={285}><Meter pct={pct} /></Plane>
      {slow && (
        <Plane x={330} y={-345} opacity={e(lt, 2.4, 0.4)}>
          <svg width={110} height={110} viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="9" /><path d={`M50 12 A38 38 0 0 1 88 50`} fill="none" stroke={RED} strokeWidth="9" strokeLinecap="round" transform={`rotate(${t * 300} 50 50)`} style={{ transformOrigin: "50px 50px" }} /></svg>
        </Plane>
      )}
      <Plane y={405} z={(1 - oom) * -200} opacity={oom} scale={0.85 + 0.15 * oom}><Chip text="Out of memory" color={RED} bg="rgba(255,93,108,0.16)" size={44} /></Plane>
      <Plane x={-290} y={405} opacity={e(lt, 1.2, 0.6) * (1 - oom)}><Chip text="one app never gives back" color={RED} size={30} /></Plane>
    </World>
  );
};

const Arrow: React.FC<{ d: string; t: number; label: string; lx: number; ly: number; show: number }> = ({ d, t, label, lx, ly, show }) => (
  <g opacity={show}>
    <path d={d} fill="none" stroke={RED} strokeWidth="7" strokeLinecap="round" strokeDasharray="22 18" strokeDashoffset={-t * 90} />
    <text x={lx} y={ly} textAnchor="middle" fontFamily={FONT_MONO} fontWeight={700} fontSize={34} fill={C.cream}>{label}</text>
  </g>
);

const Stuck: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const nodes = e(lt, 0.3, 0.7);
  const arrows = e(lt, 1.0, 0.7);
  const frozen = e(lt, 2.3, 0.6);
  return (
    <World keys={[{ t: 12.6, x: -60, y: -90, z: -80, ry: 10, rx: 4 }, { t: 14.7, x: 20, y: -100, z: 30, ry: -3 }, { t: 16.8, x: 80, y: -90, z: 130, ry: -8, rx: -3 }]}>
      <Floaters chars="01" seed={4} count={12} color="#ffb0ba" />
      <Plane y={-110} z={(1 - nodes) * -400} opacity={nodes}>
        <svg width={900} height={420} viewBox="0 0 900 420" style={{ overflow: "visible" }}>
          {[170, 730].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy={210} r={112} fill="#1b1a22" stroke={RED} strokeWidth={5} />
              <text x={x} y={192} textAnchor="middle" fontFamily={FONT_SANS} fontWeight={800} fontSize={44} fill={C.cream}>Process</text>
              <text x={x} y={250} textAnchor="middle" fontFamily={FONT_MONO} fontWeight={800} fontSize={64} fill={RED}>{i ? "B" : "A"}</text>
            </g>
          ))}
          <Arrow d="M 275 150 C 400 20, 500 20, 625 150" t={t} label="waits for B" lx={450} ly={50} show={arrows} />
          <Arrow d="M 625 270 C 500 400, 400 400, 275 270" t={t} label="waits for A" lx={450} ly={395} show={arrows} />
        </svg>
      </Plane>
      <Plane y={290} z={(1 - frozen) * -300} opacity={frozen}>
        <Panel w={640} h={230} title="your app" accent={RED}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 34 }}>
            <svg width={96} height={96} viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="10" /><path d="M50 12 A38 38 0 0 1 88 50" fill="none" stroke={C.cream} strokeWidth="10" strokeLinecap="round" transform={`rotate(${t * 330} 50 50)`} /></svg>
            <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 52, color: C.cream }}>Not responding</span>
          </div>
        </Panel>
      </Plane>
    </World>
  );
};

const Restart: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const btn = e(lt, 0.2, 0.5);
  const wipe = (i: number) => 1.3 + ((i % 8) + Math.floor(i / 8)) * 0.045;
  const reload = (i: number) => 2.7 + i * 0.2;
  const cell = (i: number) => {
    if (lt < wipe(i)) return i < 4 ? { c: APPS[i], k: 1 } : i < 38 ? { c: RED, k: 1 } : { c: null, k: 0 };
    if (i < 4 && lt > reload(i)) return { c: APPS[i], k: e(lt, reload(i), 0.5) };
    const f = clamp((lt - wipe(i)) / 0.3);
    return f < 1 && i >= 4 ? { c: RED, k: 1 - f } : { c: null, k: 0 };
  };
  let filled = 0;
  for (let i = 0; i < N; i++) { const r = cell(i); if (r.c && r.k > 0.5) filled++; }
  const pct = Math.round((filled / N) * 100);
  const spin = easeInOutCubic(clamp((lt - 0.5) / 0.9)) * 360;
  const fade = 1 - smooth(clamp((lt - 1.6) / 0.4));
  return (
    <World keys={[{ t: 16.8, x: 0, y: -90, z: 120, rx: 12, ry: 6 }, { t: 19.2, x: -30, y: -90, z: 10, rx: 16, ry: 0 }, { t: 21.6, x: 40, y: -90, z: -80, rx: 10, ry: -6 }]}>
      <Floaters chars="01" seed={5} count={12} color="#9fe3cf" />
      <Plane y={-20} rx={-18}><Grid cell={cell} /></Plane>
      <Plane y={-20} z={80} opacity={btn * fade} scale={1.2 - 0.2 * btn + (lt > 1.1 ? 0.5 * (lt - 1.1) : 0)}>
        <div style={{ transform: `rotate(${spin}deg)` }}>
          <svg width={250} height={250} viewBox="0 0 100 100" style={{ filter: `drop-shadow(0 0 30px ${MINT}99)` }}>
            <path d="M80 50 A30 30 0 1 1 62 22" fill="none" stroke={MINT} strokeWidth="9" strokeLinecap="round" />
            <path d="M54 8 L68 24 L48 30 Z" fill={MINT} />
          </svg>
        </div>
      </Plane>
      <Plane y={345}><Meter pct={pct} /></Plane>
      <Plane y={440} opacity={e(lt, 3.0, 0.6)}><Chip text="reloaded from storage, clean state" color={MINT} size={30} /></Plane>
    </World>
  );
};

const Rejuv: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const cycle1 = clamp((lt - 0.4) / 1.8);
  const reset = lt >= 2.4;
  const cycle2 = reset ? clamp((lt - 2.4) / 4.0) : 0;
  const prog = reset ? cycle2 : cycle1;
  const count = Math.round(prog * 1000);
  const R = 150, circ = 2 * Math.PI * R;
  const flash = lt > 2.4 ? Math.exp(-(lt - 2.4) * 4) : 0;
  const rot = reset ? Math.min(1, (lt - 2.4) / 0.7) * 360 : 0;
  return (
    <World keys={[{ t: 21.6, x: -70, y: -80, z: -60, ry: 8, rx: 3 }, { t: 24, x: 0, y: -90, z: 40, ry: 0 }, { t: 26.4, x: 70, y: -90, z: 150, ry: -6, rx: -2 }]}>
      <Floaters chars="01" seed={6} count={12} color="#9fe3cf" />
      <Plane y={-30} z={(1 - e(lt, 0.2, 0.8)) * -400} opacity={e(lt, 0.2, 0.8)}>
        <Panel w={720} h={560} title="web server process" accent={MINT}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10 }}>
            <div style={{ position: "relative", width: 340, height: 340, marginTop: -60, transform: `rotate(${rot}deg)` }}>
              <svg width={340} height={340} viewBox="0 0 340 340" style={{ position: "absolute", inset: 0, filter: flash > 0.05 ? `drop-shadow(0 0 ${40 * flash}px ${MINT})` : undefined }}>
                <circle cx="170" cy="170" r={R} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="22" />
                <circle cx="170" cy="170" r={R} fill="none" stroke={MINT} strokeWidth="22" strokeLinecap="round" strokeDasharray={`${circ * prog} ${circ}`} transform="rotate(-90 170 170)" />
              </svg>
            </div>
            <div style={{ position: "absolute", top: 145, left: 0, right: 0, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 92, color: C.cream }}>{count}</div>
            <div style={{ position: "absolute", top: 400, left: 0, right: 0, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 600, fontSize: 32, color: "#9d98a4", letterSpacing: "0.1em" }}>REQUESTS SERVED</div>
          </div>
        </Panel>
      </Plane>
      <Plane y={-30} opacity={flash > 0.1 ? 1 : 0} scale={1 + (1 - flash) * 0.3}><div style={{ width: 760, height: 600, borderRadius: 40, border: `5px solid ${MINT}`, opacity: flash }} /></Plane>
      <Plane y={340} opacity={e(lt, 1.1, 0.6)}><Chip text="software rejuvenation" color={MINT} size={40} /></Plane>
      <Plane y={425} opacity={e(lt, 2.0, 0.6)}><Chip text="restarts after a set number of requests" color={C.cream} size={28} /></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Kinetic text={"Why does turning\nit *off and on*\nwork?"} at={0} out={2.6} size={92} accent={MINT} style={{ ...head, top: SAFE.top - 30 }} />
      <Hook />
    </Scene>
    <Scene a={3} b={7.8}>
      <Kinetic text={"Running programs\nlive in *RAM*"} at={3.2} out={7.3} size={88} accent={MINT} style={head} />
      <Ram />
    </Scene>
    <Scene a={7.8} b={12.6}>
      <Kinetic text={"Over time,\nmemory *leaks*"} at={8} out={12.1} size={90} accent={RED} style={head} />
      <Leak />
    </Scene>
    <Scene a={12.6} b={16.8}>
      <Kinetic text={"Or a process\ngets *stuck*"} at={12.8} out={16.3} size={90} accent={RED} style={head} />
      <Stuck />
    </Scene>
    <Scene a={16.8} b={21.6}>
      <Kinetic text={"Restart:\nmemory released,\nfresh *start*"} at={17} out={21.1} size={80} accent={MINT} style={head} />
      <Restart />
    </Scene>
    <Scene a={21.6} b={26.4}>
      <Kinetic text={"Engineers restart\non *purpose*"} at={21.8} out={24.2} size={86} accent={MINT} style={head} />
      <Kinetic text={"A restart *hides* the bug.\nIt doesn't *fix* it."} at={24.5} out={26.0} size={76} accent={MINT} style={head} />
      <Rejuv />
    </Scene>
    <Scene a={26.4} b={30} exit={0.01}>
      <EndCard at={26.6} tagline={"More at *DevFoundy Academy*"} url />
    </Scene>
  </VideoFrame>
);
