import React from "react";
import { C, FONT_MONO, FONT_SANS, SAFE, clamp, easeOutExpo, easeInOutCubic, easeOutBack, smooth, mulberry32, lerp } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d08-RAM-vs-Storage.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const B = 60 / 96;
const RAM = C.orange, STO = "#8fb7ef", MINT = "#7fd1b9", INK = "#17161b";
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };
const P3: React.CSSProperties = { transformStyle: "preserve-3d" };
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/** On/off power switch pill; `on` 1 -> 0 with springy knob. */
const Power: React.FC<{ on: number }> = ({ on }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
    <div style={{ width: 128, height: 66, borderRadius: 66, background: on > 0.5 ? "#5bd47f33" : "rgba(255,255,255,0.08)", border: `3px solid ${on > 0.5 ? "#5bd47f" : "#6b6770"}`, position: "relative" }}>
      <div style={{ position: "absolute", top: 5, left: 5 + on * 62, width: 50, height: 50, borderRadius: 50, background: on > 0.5 ? "#7fe29b" : "#8c8793" }} />
    </div>
    <span style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 36, color: on > 0.5 ? "#7fe29b" : "#8c8793", letterSpacing: "0.08em" }}>{on > 0.5 ? "POWER ON" : "POWER OFF"}</span>
  </div>
);

/* ---------- HOOK: a RAM stick ---------- */
const Stick: React.FC<{ live: number; t: number }> = ({ live, t }) => {
  const chips = Array.from({ length: 8 }, (_, i) => i);
  const r = React.useMemo(() => { const g = mulberry32(81); return Array.from({ length: 8 * 12 }, () => g()); }, []);
  return (
    <div style={{ width: 800, height: 250, borderRadius: 18, background: "linear-gradient(180deg, #1f3d38 0%, #14282a 100%)", border: "2px solid #2f5a52", boxShadow: "0 60px 100px rgba(0,0,0,0.55)", position: "relative", transformStyle: "preserve-3d" }}>
      {chips.map((i) => (
        <div key={i} style={{ position: "absolute", left: 34 + i * 92, top: 38, width: 76, height: 112, borderRadius: 8, background: "#0d0d11", border: "2px solid #34333c", transform: "translateZ(6px)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, padding: 10 }}>
            {Array.from({ length: 12 }, (_, j) => {
              const lit = live > 0.5 || r[i * 12 + j] > live * 0.9 + 0.1 + 0.0 ? false : true;
              const on = live > 0 && r[i * 12 + j] < live;
              return <div key={j} style={{ width: 10, height: 10, borderRadius: 3, background: on ? (j % 3 === 0 ? RAM : MINT) : "#24232a", boxShadow: on ? `0 0 10px ${j % 3 === 0 ? RAM : MINT}` : undefined }} />;
            })}
          </div>
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 46, display: "flex", gap: 4, padding: "0 22px", alignItems: "flex-end" }}>
        {Array.from({ length: 36 }, (_, i) => <div key={i} style={{ flex: 1, height: 34, background: "#d9b25a", borderRadius: 2 }} />)}
      </div>
      <div style={{ position: "absolute", left: 340, bottom: 0, width: 26, height: 22, background: "#0d0c11" }} />
      <div style={{ position: "absolute", right: 24, top: 160, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: "#9ad6c6", opacity: 0.85 }}>RAM</div>
    </div>
  );
};

const Hook: React.FC = () => {
  const t = useT();
  const live = 1 - smooth(clamp((t - 2.0) / 0.5));
  const flick = t > 1.9 && t < 2.1 ? 0.6 : 1;
  const keys: CamKey[] = [
    { t: 0, x: 120, y: -60, z: -300, ry: 24, rx: 18, rz: -4 },
    { t: 1.5, x: -40, y: -100, z: -60, ry: -8, rx: 8, rz: 1 },
    { t: 3.125, x: -120, y: -120, z: 100, ry: -22, rx: 2, rz: 3 },
  ];
  const k = e(t, 0.1, 0.9);
  const fall = clamp((t - 2.0) / 1.1);
  const pr = React.useMemo(() => { const g = mulberry32(5); return Array.from({ length: 22 }, () => ({ x: (g() - 0.5) * 720, dy: 120 + g() * 280, s: 8 + g() * 10, d: g() * 0.5 })); }, []);
  return (
    <World keys={keys}>
      <Floaters chars="01" seed={8} count={16} color={MINT} size={120} />
      <Plane x={0} y={40} z={(1 - k) * -700} rx={-34} rz={-8} scale={1.02} opacity={k * flick} style={P3}>
        <Stick live={live} t={t} />
      </Plane>
      {pr.map((p, i) => {
        const f = clamp((t - 2.0 - p.d) / 1.0);
        return f > 0 ? <Plane key={i} x={p.x} y={20 + f * p.dy} z={60 - f * 140} opacity={(1 - f) * 0.9}><div style={{ width: p.s, height: p.s, borderRadius: 3, background: i % 3 ? MINT : RAM }} /></Plane> : null;
      })}
      <Plane x={0} y={380} opacity={e(t, 0.8, 0.7)}><Power on={t < 2.0 ? 1 : 0} /></Plane>
    </World>
  );
};

/* ---------- Bench + Cabinet ---------- */
const Bench: React.FC<{ k: number; lt: number; label?: boolean }> = ({ k, lt, label = true }) => {
  const tools = [["Browser", RAM, 0], ["Editor", "#ffb482", 1], ["Game", "#f2c36b", 2]] as const;
  return (
    <div style={{ width: 420, height: 560, position: "relative", ...P3 }}>
      {/* table top (lying) */}
      <div style={{ position: "absolute", left: 0, top: 300, width: 420, height: 230, transform: "rotateX(64deg)", transformOrigin: "50% 0%", background: "linear-gradient(180deg, #5a3d2b 0%, #3b2619 100%)", borderRadius: 10, border: "2px solid #7d5a41", boxShadow: "0 30px 60px rgba(0,0,0,0.5)" }} />
      <div style={{ position: "absolute", left: 14, top: 420, width: 26, height: 140, background: "#2b1c12", transform: "translateZ(-10px)" }} />
      <div style={{ position: "absolute", right: 14, top: 420, width: 26, height: 140, background: "#2b1c12", transform: "translateZ(-10px)" }} />
      {tools.map(([name, col, i]) => {
        const kk = e(lt, 0.7 + i * 0.35, 0.7);
        const y = 120 + i * 0 - (1 - kk) * 200 + Math.sin(lt * 2.2 + i) * 6;
        return (
          <div key={name} style={{ position: "absolute", left: 10 + i * 135, top: 230 - (1 - kk) * 140 + Math.sin(lt * 2.2 + i) * 6 - (i === 1 ? 40 : 0), width: 125, height: 125, borderRadius: 20, background: "#201f27", border: `3px solid ${col}`, opacity: kk, transform: `translateZ(${40 + i * 20}px)`, boxShadow: `0 20px 40px rgba(0,0,0,0.5), 0 0 30px ${col}44` }}>
            <div style={{ height: 22, borderBottom: `2px solid ${col}88`, display: "flex", gap: 5, padding: "6px 8px" }}>{[0, 1, 2].map((d) => <span key={d} style={{ width: 8, height: 8, borderRadius: 8, background: col }} />)}</div>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 24, color: col, textAlign: "center", marginTop: 34 }}>{name}</div>
          </div>
        );
      })}
      {label && <div style={{ position: "absolute", left: 0, right: 0, top: 0, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 72, color: RAM, letterSpacing: "0.05em" }}>RAM</div>}
    </div>
  );
};

const Cabinet: React.FC<{ k: number; lt: number; open?: number; label?: boolean }> = ({ k, lt, open = 0, label = true }) => {
  const names = ["Photos", "Docs", "Games", "Music"];
  return (
    <div style={{ width: 420, height: 560, position: "relative", ...P3 }}>
      <div style={{ position: "absolute", left: 30, top: 90, width: 360, height: 470, borderRadius: 14, background: "linear-gradient(180deg, #2c3446 0%, #1c2230 100%)", border: `2px solid ${STO}66`, boxShadow: "0 40px 80px rgba(0,0,0,0.55)" }} />
      {names.map((n, i) => {
        const kk = e(lt, 0.6 + i * 0.25, 0.7);
        const slide = (i === 1 ? open : 0) * 70;
        return (
          <div key={n} style={{ position: "absolute", left: 46, top: 106 + i * 112, width: 328, height: 98, borderRadius: 10, background: "linear-gradient(180deg, #3b4560 0%, #2b3347 100%)", border: `2px solid ${STO}99`, opacity: kk, transform: `translateZ(${24 + slide}px) translateY(${(1 - kk) * -30}px)`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 26px", boxShadow: "0 10px 26px rgba(0,0,0,0.45)" }}>
            <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 32, color: "#dfe9ff" }}>{n}</span>
            <span style={{ width: 70, height: 12, borderRadius: 6, background: STO }} />
          </div>
        );
      })}
      {label && <div style={{ position: "absolute", left: 0, right: 0, top: 0, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 60, color: STO, letterSpacing: "0.04em" }}>STORAGE</div>}
    </div>
  );
};

const Split: React.FC = () => {
  const { lt } = useScene();
  const kL = e(lt, 0.2, 0.9), kR = e(lt, 0.5, 0.9);
  const keys: CamKey[] = [
    { t: 3.125, x: 0, y: -80, z: -200, ry: 0, rx: 6 },
    { t: 6.25, x: -70, y: -110, z: 60, ry: 14, rx: -2, rz: 1.5 },
    { t: 9.375, x: 60, y: -130, z: 220, ry: -12, rx: -4, rz: -1.5 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="01" seed={9} count={12} color={MINT} size={110} />
      <Plane x={-255} y={-30} z={(1 - kL) * -500} ry={30 - (1 - kL) * 40} scale={1.12} opacity={kL} style={P3}><Bench k={kL} lt={lt} /></Plane>
      <Plane x={255} y={-30} z={(1 - kR) * -500} ry={-30 + (1 - kR) * 40} scale={1.12} opacity={kR} style={P3}><Cabinet k={kR} lt={lt} open={e(lt, 3.2, 0.6) * (lt < 5 ? 1 : 0.0)} /></Plane>
      <Plane x={0} y={370} opacity={e(lt, 1.4, 0.7)} z={(1 - e(lt, 1.4, 0.7)) * -200}>
        <div style={{ display: "flex", gap: 60, alignItems: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 36, color: "#d8d3de" }}>open apps</div>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 36, color: "#d8d3de" }}>saved files · SSD</div>
        </div>
      </Plane>
      <Plane x={0} y={440} opacity={e(lt, 2.4, 0.7)}>
        <Chip text="an analogy" color="#9d98a4" size={28} />
      </Plane>
    </World>
  );
};

/* ---------- DRAM cell as a leaking tank ---------- */
const Tank: React.FC<{ level: number; w?: number; h?: number; col?: string; refresh?: boolean; bit?: string }> = ({ level, w = 260, h = 330, col = RAM, refresh, bit }) => (
  <div style={{ position: "relative", width: w, height: h }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: w * 0.14, border: `${Math.max(3, w * 0.02)}px solid ${refresh ? "#fff" : col}`, background: "rgba(255,255,255,0.04)", overflow: "hidden", boxShadow: refresh ? `0 0 60px ${col}` : undefined }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${level * 100}%`, background: `linear-gradient(180deg, ${col} 0%, ${col}bb 100%)` }} />
    </div>
    {bit !== undefined && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: w * 0.42, color: level > 0.1 ? INK : "#5a565f" }}>{bit}</div>}
  </div>
);

const Dram: React.FC = () => {
  const { lt } = useScene();
  const OFF = 7 * B; // 4.375
  const P = 2 * B;
  const ph = lt < 0.8 ? 0 : ((lt - 0.8) % P) / P;
  const refreshing = lt > 0.8 && lt < OFF && ph < 0.12;
  const base = lt < OFF ? 1 - 0.5 * ph + (ph < 0.12 ? (0.12 - ph) / 0.12 * 0.0 : 0) : 0;
  const atOff = 1 - 0.5 * (((OFF - 0.8) % P) / P);
  const level = lt < OFF ? base : Math.max(0, atOff - (lt - OFF) * 0.7);
  const power = lt < OFF ? 1 : 1 - easeOutBack(clamp((lt - OFF) / 0.35), 1.7);
  const k = e(lt, 0.15, 0.9);
  const cells = React.useMemo(() => { const g = mulberry32(21); return Array.from({ length: 35 }, () => g()); }, []);
  const dim = lt > OFF + 0.3 ? 0 : 1;
  const keys: CamKey[] = [
    { t: 9.375, x: 80, y: -120, z: -340, ry: -16, rx: 8, rz: 2 },
    { t: 12.8, x: -30, y: -150, z: -40, ry: 5, rx: -3 },
    { t: 16.25, x: -80, y: -170, z: 120, ry: 14, rx: -5, rz: -2 },
  ];
  return (
    <World keys={keys}>
      {/* back wall of cells */}
      <Plane x={0} y={-60} z={-520} opacity={0.55 * k}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 120px)", gap: 36 }}>
          {cells.map((c, i) => {
            const pc = ((lt - 0.8 + c * P) % P) / P;
            const lv = lt < OFF ? 1 - 0.5 * Math.max(0, pc) : Math.max(0, (1 - 0.5 * pc) - (lt - OFF) * (0.6 + c * 0.5));
            return <Tank key={i} level={lv} w={110} h={150} col={RAM} />;
          })}
        </div>
      </Plane>
      {/* the cell */}
      <Plane x={-120} y={-10} z={(1 - k) * -500} opacity={k} ry={(1 - k) * 40} style={P3}>
        <div style={{ position: "relative", width: 560, height: 700 }}>
          <div style={{ position: "absolute", left: 130, top: 0, width: 300, height: 112, borderRadius: 18, background: "#201f27", border: `4px solid ${refreshing ? "#fff" : C.orangeSoft}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 38, color: C.orangeSoft }}>transistor</div>
          <div style={{ position: "absolute", left: 270, top: 112, width: 20, height: 82, background: C.orangeSoft, opacity: 0.8 }} />
          <div style={{ position: "absolute", left: 150, top: 194, transform: "translateZ(30px)" }}><Tank level={level} refresh={refreshing} bit={level > 0.55 ? "1" : level > 0.04 ? "?" : ""} /></div>
          <div style={{ position: "absolute", left: 150, top: 540, width: 260, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 38, color: C.cream }}>capacitor</div>
          {/* leak drops */}
          {level > 0.05 && [0, 1, 2].map((i) => { const f = ((lt * 1.4 + i / 3) % 1); return <div key={i} style={{ position: "absolute", left: 270 + (i - 1) * 40, top: 530 + f * 40, width: 12, height: 18, borderRadius: 9, background: RAM, opacity: 1 - f }} />; })}
        </div>
      </Plane>
      <Plane x={290} y={-210} opacity={e(lt, 0.5, 0.7)}><div style={{ transform: "scale(0.82)", transformOrigin: "100% 50%" }}><Power on={power} /></div></Plane>
      <Plane x={250} y={-30} opacity={refreshing ? 1 : 0.0}><div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 52, color: "#fff", background: RAM, padding: "10px 24px", borderRadius: 14 }}>REFRESH</div></Plane>
      <Plane x={250} y={150} opacity={e(lt, 1.6, 0.6) * (lt < OFF ? 1 : 0)}><div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 36, color: C.orangeSoft, textAlign: "center", lineHeight: 1.3, whiteSpace: "nowrap" }}>every row<br />≤ 64 ms</div></Plane>
      <Plane x={0} y={420} opacity={e(lt, OFF + 0.8, 0.6)}><div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 52, color: "#ff8d8d", whiteSpace: "nowrap" }}>no power = bit lost</div></Plane>
    </World>
  );
};

/* ---------- Flash cell ---------- */
const Flash: React.FC = () => {
  const { lt } = useScene();
  const OFF = 3.75; // 6B
  const power = lt < OFF ? 1 : 1 - easeOutBack(clamp((lt - OFF) / 0.35), 1.7);
  const spin = lt * 5;
  const slabs = [
    { name: "control gate", y: -250, col: "#9fb6e6", h: 90 },
    { name: "floating gate", y: -90, col: STO, h: 110, hot: true },
    { name: "channel", y: 100, col: "#7c8aa6", h: 90 },
  ];
  const el = React.useMemo(() => { const g = mulberry32(33); return Array.from({ length: 12 }, () => ({ x: g() * 400 - 200, y: g() * 60 - 30 })); }, []);
  const keys: CamKey[] = [
    { t: 16.25, x: -90, y: -150, z: -300, ry: 22, rx: 10, rz: -3 },
    { t: 19, x: 40, y: -190, z: -20, ry: -8, rx: 2 },
    { t: 21.875, x: 90, y: -200, z: 140, ry: -20, rx: -4, rz: 3 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="01" seed={11} count={12} color={STO} size={110} />
      {slabs.map((s, i) => {
        const k = e(lt, 0.3 + i * 0.35, 0.9);
        return (
          <Plane key={s.name} x={-40} y={s.y + 80} z={(1 - k) * -600 + (1 - i) * 0} rx={58} rz={-4} opacity={k} style={P3}>
            <div style={{ width: 560, height: 200 + s.h, borderRadius: 18, background: `linear-gradient(135deg, ${s.col}dd, ${s.col}77)`, border: `3px solid ${s.hot ? "#fff" : s.col}`, boxShadow: s.hot && power <= 0.5 ? `0 0 70px ${STO}` : "0 30px 60px rgba(0,0,0,0.5)", position: "relative" }}>
              {s.hot && el.map((p, j) => <div key={j} style={{ position: "absolute", left: 280 + p.x * 1.2 - 10, top: 150 + p.y * 1.3 - 10, width: 26, height: 26, borderRadius: 26, background: RAM, boxShadow: `0 0 18px ${RAM}`, border: "2px solid #fff6", opacity: e(lt, 1.8 + j * 0.05, 0.4) }} />)}
            </div>
          </Plane>
        );
      })}
      {slabs.map((s, i) => (
        <Plane key={s.name + "l"} x={0} y={s.y + (i === 1 ? 105 : 100)} z={140} opacity={e(lt, 0.9 + i * 0.35, 0.6)}>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 44, color: s.hot ? "#fff" : "#dfe9ff", background: "rgba(13,12,17,0.78)", padding: "8px 24px", borderRadius: 12, whiteSpace: "nowrap", border: `2px solid ${s.col}` }}>{s.name}</div>
        </Plane>
      ))}
      <Plane x={290} y={-330} opacity={e(lt, 0.5, 0.7)}><div style={{ transform: "scale(0.82)", transformOrigin: "100% 50%" }}><Power on={power} /></div></Plane>
      <Plane x={0} y={405} opacity={e(lt, OFF + 0.6, 0.6)} z={(1 - e(lt, OFF + 0.6, 0.6)) * -200}>
        <Chip text="non-volatile" color="#7fe29b" size={48} />
      </Plane>
      <Plane x={0} y={405} opacity={e(lt, 1.8, 0.6) * (lt < OFF + 0.4 ? 1 : 0)}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 36, color: C.orangeSoft, whiteSpace: "nowrap" }}>charge trapped in the floating gate</div>
      </Plane>
    </World>
  );
};

/* ---------- Race (log) ---------- */
const Lane: React.FC<{ y: number; label: string; col: string; frac: number; value: string; done: boolean; w?: number }> = ({ y, label, col, frac, value, done, w = 760 }) => (
  <Plane x={0} y={y}>
    <div style={{ width: w }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 44, color: col, marginBottom: 12 }}>
        <span>{label}</span><span style={{ color: done ? "#fff" : "#9d98a4" }}>{value}</span>
      </div>
      <div style={{ height: 70, borderRadius: 16, background: "rgba(255,255,255,0.07)", border: "2px solid rgba(255,255,255,0.12)", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${frac * 100}%`, background: `linear-gradient(90deg, ${col}99, ${col})`, boxShadow: done ? `0 0 40px ${col}` : undefined }} />
      </div>
    </div>
  </Plane>
);

const RaceLog: React.FC = () => {
  const { lt } = useScene();
  const LMAX = Math.log10(150000);
  const run = clamp((lt - 1.2) / 3.4);
  const clockLog = easeInOutCubic(run) * LMAX; // log10 of elapsed ns
  const ns = Math.pow(10, clockLog);
  const ramDone = ns >= 100, ssdDone = run >= 1;
  const ramFrac = Math.min(clockLog, 2) / LMAX, ssdFrac = Math.min(clockLog, LMAX) / LMAX;
  const kIn = e(lt, 0.2, 0.8);
  const ratio = Math.round(1500 * easeOutExpo(clamp((lt - 4.6) / 0.9)));
  const keys: CamKey[] = [
    { t: 21.875, x: -120, y: -100, z: -260, ry: 18, rx: 12, rz: -2 },
    { t: 26, x: 50, y: -150, z: 20, ry: -6, rx: 3 },
    { t: 30, x: 110, y: -170, z: 170, ry: -14, rx: -2, rz: 2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="ns" seed={12} count={12} color={MINT} size={110} />
      <Plane x={0} y={-230} opacity={kIn} z={(1 - kIn) * -300}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 38, color: "#9d98a4", letterSpacing: "0.12em" }}>ELAPSED TIME · LOG SCALE</div>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 96, color: C.cream, marginTop: 6 }}>{fmt(ns)} <span style={{ fontSize: 48, color: "#9d98a4" }}>ns</span></div>
        </div>
      </Plane>
      <Plane x={0} y={-40} opacity={kIn}>
        <div style={{ position: "relative", width: 760, height: 30 }}>
          {[["10 ns", 1], ["1 µs", 3], ["100 µs", 5]].map(([l, p]) => (
            <div key={String(l)} style={{ position: "absolute", left: (Number(p) / LMAX) * 760, top: 0, transform: "translateX(-50%)", textAlign: "center", fontFamily: FONT_MONO, fontSize: 28, color: "#77727d", whiteSpace: "nowrap" }}>{l}</div>
          ))}
        </div>
      </Plane>
      <Lane y={90} label="RAM" col={RAM} frac={ramFrac * kIn} value="100 ns" done={ramDone} />
      <Lane y={260} label="SSD" col={STO} frac={ssdFrac * kIn} value="150,000 ns" done={ssdDone} />
      <Plane x={0} y={395} opacity={e(lt, 4.6, 0.6)} z={(1 - e(lt, 4.6, 0.6)) * -240}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 84, color: C.cream, whiteSpace: "nowrap" }}>≈ <span style={{ color: MINT }}>{fmt(ratio)}</span>×</div>
      </Plane>
      <Plane x={0} y={470} opacity={e(lt, 1.4, 0.6)}><div style={{ fontFamily: FONT_MONO, fontWeight: 600, fontSize: 28, color: "#8c8793", whiteSpace: "nowrap" }}>4 KB random read · c. 2012 · varies by hardware</div></Plane>
    </World>
  );
};

const RaceLin: React.FC = () => {
  const { lt } = useScene();
  const run = easeInOutCubic(clamp((lt - 1.0) / 3.0));
  const us = run * 1000;
  const kIn = e(lt, 0.2, 0.8);
  const ratio = (4 * easeOutExpo(clamp((lt - 4.1) / 0.8)));
  const keys: CamKey[] = [
    { t: 30, x: 130, y: -100, z: -260, ry: -18, rx: 12, rz: 2 },
    { t: 32.5, x: -20, y: -150, z: 10, ry: 5, rx: 2 },
    { t: 35, x: -110, y: -170, z: 150, ry: 12, rx: -3, rz: -2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="µs" seed={13} count={12} color={MINT} size={110} />
      <Plane x={0} y={-230} opacity={kIn} z={(1 - kIn) * -300}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 38, color: "#9d98a4", letterSpacing: "0.12em" }}>READ 1 MB IN ORDER</div>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 96, color: C.cream, marginTop: 6 }}>{fmt(us)} <span style={{ fontSize: 48, color: "#9d98a4" }}>µs</span></div>
        </div>
      </Plane>
      <Lane y={20} label="RAM" col={RAM} frac={Math.min(us, 250) / 1000 * kIn} value="250 µs" done={us >= 250} />
      <Lane y={190} label="SSD" col={STO} frac={Math.min(us, 1000) / 1000 * kIn} value="1 ms" done={us >= 1000} />
      <Plane x={0} y={345} opacity={e(lt, 4.1, 0.6)} z={(1 - e(lt, 4.1, 0.6)) * -240}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 84, color: C.cream, whiteSpace: "nowrap" }}>≈ <span style={{ color: MINT }}>{ratio.toFixed(0)}</span>×</div>
      </Plane>
      <Plane x={0} y={430} opacity={e(lt, 1.4, 0.6)}><div style={{ fontFamily: FONT_MONO, fontWeight: 600, fontSize: 28, color: "#8c8793", whiteSpace: "nowrap" }}>c. 2012 · varies by hardware</div></Plane>
    </World>
  );
};

/* ---------- Load: app icon travels ---------- */
const Load: React.FC = () => {
  const { lt } = useScene();
  const f = easeInOutCubic(clamp((lt - 0.9) / 1.5));
  const x = lerp(250, -250, f), y = -30 - Math.sin(f * Math.PI) * 330, z = Math.sin(f * Math.PI) * 220;
  const kL = e(lt, 0.1, 0.8), kR = e(lt, 0.0, 0.8);
  const landed = lt > 2.4;
  const keys: CamKey[] = [
    { t: 35, x: 100, y: -110, z: -200, ry: -14, rx: 8, rz: 2 },
    { t: 37.2, x: -40, y: -140, z: 30, ry: 4, rx: -1 },
    { t: 39.375, x: -90, y: -150, z: 160, ry: 10, rx: -3, rz: -2 },
  ];
  const trail = Array.from({ length: 7 }, (_, i) => { const ff = Math.max(0, f - i * 0.045); return { x: lerp(250, -250, ff), y: -30 - Math.sin(ff * Math.PI) * 330, z: Math.sin(ff * Math.PI) * 220, o: (1 - i / 7) * 0.4 * (f > 0 && f < 1 ? 1 : 0) }; });
  return (
    <World keys={keys}>
      <Floaters chars="01" seed={14} count={12} color={MINT} size={110} />
      <Plane x={-250} y={-30} ry={30} opacity={kL} style={P3}><Bench k={1} lt={lt + 3} /></Plane>
      <Plane x={250} y={-30} ry={-30} opacity={kR} style={P3}><Cabinet k={1} lt={lt + 3} /></Plane>
      {trail.map((p, i) => <Plane key={i} x={p.x} y={p.y} z={p.z} opacity={p.o}><div style={{ width: 90, height: 90, borderRadius: 22, background: MINT }} /></Plane>)}
      {!landed && (
        <Plane x={x} y={y} z={z} rz={(1 - f) * 0 + f * -14} opacity={e(lt, 0.4, 0.4)}>
          <div style={{ width: 130, height: 130, borderRadius: 30, background: "#201f27", border: `4px solid ${MINT}`, boxShadow: `0 0 50px ${MINT}88`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 28, color: MINT }}>App</div>
        </Plane>
      )}
      {landed && (
        <Plane x={-250 + 30} y={-170} z={80 + 10 * Math.sin(lt * 3)} opacity={1}>
          <div style={{ width: 130, height: 130, borderRadius: 30, background: "#201f27", border: `4px solid ${MINT}`, boxShadow: `0 0 50px ${MINT}88`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 28, color: MINT, transform: `scale(${1 + 0.12 * Math.max(0, 1 - (lt - 2.4) * 3)})` }}>App</div>
        </Plane>
      )}
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} brandUntil={0}>
    <Scene a={0} b={3.125} enter={0}>
      <Kinetic text={"Why does RAM forget\nwhen *power* goes off?"} at={0.15} out={2.75} size={80} style={head} accent={C.orangeSoft} />
      <Hook />
    </Scene>
    <Scene a={3.125} b={9.375}>
      <Kinetic text={"RAM = the *workbench*"} at={3.3} out={8.9} size={88} style={head} accent={C.orangeSoft} />
      <Split />
    </Scene>
    <Scene a={9.375} b={16.25}>
      <Kinetic text={"RAM is *volatile*"} at={9.55} out={15.8} size={96} style={head} accent={C.orangeSoft} />
      <Dram />
    </Scene>
    <Scene a={16.25} b={21.875}>
      <Kinetic text={"Storage keeps data\n*without power*"} at={16.4} out={21.4} size={84} style={head} accent={C.blueLight} />
      <Flash />
    </Scene>
    <Scene a={21.875} b={30}>
      <Kinetic text={"RAM access:\n~1,500× *faster*"} at={22.05} out={29.5} size={84} style={head} accent={C.orangeSoft} />
      <RaceLog />
    </Scene>
    <Scene a={30} b={35}>
      <Kinetic text={"Big files:\nthe gap *shrinks*"} at={30.15} out={34.6} size={84} style={head} accent={C.blueLight} />
      <RaceLin />
    </Scene>
    <Scene a={35} b={39.375}>
      <Kinetic text={"Storage loads\ninto *RAM*"} at={35.15} out={37.3} size={88} style={head} accent={C.orangeSoft} />
      <Kinetic text={"Fast, but *forgets.*\nSlower, but *remembers.*"} at={37.5} out={39.0} size={72} style={head} accent={C.blueLight} />
      <Load />
    </Scene>
    <Scene a={39.375} b={43.125} exit={0.01}>
      <EndCard at={39.6} tagline={"More at *DevFoundy Academy.*"} url />
    </Scene>
  </VideoFrame>
);
