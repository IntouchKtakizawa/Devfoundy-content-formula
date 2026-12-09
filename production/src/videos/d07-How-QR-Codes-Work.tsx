import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, easeOutExpo, easeInOutCubic, easeOutBack, smooth, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, driftKeys, CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d07-How-QR-Codes-Work.meta.json";
import type { VideoMeta } from "../kit/types";
import { qrV1, qrFake, QR, Kind } from "./d07-How-QR-Codes-Work.parts";

const M = meta as VideoMeta;
const PAPER = "#f4efe2", INK = "#17161b", GREY = "#bdb8aa", DATA = "#3339a9";
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const Q1 = qrV1("DEVFOUNDY");
const headStyle: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };

type Colour = (k: Kind, dark: boolean, x: number, y: number) => string | null;
/** A QR card: paper + ink modules, each coloured by `colour`. Modules animate in via `mod(x,y)` -> {k:0..1 in-progress}. */
const QRCard: React.FC<{ qr: QR; size: number; colour?: Colour; fly?: (x: number, y: number) => number; card?: number }> = ({ qr, size, colour, fly, card = 1 }) => {
  const m = size / qr.n, pad = size * 0.075;
  const mods: React.ReactNode[] = [];
  for (let y = 0; y < qr.n; y++) for (let x = 0; x < qr.n; x++) {
    const d = qr.dark[y][x];
    const c = colour ? colour(qr.kind[y][x], d, x, y) : d ? INK : null;
    if (!c) continue;
    const k = fly ? fly(x, y) : 1;
    if (k <= 0.003) continue;
    mods.push(<div key={y * 100 + x} style={{ position: "absolute", left: pad + x * m, top: pad + y * m, width: m + 0.6, height: m + 0.6, background: c, opacity: Math.min(1, k * 2), transform: `translate3d(0,0,${(1 - k) * 520}px)`, borderRadius: m * 0.06 }} />);
  }
  return (
    <div style={{ position: "relative", width: size + pad * 2, height: size + pad * 2, borderRadius: size * 0.05, background: PAPER, opacity: card, boxShadow: "0 50px 110px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.06)", transformStyle: "preserve-3d" }}>
      {mods}
    </div>
  );
};

/** Big dense QR as one SVG path (for 57 and 177 modules). */
const QRSvg: React.FC<{ qr: QR; size: number; grey?: boolean }> = ({ qr, size, grey }) => {
  const pad = size * 0.075, m = size / qr.n;
  const { ink, fin } = React.useMemo(() => {
    let a = "", b = "";
    for (let y = 0; y < qr.n; y++) for (let x = 0; x < qr.n; x++) if (qr.dark[y][x]) { const s = `M${(x * m).toFixed(2)} ${(y * m).toFixed(2)}h${(m + 0.05).toFixed(2)}v${(m + 0.05).toFixed(2)}h-${(m + 0.05).toFixed(2)}z`; if (qr.kind[y][x] === "f") b += s; else a += s; }
    return { ink: a, fin: b };
  }, [qr, m]);
  return (
    <div style={{ position: "relative", width: size + pad * 2, height: size + pad * 2, borderRadius: size * 0.05, background: PAPER, boxShadow: "0 50px 110px rgba(0,0,0,0.55)" }}>
      <svg style={{ position: "absolute", left: pad, top: pad }} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <path d={ink} fill={DATA} />
        <path d={fin} fill={grey ? GREY : C.orange} />
      </svg>
    </div>
  );
};

const camA = (a: number, b: number, s: number): CamKey[] => [
  { t: a, x: -40 * s, y: -60, z: -120, ry: 10 * s, rx: 5, rz: -1.5 * s },
  { t: (a + b) / 2, x: 10 * s, y: -90, z: 40, ry: -4 * s, rx: -1.5 },
  { t: b, x: 50 * s, y: -110, z: 200, ry: -9 * s, rx: -4, rz: 1.5 * s },
];

/* ---------- HOOK + 1994 share one persistent QR (0 -> 8.4) ---------- */
const Intro: React.FC = () => {
  const t = useT();
  const r = React.useMemo(() => { const g = mulberry32(77); return Array.from({ length: 21 * 21 }, () => g()); }, []);
  const fly = (x: number, y: number) => {
    const dist = Math.hypot(x - 10, y - 10);
    return e(t, 0.15 + dist * 0.045 + r[y * 21 + x] * 0.45, 0.8);
  };
  const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
  const hot = t > 1.6 && t < 3.0;
  const colour: Colour = (k, d) => (!d ? null : k === "f" ? (hot && pulse > 0.5 ? "#ff8a66" : C.orange) : INK);
  const keys: CamKey[] = [
    { t: 0, x: -50, y: -40, z: -260, ry: 16, rx: 10, rz: -2 },
    { t: 3, x: 40, y: -70, z: 10, ry: -9, rx: 2, rz: 1 },
    { t: 5.4, x: -20, y: -80, z: 90, ry: 6, rx: -1 },
    { t: 8.4, x: 50, y: -100, z: 180, ry: -8, rx: -3, rz: 1.5 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="01" seed={7} count={14} color="#9fa3ff" size={110} />
      <Plane x={0} y={-10} z={0} rx={0} ry={0} style={{ transformStyle: "preserve-3d" } as React.CSSProperties}>
        <QRCard qr={Q1} size={510} colour={colour} fly={fly} card={0.1 + 0.9 * e(t, 0.1, 0.7)} />
      </Plane>
      <Plane x={0} y={350} z={(1 - e(t, 3.3, 0.9)) * -300} opacity={e(t, 3.3, 0.9)}>
        <Chip text="Denso Wave (then a division of Denso)" color={C.orangeSoft} size={30} />
      </Plane>
      <Plane x={0} y={420} z={(1 - e(t, 4.5, 0.9)) * -300} opacity={e(t, 4.5, 0.9)}>
        <Chip text="QR = quick response" color={C.blueLight} size={30} />
      </Plane>
    </World>
  );
};

/* ---------- Scene 2: finder pattern 1:1:3:1:1 ---------- */
const Finder: React.FC = () => {
  const { lt } = useScene();
  const SIZE = 400, m = SIZE / 21, pad = SIZE * 0.075;
  // angle schedule
  const ang = lt < 1.8 ? 0 : lt < 2.4 ? 45 * easeInOutCubic((lt - 1.8) / 0.6) : lt < 3.6 ? 45 : lt < 4.2 ? 45 + 45 * easeInOutCubic((lt - 3.6) / 0.6) : 90;
  const th = (ang * Math.PI) / 180;
  const fx = -(SIZE / 2) + 3.5 * m, fy = fx; // top-left finder centre (local)
  const cy = fx * Math.sin(th) + fy * Math.cos(th); // after rotation
  const cx = fx * Math.cos(th) - fy * Math.sin(th);
  const half = 3.5 * m * (ang === 45 ? Math.SQRT2 : 1) * (Math.abs(ang % 90 - 45) < 40 ? 1 : 1);
  const ext = (() => { const a = ((ang % 90) + 90) % 90; const tt = Math.min(a, 90 - a) * Math.PI / 180; return 3.5 * m / Math.cos(tt) ; })();
  const sweeps = [0.6, 2.4, 4.2];
  const ready = sweeps.map((s) => clamp((lt - s) / 0.9));
  const cur = lt < 2.2 ? 0 : lt < 4.0 ? 1 : 2;
  const f = ready[cur];
  const sx = -330 + f * 660;
  const prog = clamp((sx - (cx - ext)) / (2 * ext));
  const locked = [lt > 1.5, lt > 3.3, lt > 5.1];
  const lockNow = locked[cur] || (cur === 2 && lt > 5.1);
  const bars = [1, 1, 3, 1, 1];
  const BW = 700, unit = BW / 7;
  const readoutIn = e(lt, 0.2, 0.8);
  let acc = 0;
  const showScan = (lt > sweeps[cur] - 0.05) && f < 1.0 + 0.0;
  return (
    <World keys={camA(8.4, 13.8, 1)}>
      <Floaters chars="01" seed={8} count={12} color="#9fa3ff" size={110} />
      <Plane x={0} y={-150} rz={ang} z={20} style={{ transformStyle: "preserve-3d" } as React.CSSProperties}>
        <QRCard qr={Q1} size={SIZE} colour={(k, d) => (!d ? null : k === "f" ? C.orange : INK)} />
      </Plane>
      {/* reading band + head */}
      <Plane x={0} y={-150 + cy} z={30} opacity={e(lt, 0.4)}>
        <div style={{ width: 640, height: 6, background: "linear-gradient(90deg, transparent, #8e92ff 15%, #8e92ff 85%, transparent)", opacity: 0.55, borderRadius: 3, boxShadow: "0 0 24px #8e92ff88" }} />
      </Plane>
      {showScan && (
        <Plane x={sx} y={-150 + cy} z={40}>
          <div style={{ width: 34, height: 34, borderRadius: 34, background: "#fff", boxShadow: "0 0 40px 12px #8e92ffcc" }} />
        </Plane>
      )}
      {/* readout strip */}
      <Plane x={0} y={215} z={(1 - readoutIn) * -300} opacity={readoutIn}>
        <div style={{ width: BW, position: "relative" }}>
          <div style={{ display: "flex", height: 92, borderRadius: 14, overflow: "hidden", border: `3px solid ${lockNow && f >= 1 ? "#5bd47f" : "rgba(255,255,255,0.25)"}`, background: PAPER }}>
            {bars.map((w, i) => {
              const start = acc / 7; acc += w;
              const fill = clamp((prog - start) / (w / 7));
              const dark = i % 2 === 0;
              return (
                <div key={i} style={{ width: w * unit, position: "relative", background: dark ? "#e3ddcc" : PAPER, borderRight: i < 4 ? "1px solid rgba(23,22,27,0.12)" : undefined }}>
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: dark ? INK : PAPER }} />
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", marginTop: 14 }}>
            {bars.map((w, i) => (
              <div key={i} style={{ width: w * unit, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 44, color: C.cream }}>{w}</div>
            ))}
          </div>
        </div>
      </Plane>
      {/* angle + tick */}
      <Plane x={-230} y={370} opacity={readoutIn}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 58, color: C.cream }}>{Math.round(ang)}°</div>
      </Plane>
      <Plane x={190} y={370} opacity={readoutIn}>
        <div style={{ opacity: f >= 1 ? 1 : 0.0, transform: `scale(${easeOutBack(clamp((lt - [1.5, 3.3, 5.1][cur]) / 0.4), 2)})`, display: "flex", alignItems: "center", gap: 14, padding: "10px 26px", borderRadius: 999, background: "#5bd47f22", border: "2px solid #5bd47f", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: "#7fe29b" }}>
          <span style={{ fontSize: 46 }}>✓</span> 1:1:3:1:1
        </div>
      </Plane>
      <Plane x={0} y={-440 - 20} opacity={e(lt, 3.8, 0.7)} z={(1 - e(lt, 3.8, 0.7)) * -200}>
        <div />
      </Plane>
    </World>
  );
};

/* ---------- Scene 3: data modules & size ---------- */
const Data: React.FC = () => {
  const { lt } = useScene();
  const grey = e(lt, 0.5, 0.6);
  const SIZE = 560;
  const stages = [{ v: 1, n: 21, a: 0, b: 2.4 }, { v: 10, n: 57, a: 2.4, b: 4.2 }, { v: 40, n: 177, a: 4.2, b: 6.1 }];
  const qrs = React.useMemo(() => [Q1, qrFake(10), qrFake(40)], []);
  const cur = lt < 2.4 ? 0 : lt < 4.2 ? 1 : 2;
  const st = stages[cur];
  const ks = e(lt, st.a + 0.05, 0.7);
  const pulse = (x: number, y: number) => 0.5 + 0.5 * Math.sin(lt * 6 - (x + y) * 0.45);
  const colour: Colour = (k, d, x, y) => (!d ? null : k === "f" ? (grey > 0.5 ? GREY : C.orange) : DATA);
  const sum = `4 × ${st.v} + 17 = ${st.n}`;
  const dim = `${st.n} × ${st.n}`;
  return (
    <World keys={[
      { t: 13.8, x: 60, y: -60, z: -100, ry: -12, rx: 6, rz: 2 },
      { t: 16.8, x: -20, y: -110, z: 120, ry: 4, rx: -2 },
      { t: 19.8, x: -60, y: -130, z: 300, ry: 9, rx: -4, rz: -2 },
    ]}>
      <Floaters chars="01" seed={9} count={12} color="#9fa3ff" size={110} />
      <Plane x={0} y={-110} z={(1 - ks) * -380} rz={(1 - ks) * (cur % 2 ? -8 : 8)} opacity={smooth(clamp(ks * 2.5))} style={{ transformStyle: "preserve-3d" } as React.CSSProperties}>
        {cur === 0 ? <QRCard qr={qrs[0]} size={SIZE} colour={(k, d, x, y) => (!d ? null : k === "f" ? (grey > 0.5 ? GREY : C.orange) : (pulse(x, y) > 0.55 && grey > 0.8 ? "#5a60ff" : DATA))} /> : <QRSvg qr={qrs[cur]} size={SIZE} grey />}
      </Plane>
      {/* size bracket */}
      <Plane x={0} y={-110 - SIZE / 2 - 80} opacity={e(lt, st.a + 0.5, 0.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 50, color: C.cream }}>{dim}</div>
          <div style={{ width: SIZE + 40, height: 18, borderLeft: `4px solid ${C.orangeSoft}`, borderRight: `4px solid ${C.orangeSoft}`, borderBottom: `4px solid ${C.orangeSoft}`, borderRadius: "0 0 8px 8px" }} />
        </div>
      </Plane>
      <Plane x={0} y={300} opacity={e(lt, st.a + 0.7, 0.6)} z={(1 - e(lt, st.a + 0.7, 0.6)) * -240}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 38, color: "#9d98a4", letterSpacing: "0.08em" }}>VERSION {st.v}</div>
          <Chip text={sum} color={C.orangeSoft} size={46} />
        </div>
      </Plane>
    </World>
  );
};

/* ---------- Scene 4: error correction ---------- */
const BLOT = { x: 12, y: 14, r: 1.8 };
const Repair: React.FC = () => {
  const { lt } = useScene();
  const SIZE = 460, m = SIZE / 21, pad = SIZE * 0.075;
  const split = e(lt, 0.5, 0.7);
  const tiles = lt;
  const blotK = e(lt, 2.4, 0.5);
  const fixK = e(lt, 3.6, 0.5);
  const damaged = React.useMemo(() => { const s = new Set<number>(); for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) if (Math.hypot(x - BLOT.x, y - BLOT.y) <= BLOT.r && Q1.cw[y][x] >= 0) s.add(Q1.cw[y][x]); return s; }, []);
  const colour: Colour = (k, d) => (!d ? null : k === "f" ? INK : split < 0.05 ? INK : k === "e" ? C.orange : k === "d" ? DATA : INK);
  const levels = [["L", "7%"], ["M", "15%"], ["Q", "25%"], ["H", "30%"]];
  const lv = e(lt, 4.2, 0.7);
  const bx = pad + (BLOT.x + 0.5) * m - (SIZE + pad * 2) / 2, by = pad + (BLOT.y + 0.5) * m - (SIZE + pad * 2) / 2;
  const T = 60, G = 8;
  return (
    <World keys={[
      { t: 19.8, x: 70, y: -80, z: -140, ry: -14, rx: 6, rz: 2 },
      { t: 23.4, x: -20, y: -130, z: 80, ry: 5, rx: -2 },
      { t: 27, x: -70, y: -130, z: 260, ry: 11, rx: -4, rz: -2 },
    ]}>
      <Floaters chars="01" seed={10} count={12} color="#9fa3ff" size={110} />
      <Plane x={0} y={-190} z={0} style={{ transformStyle: "preserve-3d" } as React.CSSProperties}>
        <QRCard qr={Q1} size={SIZE} colour={colour} fly={() => 1} />
        {/* coffee-stain blot */}
        <div style={{ position: "absolute", left: "50%", top: "50%", transform: `translate3d(${bx}px, ${by}px, 24px) scale(${blotK}) rotate(${(1 - blotK) * 40}deg)`, opacity: blotK * (1 - fixK * 0.0) }}>
          <div style={{ width: m * 4.6, height: m * 4.2, marginLeft: -m * 2.3, marginTop: -m * 2.1, borderRadius: "46% 54% 52% 48% / 55% 45% 55% 45%", background: "radial-gradient(circle at 40% 40%, #6e4a33 0%, #4b2f20 70%, #3a2418 100%)", boxShadow: "0 0 0 5px rgba(110,74,51,0.55), 0 14px 30px rgba(0,0,0,0.45)" }} />
        </div>
      </Plane>
      {/* byte tiles: 26 codewords */}
      <Plane x={0} y={135} opacity={e(lt, 1.1, 0.5)}>
        <div style={{ width: 13 * (T + G), display: "flex", flexWrap: "wrap", gap: G }}>
          {Array.from({ length: 26 }, (_, i) => {
            const k = e(tiles, 1.1 + i * 0.03, 0.5);
            const isEc = i >= 19, bad = damaged.has(i) && blotK > 0.8;
            const ok = bad && fixK > 0.5;
            return (
              <div key={i} style={{ width: T, height: T, borderRadius: 12, background: isEc ? C.orange : DATA, opacity: k, transform: `translateY(${(1 - k) * 40}px) scale(${bad && !ok ? 1 + 0.05 * Math.sin(lt * 18) : 1})`, border: bad ? `4px solid ${ok ? "#5bd47f" : "#ff4d4d"}` : "4px solid transparent", boxShadow: bad ? `0 0 28px ${ok ? "#5bd47f88" : "#ff4d4d88"}` : undefined, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 26, color: isEc ? "#17161b" : "#e8e6ff" }}>{bad ? (ok ? "✓" : "✕") : ""}</div>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={285} opacity={e(lt, 1.5, 0.6)}>
        <div style={{ display: "flex", gap: 22, alignItems: "center", whiteSpace: "nowrap" }}>
          <Chip text="19 data" color="#c0bbff" size={34} />
          <span style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: C.cream }}>+</span>
          <Chip text="7 spare" color={C.orange} size={34} />
        </div>
      </Plane>
      <Plane x={0} y={365} opacity={Math.max(0, blotK - fixK) + fixK}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 34, color: fixK > 0.5 ? "#7fe29b" : "#ff8d8d", whiteSpace: "nowrap" }}>
          {fixK > 0.5 ? `${damaged.size} bytes damaged · restored ✓` : `${damaged.size} bytes damaged`}
        </div>
      </Plane>
      {/* level bar */}
      <Plane x={0} y={-520} opacity={0}><div /></Plane>
      <Plane x={0} y={-190 - SIZE / 2 - 65} opacity={lv} z={(1 - lv) * -200}>
        <div style={{ display: "flex", gap: 12 }}>
          {levels.map(([l, p], i) => (
            <div key={l} style={{ width: 190, padding: "12px 0", borderRadius: 16, textAlign: "center", background: `rgba(142,146,255,${0.1 + i * 0.07})`, border: "2px solid rgba(192,187,255,0.5)", fontFamily: FONT_MONO, color: C.cream }}>
              <span style={{ fontWeight: 800, fontSize: 42 }}>{l}</span> <span style={{ fontWeight: 600, fontSize: 34, color: C.orangeSoft }}>≈{p}</span>
            </div>
          ))}
        </div>
      </Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} brandUntil={24}>
    <Scene a={0} b={8.4} enter={0}>
      <Intro />
      <Kinetic text={"Why three big\nsquares on a *QR code?*"} at={0.15} out={2.6} size={84} style={headStyle} accent={C.blueLight} />
      <Kinetic text={"Announced in *1994*"} at={3.1} out={8} size={92} style={headStyle} accent={C.orangeSoft} />
    </Scene>
    <Scene a={8.4} b={13.8}>
      <Kinetic text={"Three squares =\n*1:1:3:1:1*"} at={8.6} out={13.3} size={86} style={headStyle} accent={C.orangeSoft} />
      <Finder />
    </Scene>
    <Scene a={13.8} b={19.8}>
      <Kinetic text={"The rest:\n*data modules*"} at={14} out={19.3} size={86} style={headStyle} accent={C.blueLight} />
      <Data />
    </Scene>
    <Scene a={19.8} b={27}>
      <Kinetic text={"Extra bytes\nfix *damage*"} at={20} out={24.9} size={86} style={headStyle} accent={C.orangeSoft} />
      <Kinetic text={"*Reed-Solomon*\ncodes"} at={25.4} size={86} style={headStyle} accent={C.blueLight} />
      <Repair />
    </Scene>
    <Scene a={27} b={30} exit={0.01}>
      <EndCard at={27.2} tagline={"More tech, *explained.*"} />
    </Scene>
  </VideoFrame>
);
