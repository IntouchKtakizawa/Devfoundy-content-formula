import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, SCHOOL, clamp, easeInOutCubic, easeOutExpo, easeOutBack, mulberry32, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d20-How-Computers-Compress-Files.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const AMB = SCHOOL.professional; // amber accent
const GREEN = "#4fd18b";
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const io = (t: number, a: number, d: number) => easeInOutCubic(clamp((t - a) / d));
const head = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;
const Mono = FONT_MONO;

const Tick: React.FC<{ s?: number }> = ({ s = 60 }) => (
  <svg width={s} height={s} viewBox="0 0 60 60"><circle cx={30} cy={30} r={28} fill={GREEN} /><path d="M16 31 L26 41 L45 19" stroke="#0d0c11" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** A strip of coloured cells (W cream / B orange). */
const Strip: React.FC<{ pat: string; cw: number; ch: number; gap: number; dim?: number }> = ({ pat, cw, ch, gap, dim = 1 }) => (
  <div style={{ display: "flex", gap, opacity: dim }}>
    {pat.split("").map((c, i) => <div key={i} style={{ width: cw, height: ch, borderRadius: Math.min(cw, ch) * 0.2, background: c === "B" ? C.orange : "#f7f2e4", opacity: c === "B" ? 1 : 0.88 }} />)}
  </div>
);

/* ---- hook ---- */
const Hook: React.FC = () => {
  const t = useT();
  const pat = "WWBWWWBBWWBWWWWBWWBWWWBW";
  const squeeze = io(t, 0.9, 1.2);
  const k = e(t, 0, 0.7);
  const sx = 1 - 0.72 * squeeze;
  return (
    <World keys={[{ t: 0, x: -80, y: -90, z: -120, ry: 10, rx: 3 }, { t: 3, x: 60, y: -100, z: 120, ry: -6, rx: -1 }]}>
      <Floaters chars="WBWB1100" seed={20} count={12} color="#f2d79b" />
      <Plane x={0} y={-60} z={(1 - k) * -500} opacity={k}>
        <div style={{ transform: `scaleX(${sx})` }}><Strip pat={pat} cw={30} ch={150} gap={6} /></div>
      </Plane>
      {[-1, 1].map((d) => (
        <Plane key={d} x={d * (450 - squeeze * 130)} y={-60} z={20} opacity={e(t, 0.5, 0.5)}>
          <div style={{ width: 34, height: 230, borderRadius: 17, background: AMB, boxShadow: `0 0 50px ${AMB}66` }} />
        </Plane>
      ))}
      <Plane x={0} y={190} opacity={e(t, 1.8, 0.6)} z={(1 - e(t, 1.8, 0.6)) * -300}>
        <div style={{ fontFamily: Mono, fontWeight: 700, fontSize: 40, color: C.cream, whiteSpace: "nowrap" }}>same data, <span style={{ color: AMB }}>fewer bytes</span> ?</div>
      </Plane>
    </World>
  );
};

/* ---- 1: lossless ---- */
const Lossless: React.FC = () => {
  const { lt } = useScene();
  const pat = "WWBWWWBBWWBWWWWBWWBB";
  const down = io(lt, 0.9, 0.8), up = io(lt, 2.4, 0.8);
  const y = lt < 2.2 ? -300 + 200 * down : -100 + 200 * up;
  const sx = lt < 2.2 ? 1 - 0.78 * down : 0.22 + 0.78 * up;
  const k = e(lt, 0.1, 0.7);
  const bx = e(lt, 0.7, 0.5);
  const pulse = lt > 1.7 && lt < 2.5 ? 1 + 0.06 * Math.sin((lt - 1.7) * 14) : 1;
  return (
    <World keys={[{ t: 3, x: 90, y: -110, z: 60, ry: -8, rx: 3 }, { t: 7.2, x: -60, y: -90, z: -50, ry: 5, rx: 0 }]}>
      <Floaters chars="WB" seed={2} count={10} color="#f2d79b" />
      <Plane x={0} y={-300} z={(1 - k) * -400} opacity={k * (lt > 1.4 ? 0.5 : 1)}><Strip pat={pat} cw={36} ch={84} gap={6} /></Plane>
      <Plane x={0} y={-100} opacity={bx} scale={pulse}>
        <div style={{ width: 270, height: 130, borderRadius: 26, border: `3px solid ${AMB}`, background: "rgba(242,195,107,0.10)", boxShadow: `0 0 60px ${AMB}33`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: Mono, fontSize: 32, fontWeight: 700, color: AMB, letterSpacing: "0.08em" }}>COMPRESSED</div>
      </Plane>
      <Plane x={0} y={y} z={40} opacity={(lt > 0.9 ? 1 : 0) * (lt > 1.6 && lt < 2.3 ? 0 : 1)}>
        <div style={{ transform: `scaleX(${sx})`, filter: `drop-shadow(0 0 20px ${AMB}88)` }}><Strip pat={pat} cw={36} ch={84} gap={6} /></div>
      </Plane>
      <Plane x={0} y={100} opacity={e(lt, 3.1, 0.5)}><Strip pat={pat} cw={36} ch={84} gap={6} /></Plane>
      <Plane x={0} y={250} z={(1 - e(lt, 3.2, 0.6)) * -300} opacity={e(lt, 3.2, 0.5)}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Tick s={64} />
          <span style={{ fontFamily: Mono, fontWeight: 700, fontSize: 40, color: C.cream, whiteSpace: "nowrap" }}>bit-for-bit identical</span>
        </div>
      </Plane>
    </World>
  );
};

/* ---- 2: RLE ---- */
const RUNS: [number, string][] = [[12, "W"], [1, "B"], [12, "W"], [3, "B"], [24, "W"], [1, "B"], [14, "W"]];
const RLE_PAT = RUNS.map(([n, c]) => c.repeat(n)).join("");
const Rle: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.7);
  const sx0 = 8, step = 13;
  let acc = 0;
  const seg = RUNS.map(([n, c], i) => { const a = acc; acc += n; return { n, c, a, i }; });
  const chipW = 112, chipGap = 8, chipX0 = (888 - (7 * chipW + 6 * chipGap)) / 2;
  const count = Math.round(67 - 49 * io(lt, 3.0, 0.8));
  const text = "12W1B12W3B24W1B14W";
  return (
    <World keys={[{ t: 7.2, x: -90, y: -120, z: 40, ry: 7, rx: 3 }, { t: 12, x: 70, y: -80, z: -40, ry: -4, rx: 0 }]}>
      <Floaters chars="12WB3" seed={3} count={10} color="#f2d79b" />
      <Plane x={0} y={-110} z={(1 - k) * -500} rx={(1 - k) * 30} opacity={clamp(k * 2)}>
        <svg width={888} height={600} viewBox="0 0 888 600" style={{ overflow: "visible" }}>
          <text x={0} y={-8} fontFamily={Mono} fontSize={34} fontWeight={700} fill="#9d98a4">{`${RLE_PAT.length} characters`}</text>
          {RLE_PAT.split("").map((c, i) => <rect key={i} x={sx0 + i * step} y={30} width={11} height={84} rx={3} fill={c === "B" ? C.orange : "#f7f2e4"} opacity={c === "B" ? 1 : 0.85} />)}
          {seg.map((s) => {
            const p = e(lt, 0.8 + s.i * 0.27, 0.5);
            const x1 = sx0 + s.a * step, x2 = sx0 + (s.a + s.n) * step - 2;
            const cx = chipX0 + s.i * (chipW + chipGap) + chipW / 2, mx = (x1 + x2) / 2;
            const col = s.c === "B" ? C.orange : "#f7f2e4";
            return (
              <g key={s.i} opacity={p}>
                <rect x={x1} y={126} width={x2 - x1} height={6} rx={3} fill={AMB} />
                <path d={`M${mx} 136 L${cx} ${200 + (1 - p) * -30}`} stroke={AMB} strokeWidth={3} strokeDasharray="4 8" opacity={0.7} />
                <rect x={cx - chipW / 2} y={208} width={chipW} height={74} rx={20} fill="rgba(255,255,255,0.07)" stroke={col} strokeWidth={3} />
                <text x={cx} y={258} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={40} fill={col}>{`${s.n}${s.c}`}</text>
              </g>
            );
          })}
          <g opacity={e(lt, 2.7, 0.5)}>
            <text x={444} y={372} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={46} fill={C.cream} letterSpacing={2}>{text}</text>
            <text x={444} y={425} textAnchor="middle" fontFamily={Mono} fontWeight={700} fontSize={34} fill="#9d98a4">{`${text.length} characters`}</text>
          </g>
          <g opacity={e(lt, 3.0, 0.5)}>
            <text x={444} y={560} textAnchor="middle" fontFamily={FONT_SANS} fontWeight={800} fontSize={120} fill={C.cream} letterSpacing={-4}>{count}<tspan fill={AMB} fontFamily={FONT_SERIF} fontStyle="italic" fontWeight={500} fontSize={60} letterSpacing={0}>{"  characters"}</tspan></text>
          </g>
        </svg>
      </Plane>
    </World>
  );
};

/* ---- 3: Huffman ---- */
const LEAVES = [
  { ch: "A", n: 5, x: -340, code: "0" },
  { ch: "C", n: 1, x: -120, code: "100" },
  { ch: "D", n: 1, x: -10, code: "101" },
  { ch: "B", n: 2, x: 130, code: "110" },
  { ch: "R", n: 2, x: 260, code: "111" },
];
const NODES = { n2: { x: -65, y: 60, n: 2 }, n4: { x: 195, y: 60, n: 4 }, n6: { x: 65, y: 150, n: 6 }, root: { x: -132, y: 240, n: 11 } };
const LY = -150;
const Huff: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.7);
  const word = "ABRACADABRA".split("");
  const edge = (x1: number, y1: number, x2: number, y2: number, p: number, lab?: string) => (
    <g opacity={p}>
      <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke="#9d98a4" strokeWidth={4} strokeLinecap="round" />
      {lab && p > 0.9 && <text x={(x1 + x2) / 2 + (x2 > x1 ? 18 : -18)} y={(y1 + y2) / 2 + 8} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={30} fill={AMB}>{lab}</text>}
    </g>
  );
  const node = (cx: number, cy: number, n: number, p: number) => (
    <g opacity={p} transform={`translate(${cx} ${cy}) scale(${0.5 + 0.5 * p})`}>
      <circle r={36} fill="#1f1e25" stroke={AMB} strokeWidth={4} />
      <text y={13} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={36} fill={C.cream}>{n}</text>
    </g>
  );
  const m1 = e(lt, 1.9, 0.5), m2 = e(lt, 2.5, 0.5), m3 = e(lt, 3.1, 0.5), m4 = e(lt, 3.7, 0.5);
  const codeShow = (i: number) => e(lt, 4.3 + i * 0.22, 0.4);
  const L = (i: number) => LEAVES[i];
  return (
    <World keys={[{ t: 12, x: 80, y: -130, z: -20, ry: -6, rx: 3 }, { t: 18, x: -60, y: -70, z: 80, ry: 4, rx: -1 }]}>
      <Floaters chars="ABRCD01" seed={4} count={10} color="#f2d79b" />
      <Plane x={0} y={-55} scale={1.12} z={(1 - k) * -500} opacity={clamp(k * 2)}>
        <svg width={888} height={820} viewBox="-444 -460 888 820" style={{ overflow: "visible" }}>
          {/* word */}
          <g>{word.map((c, i) => <text key={i} x={-350 + i * 70} y={-380} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={72} fill={e(lt, 0.2 + i * 0.05, 0.4) > 0.5 ? (c === "A" ? AMB : C.cream) : "transparent"}>{c}</text>)}</g>
          {/* bars + leaves */}
          {LEAVES.map((l, i) => {
            const p = e(lt, 0.9 + i * 0.15, 0.6);
            const h = l.n * 28 * p;
            return (
              <g key={l.ch} opacity={clamp(p * 2)}>
                <rect x={l.x - 38} y={LY - 36 - h} width={76} height={h} rx={10} fill={l.ch === "A" ? AMB : "rgba(242,195,107,0.55)"} />
                <text x={l.x} y={LY - 36 - h - 14} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={34} fill={C.cream}>{l.n}</text>
                <circle cx={l.x} cy={LY} r={36} fill="#1f1e25" stroke={C.cream} strokeWidth={3} />
                <text x={l.x} y={LY + 13} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={38} fill={C.cream}>{l.ch}</text>
              </g>
            );
          })}
          {/* edges */}
          {edge(L(1).x, LY + 36, NODES.n2.x, NODES.n2.y - 36, m1, "0")}
          {edge(L(2).x, LY + 36, NODES.n2.x, NODES.n2.y - 36, m1, "1")}
          {edge(L(3).x, LY + 36, NODES.n4.x, NODES.n4.y - 36, m2, "0")}
          {edge(L(4).x, LY + 36, NODES.n4.x, NODES.n4.y - 36, m2, "1")}
          {edge(NODES.n2.x, NODES.n2.y + 36, NODES.n6.x, NODES.n6.y - 36, m3, "0")}
          {edge(NODES.n4.x, NODES.n4.y + 36, NODES.n6.x, NODES.n6.y - 36, m3, "1")}
          {edge(L(0).x, LY + 36, NODES.root.x, NODES.root.y - 36, m4, "0")}
          {edge(NODES.n6.x, NODES.n6.y + 36, NODES.root.x, NODES.root.y - 36, m4, "1")}
          {node(NODES.n2.x, NODES.n2.y, 2, m1)}
          {node(NODES.n4.x, NODES.n4.y, 4, m2)}
          {node(NODES.n6.x, NODES.n6.y, 6, m3)}
          {node(NODES.root.x, NODES.root.y, 11, m4)}
          {/* codes */}
          {LEAVES.map((l, i) => {
            const p = codeShow(i);
            const w = 150, x = -444 + 24 + i * 176 + 0;
            return (
              <g key={l.ch} opacity={p} transform={`translate(${x + w / 2} ${330 + (1 - p) * 20})`}>
                <rect x={-w / 2} y={-34} width={w} height={64} rx={18} fill="rgba(255,255,255,0.07)" stroke={l.ch === "A" ? AMB : "rgba(255,255,255,0.25)"} strokeWidth={3} />
                <text y={12} textAnchor="middle" fontFamily={Mono} fontWeight={800} fontSize={34} fill={C.cream}>{l.ch}<tspan fill="#8c8793">=</tspan><tspan fill={AMB}>{l.code}</tspan></text>
              </g>
            );
          })}
        </svg>
      </Plane>
    </World>
  );
};

/* ---- 4: 88 -> 23 ---- */
const Bits: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.7);
  const u = 760 / 88;
  const grow1 = io(lt, 0.5, 1.0), grow2 = io(lt, 1.7, 0.8);
  const seg1 = Array.from({ length: 11 }, (_, i) => i);
  const seg2 = [1, 1, 1, 1, 1, 3, 3, 3, 3, 3, 3];
  let acc = 0;
  const n1 = Math.round(88 * grow1), n2 = Math.round(23 * grow2);
  return (
    <World keys={[{ t: 18, x: -70, y: -120, z: 60, ry: 6, rx: 3 }, { t: 22.2, x: 60, y: -80, z: -40, ry: -5, rx: 0 }]}>
      <Floaters chars="0101" seed={5} count={10} color="#f2d79b" />
      <Plane x={0} y={-40} z={(1 - k) * -500} opacity={clamp(k * 2)}>
        <svg width={888} height={640} viewBox="0 0 888 640" style={{ overflow: "visible" }}>
          <text x={0} y={34} fontFamily={Mono} fontWeight={700} fontSize={34} fill="#9d98a4">plain text, 8 bits each</text>
          <g>
            {seg1.map((i) => { const w = 8 * u * clamp(grow1 * 11 - i); return <rect key={i} x={i * 8 * u} y={60} width={Math.max(0, w - 4)} height={110} rx={8} fill="rgba(247,242,228,0.82)" />; })}
          </g>
          <text x={0} y={235} fontFamily={Mono} fontWeight={700} fontSize={36} fill={C.cream}>11 × 8 = <tspan fill={AMB}>{n1} bits</tspan></text>
          <text x={0} y={350} fontFamily={Mono} fontWeight={700} fontSize={34} fill="#9d98a4" opacity={e(lt, 1.5, 0.4)}>with short codes</text>
          <g opacity={e(lt, 1.5, 0.4)}>
            {seg2.map((b, i) => { const x = acc; acc += b; const w = b * u * clamp(grow2 * 11 - i); return <rect key={i} x={x * u} y={376} width={Math.max(0, w - 4)} height={110} rx={8} fill={b === 1 ? AMB : "#fb633e"} />; })}
          </g>
          <text x={0} y={560} fontFamily={Mono} fontWeight={700} fontSize={36} fill={C.cream} opacity={e(lt, 1.7, 0.4)}>5×1 + 6×3 = <tspan fill={AMB}>{n2} bits</tspan></text>
          <text x={888} y={470} textAnchor="end" fontFamily={FONT_SANS} fontWeight={800} fontSize={150} fill={C.cream} letterSpacing={-5} opacity={e(lt, 2.4, 0.5)}>{"23"}</text>
          <text x={888} y={530} textAnchor="end" fontFamily={Mono} fontWeight={700} fontSize={30} fill="#9d98a4" opacity={e(lt, 3.0, 0.5)}>plus the code table</text>
        </svg>
      </Plane>
    </World>
  );
};

/* ---- 5: not everything shrinks ---- */
const Grow: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.7);
  const g = io(lt, 1.0, 0.7);
  const cards = [
    { x: -225, title: "lossless", sub: "PNG · FLAC", note: "rebuilds the original", col: GREEN, at: 1.9 },
    { x: 225, title: "lossy", sub: "MP3", note: "discards detail", col: C.orange, at: 2.4 },
  ];
  return (
    <World keys={[{ t: 22.2, x: 80, y: -130, z: 40, ry: -7, rx: 3 }, { t: 26.4, x: -60, y: -90, z: -50, ry: 4, rx: 0 }]}>
      <Floaters chars="ABC1A1B1C" seed={6} count={10} color="#f2d79b" />
      <Plane x={-190} y={-300} z={(1 - k) * -400} opacity={k}>
        <div style={{ padding: "14px 32px", borderRadius: 22, border: "3px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.06)", fontFamily: Mono, fontWeight: 800, fontSize: 80, color: C.cream, letterSpacing: "0.04em" }}>ABC</div>
      </Plane>
      <Plane x={-190} y={-210} opacity={k}><div style={{ fontFamily: Mono, fontWeight: 700, fontSize: 32, color: "#9d98a4", whiteSpace: "nowrap" }}>3 characters</div></Plane>
      <Plane x={-10} y={-300} opacity={e(lt, 0.8, 0.4)}>
        <svg width={110} height={60} viewBox="0 0 110 60"><path d="M6 30 H92 M70 10 L94 30 L70 50" stroke={AMB} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Plane>
      <Plane x={190} y={-300} opacity={g} scale={0.7 + 0.3 * g}>
        <div style={{ padding: "14px 32px", borderRadius: 22, border: `3px solid ${C.orange}`, background: "rgba(251,99,62,0.10)", fontFamily: Mono, fontWeight: 800, fontSize: 80, color: C.cream, letterSpacing: "0.04em", boxShadow: `0 0 50px ${C.orange}33`, whiteSpace: "nowrap" }}>1A1B1C</div>
      </Plane>
      <Plane x={190} y={-210} opacity={e(lt, 1.3, 0.5)}><div style={{ fontFamily: Mono, fontWeight: 700, fontSize: 32, color: C.orange, whiteSpace: "nowrap" }}>6 characters: bigger</div></Plane>
      {cards.map((c, i) => {
        const p = e(lt, c.at, 0.7);
        return (
          <Plane key={c.title} x={c.x} y={60} z={(1 - p) * -500} rx={(1 - p) * 45} opacity={clamp(p * 2)}>
            <div style={{ width: 420, height: 330, borderRadius: 30, background: "linear-gradient(160deg,#25242c,#15141a)", border: `3px solid ${c.col}`, boxShadow: "0 40px 80px rgba(0,0,0,0.5)", padding: "34px 30px", boxSizing: "border-box" }}>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 62, color: c.col, letterSpacing: "-0.04em" }}>{c.title}</div>
              <div style={{ fontFamily: Mono, fontWeight: 800, fontSize: 48, color: C.cream, marginTop: 14 }}>{c.sub}</div>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 36, color: "#bdb8c4", marginTop: 18, lineHeight: 1.15 }}>{c.note}</div>
            </div>
          </Plane>
        );
      })}
    </World>
  );
};

/* ---- payoff ---- */
const Payoff: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const patt = "WWWBWWWBWWWBWWWBWWWBWWWB";
  const r = mulberry32(77);
  const noise = React.useMemo(() => Array.from({ length: 24 }, () => (r() > 0.5 ? "B" : "W")).join(""), []);
  const sq = io(lt, 1.2, 1.0);
  const shake = lt > 3.6 && lt < 4.8 ? Math.sin(lt * 40) * 8 * clamp(1 - (lt - 3.6) / 1.2) : 0;
  const tryC = io(lt, 3.4, 0.6) * (1 - io(lt, 4.0, 0.6));
  const k = e(lt, 0.1, 0.7);
  return (
    <World keys={[{ t: 26.4, x: -90, y: -120, z: 20, ry: 8, rx: 3 }, { t: 29.4, x: 0, y: -80, z: 40, ry: 0, rx: 0 }, { t: 32.4, x: 80, y: -70, z: 110, ry: -6, rx: -1 }]}>
      <Floaters chars="WB10" seed={7} count={10} color="#f2d79b" />
      <Plane x={0} y={-300} opacity={k} z={(1 - k) * -400}><div style={{ fontFamily: Mono, fontWeight: 700, fontSize: 34, color: AMB, letterSpacing: "0.08em", whiteSpace: "nowrap" }}>PATTERNS</div></Plane>
      <Plane x={0} y={-210} opacity={k}>
        <div style={{ transform: `scaleX(${1 - 0.62 * sq})` }}><Strip pat={patt} cw={30} ch={90} gap={6} /></div>
      </Plane>
      <Plane x={0} y={-110} opacity={e(lt, 2.0, 0.5)}><div style={{ fontFamily: Mono, fontWeight: 800, fontSize: 40, color: GREEN, whiteSpace: "nowrap" }}>smaller</div></Plane>
      <Plane x={0} y={60} opacity={k}><div style={{ fontFamily: Mono, fontWeight: 700, fontSize: 34, color: C.orangeSoft, letterSpacing: "0.08em", whiteSpace: "nowrap" }}>NO PATTERNS</div></Plane>
      <Plane x={shake} y={150} opacity={k}>
        <div style={{ transform: `scaleX(${1 - 0.25 * tryC})` }}><Strip pat={noise} cw={30} ch={90} gap={6} /></div>
      </Plane>
      <Plane x={0} y={250} opacity={e(lt, 4.8, 0.5)} z={(1 - e(lt, 4.8, 0.5)) * -200}><div style={{ fontFamily: Mono, fontWeight: 800, fontSize: 40, color: C.orange, whiteSpace: "nowrap" }}>same size</div></Plane>
      {void t}
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"Smaller file,\nzero information\nlost. *How?*"} at={0} out={2.5} size={84} style={head} accent={AMB} />
    </Scene>
    <Scene a={3} b={7.2}>
      <Kinetic text={"Lossless means\nan *exact copy.*"} at={3.2} out={6.7} size={90} style={head} accent={AMB} />
      <Lossless />
    </Scene>
    <Scene a={7.2} b={12}>
      <Kinetic text={"Trick one:\n*count the repeats.*"} at={7.4} out={11.5} size={90} style={head} accent={AMB} />
      <Rle />
    </Scene>
    <Scene a={12} b={18}>
      <Kinetic text={"Common letters get\n*short codes.*"} at={12.2} out={17.5} size={86} style={head} accent={AMB} />
      <Huff />
    </Scene>
    <Scene a={18} b={22.2}>
      <Kinetic text={"88 bits become\n*23 bits.*"} at={18.2} out={21.7} size={92} style={head} accent={AMB} />
      <Bits />
    </Scene>
    <Scene a={22.2} b={26.4}>
      <Kinetic text={"Not everything\n*shrinks.*"} at={22.4} out={25.9} size={92} style={head} accent={AMB} />
      <Grow />
    </Scene>
    <Scene a={26.4} b={32.4}>
      <Kinetic text={"Find the patterns.\nWrite them *shorter.*"} at={26.6} out={29.9} size={80} style={head} accent={AMB} />
      <Kinetic text={"No patterns,\nno *savings.*"} at={30.1} out={31.9} size={90} style={head} accent={AMB} />
      <Payoff />
    </Scene>
    <Scene a={32.4} b={36} exit={0.01}>
      <EndCard at={32.6} tagline={"Build. Learn. *Innovate.*"} />
    </Scene>
  </VideoFrame>
);
