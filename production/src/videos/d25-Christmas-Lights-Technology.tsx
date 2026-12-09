import React from "react";
import { C, FONT_MONO, FONT_SANS, SCHOOL, SAFE, clamp, easeOutExpo, easeInOutCubic, easeOutBack, smooth, lerp, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, type CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d25-Christmas-Lights-Technology.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const RED = "#ff5d6c", WHITE = "#fff4dc", BLUE = "#6a9bff", GREEN = SCHOOL.programming, GOLD = SCHOOL.professional;
const BC = [RED, WHITE, BLUE];
const BY = -90;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const head: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };
const mono = (size: number, color: string = C.cream, w = 600): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: w, fontSize: size, color, whiteSpace: "nowrap" });
const Shade: React.FC = () => <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 560, background: "linear-gradient(to bottom, rgba(8,12,10,0.82) 0%, rgba(8,12,10,0.45) 65%, transparent 100%)", pointerEvents: "none" }} />;
const cam = (a: number, b: number, dir: 1 | -1 = 1): CamKey[] => [
  { t: a, x: -50 * dir, y: BY, z: 160, ry: 4 * dir, rz: 1.6 * dir },
  { t: (a + b) / 2, x: 0, y: BY, z: 20, ry: 0, rz: 0 },
  { t: b, x: 50 * dir, y: BY, z: -140, ry: -4 * dir, rz: -1.6 * dir },
];
const Tag: React.FC<{ at: number; top?: number; children: React.ReactNode }> = ({ at, top = 1330, children }) => {
  const { lt } = useScene();
  const k = e(lt, at);
  return <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", gap: 14, opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>{children}</div>;
};

/* a single bulb: glass + cap, glows when on (0..1) */
const Bulb: React.FC<{ col: string; on: number; s?: number; dead?: boolean }> = ({ col, on, s = 90, dead }) => (
  <svg width={s} height={s * 1.35} viewBox="0 0 60 81" style={{ overflow: "visible", filter: on > 0.05 ? `drop-shadow(0 0 ${s * 0.45 * on}px ${col})` : undefined }}>
    <rect x={20} y={50} width={20} height={26} rx={4} fill="#4a4a52" /><path d="M20 58H40M20 65H40" stroke="#2a2a30" strokeWidth={2} />
    <path d="M30 4 C 8 4, 6 32, 20 50 H40 C 54 32, 52 4, 30 4 Z" fill={on > 0.05 ? col : "#262a33"} fillOpacity={0.25 + 0.75 * on} stroke={on > 0.05 ? col : "#6c717d"} strokeWidth={2.5} />
    <path d="M24 46 V30 L28 22 L32 30 L36 22 L38 30 V46" stroke={dead ? "#6c717d" : on > 0.05 ? "#fff" : "#6c717d"} strokeWidth={2.2} fill="none" opacity={dead ? 0.6 : 1} />
    {on > 0.3 && <ellipse cx={22} cy={20} rx={4} ry={8} fill="#fff" opacity={0.35 * on} transform="rotate(20 22 20)" />}
  </svg>
);

/* tree with a garland of bulbs */
const TREE_PTS = Array.from({ length: 80 }, (_, i) => {
  const s = i / 79;
  const y = 120 + s * 520;
  const hw = 24 + s * 230;
  return { x: 300 + Math.sin(s * Math.PI * 8.5) * hw * 0.82, y, c: BC[i % 3], set: i % 3 };
});
const Tree: React.FC<{ lit: number; rot?: number; twinkle?: boolean; w?: number }> = ({ lit, rot = 0, twinkle, w = 560 }) => {
  const t = useT();
  const active = Math.floor(rot * 2) % 3;
  return (
    <svg width={w} height={w * 1.35} viewBox="0 0 600 810" style={{ overflow: "visible" }}>
      <polygon points="300,40 150,300 450,300" fill="#17402f" stroke="#2e7a55" strokeWidth={3} />
      <polygon points="300,190 110,470 490,470" fill="#1b4a37" stroke="#2e7a55" strokeWidth={3} />
      <polygon points="300,340 70,660 530,660" fill="#1f5640" stroke="#2e7a55" strokeWidth={3} />
      <rect x={270} y={660} width={60} height={50} fill="#5a3a22" />
      <polygon points="300,10 312,38 342,38 318,56 326,86 300,68 274,86 282,56 258,38 288,38" fill={GOLD} style={{ filter: `drop-shadow(0 0 16px ${GOLD})` }} opacity={clamp(lit * 2)} />
      {TREE_PTS.map((p, i) => {
        const on = smooth(clamp((lit * 82 - i) / 2));
        const sel = rot ? (p.set === active ? 1 : 0.28) : twinkle ? 0.65 + 0.35 * Math.sin(t * 3 + i) : 1;
        const o = on * sel;
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={o > 0.05 ? 20 : 0} fill={p.c} opacity={0.16 * o} />
            <circle cx={p.x} cy={p.y} r={9} fill={o > 0.05 ? p.c : "#2d3a34"} opacity={0.35 + 0.65 * o} stroke={o > 0.5 ? "#fff" : "none"} strokeWidth={1.2} />
          </g>
        );
      })}
      {/* rotating base */}
      <ellipse cx={300} cy={738} rx={250} ry={44} fill="#1d1a16" stroke={GOLD} strokeWidth={3} />
      {rot > 0 && [0, 1, 2].map((i) => {
        const a = rot * 1.6 + (i * 2 * Math.PI) / 3;
        const x = 300 + Math.cos(a) * 190, z = Math.sin(a);
        return <ellipse key={i} cx={x} cy={738 + z * 22} rx={26} ry={10} fill={BC[i]} opacity={0.5 + 0.5 * (z > 0 ? 1 : 0.4)} />;
      })}
    </svg>
  );
};

/* ───── hook ───── */
const Hook: React.FC = () => {
  const t = useT();
  const k = e(t, 0.1, 0.9);
  return (
    <World keys={cam(0, 3, 1)}>
      <Plane x={0} y={20} z={30} opacity={k} scale={0.85 + 0.15 * k} w={560} h={756}>
        <Tree lit={clamp((t - 0.6) / 2.2)} />
      </Plane>
    </World>
  );
};

/* ───── 1882 ───── */
const Eighty: React.FC = () => {
  const { lt } = useScene();
  const count = Math.round(80 * clamp((lt - 0.2) / 0.9));
  return (
    <>
      <World keys={cam(3, 6, -1)}>
        <Plane x={0} y={20} z={30} w={560} h={756}><Tree lit={1} rot={lt + 0.5} /></Plane>
        <Plane x={300} y={-190} z={80} opacity={e(lt, 0.6)} w={200}>
          <div style={{ textAlign: "center", transform: `rotate(6deg)` }}>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 150, color: GOLD, letterSpacing: "-0.05em", lineHeight: 1, textShadow: `0 0 40px ${GOLD}66` }}>{count}</div>
            <div style={mono(34, C.cream, 700)}>bulbs</div>
          </div>
        </Plane>
      </World>
      <Tag at={1.2} top={1310}>
        <Chip text="reported 22 Dec 1882" color={GOLD} size={32} bg="rgba(8,12,10,0.8)" />
      </Tag>
      <Tag at={1.7} top={1385}>
        <Chip text="Edward H. Johnson · Edison associate" color={C.cream} size={28} bg="rgba(8,12,10,0.8)" />
      </Tag>
    </>
  );
};

/* ───── series loop (scenes 2 & 3) ───── */
const LW = 720, LH = 440;
const PER = 2 * (LW + LH) / 1;
const loopPos = (s: number) => {
  // start at left-middle, go up, then clockwise
  let d = ((s % 1) + 1) % 1 * (2 * (LW + LH));
  const seg = [LH / 2, LW, LH, LW, LH / 2];
  const pts: [number, number][] = [[0, LH / 2], [0, 0], [LW, 0], [LW, LH], [0, LH], [0, LH / 2]];
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) { const u = d / seg[i]; return { x: lerp(pts[i][0], pts[i + 1][0], u), y: lerp(pts[i][1], pts[i + 1][1], u) }; }
    d -= seg[i];
  }
  return { x: 0, y: LH / 2 };
};
const BULBS = [{ x: 180, y: 0, c: RED }, { x: 360, y: 0, c: WHITE }, { x: 540, y: 0, c: BLUE }, { x: 540, y: LH, c: RED }, { x: 360, y: LH, c: WHITE }, { x: 180, y: LH, c: BLUE }];
const BREAK = 4; // index of the bulb that fails
const Loop: React.FC<{ a: number }> = ({ a }) => {
  const { lt } = useScene();
  const t = useT();
  const brk = 9.9; // filament snaps
  const broken = t >= brk;
  const dimK = smooth(clamp((t - brk) / 0.25));
  const dots = Array.from({ length: 22 }, (_, i) => i / 22);
  const flow = ((t - a) * 0.22);
  return (
    <svg width={LW + 160} height={LH + 200} viewBox={`-80 -100 ${LW + 160} ${LH + 200}`} style={{ overflow: "visible" }}>
      <path d={`M0 ${LH / 2} V0 H${LW} V${LH} H0 Z`} fill="none" stroke="#c9c5bb" strokeWidth={7} strokeLinejoin="round" opacity={0.85} />
      {/* power source */}
      <g transform={`translate(0 ${LH / 2})`}>
        <rect x={-34} y={-46} width={68} height={92} rx={12} fill="#15171c" stroke={GREEN} strokeWidth={4} />
        <path d="M-16 -14H16M-9 14H9" stroke={GREEN} strokeWidth={6} strokeLinecap="round" />
        <text x={-56} y={4} textAnchor="end" fontFamily={FONT_MONO} fontSize={28} fill={GREEN}>power</text>
      </g>
      {/* gap at the failed bulb */}
      {broken && <rect x={BULBS[BREAK].x - 34} y={BULBS[BREAK].y - 12} width={68} height={24} fill="#0d0c11" />}
      {BULBS.map((b, i) => {
        const k = e(lt, 0.2 + i * 0.12, 0.6);
        const on = (1 - (broken ? dimK : 0)) * k;
        return (
          <g key={i} transform={`translate(${b.x} ${b.y}) scale(${0.6 + 0.4 * k})`} opacity={k}>
            <foreignObject x={-45} y={-60} width={90} height={122} style={{ overflow: "visible" }}>
              <Bulb col={b.c} on={on} s={90} dead={broken && i === BREAK} />
            </foreignObject>
          </g>
        );
      })}
      {/* current */}
      {!broken && lt > 1.2 && dots.map((s, i) => {
        const p = loopPos(s + flow);
        return <circle key={i} cx={p.x} cy={p.y} r={7} fill={GOLD} opacity={0.95} style={{ filter: `drop-shadow(0 0 6px ${GOLD})` }} />;
      })}
      {/* spark & open circuit marker */}
      {broken && t < brk + 0.5 && (
        <g transform={`translate(${BULBS[BREAK].x} ${BULBS[BREAK].y})`}>
          {Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={0} x2={Math.cos(i * 0.785) * 70 * (t - brk + 0.05) * 2.4} y2={Math.sin(i * 0.785) * 70 * (t - brk + 0.05) * 2.4} stroke="#fff4dc" strokeWidth={5} strokeLinecap="round" opacity={1 - (t - brk) / 0.5} />)}
        </g>
      )}
      {broken && t > brk + 0.4 && (
        <g transform={`translate(${BULBS[BREAK].x} ${BULBS[BREAK].y + 130})`} opacity={smooth(clamp((t - brk - 0.4) / 0.4))}>
          <circle r={34} fill="#ff5d6c" /><path d="M-14 -14L14 14M14 -14L-14 14" stroke="#14131a" strokeWidth={8} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
const LoopScene: React.FC<{ a: number; b: number; dir: 1 | -1 }> = ({ a, b, dir }) => (
  <World keys={cam(a, b, dir)}>
    <Plane x={0} y={-20} z={20} w={LW + 160} h={LH + 200}><Loop a={a} /></Plane>
  </World>
);

/* ───── shunt close-up ───── */
const Shunt: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const brk = 1.0;
  const broken = lt >= brk;
  const burn = smooth(clamp((lt - brk - 0.2) / 0.7));
  const sparkP = clamp((lt - brk) / 0.4);
  // current path: in at left post bottom, up through filament (or down through shunt), out right post
  const flow = (lt * 0.7) % 1;
  const dotPos = (s: number, viaShunt: boolean) => {
    // polyline points
    const P = viaShunt ? [[-170, 330], [-120, 330], [-120, 205], [-120, 150], [-95, 150], [95, 150], [120, 150], [120, 205], [120, 330], [170, 330]] : [[-170, 330], [-120, 330], [-120, 205], [-120, 40], [-60, 20], [-30, 60], [0, 20], [30, 60], [60, 20], [120, 40], [120, 205], [120, 330], [170, 330]];
    const segs = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]));
    const total = segs.reduce((x, y) => x + y, 0);
    let d = s * total;
    for (let i = 0; i < segs.length; i++) { if (d <= segs[i]) { const u = d / segs[i]; return { x: lerp(P[i][0], P[i + 1][0], u), y: lerp(P[i][1], P[i + 1][1], u) }; } d -= segs[i]; }
    return { x: 170, y: 330 };
  };
  const ring = [0, 1, 2, 3, 4];
  return (
    <>
      <World keys={cam(12, 15, 1)}>
        <Plane x={0} y={-110} z={30} w={520} h={720}>
          <svg width={520} height={720} viewBox="-260 -120 520 720" style={{ overflow: "visible" }}>
            <path d="M0 -90 C -190 -90, -210 150, -110 260 H110 C 210 150, 190 -90, 0 -90 Z" fill="rgba(255,244,220,0.06)" stroke="#c9c5bb" strokeWidth={5} />
            <rect x={-100} y={260} width={200} height={110} rx={14} fill="#44464e" stroke="#6c717d" strokeWidth={3} />
            <path d="M-100 295H100M-100 330H100" stroke="#2a2b31" strokeWidth={4} />
            {/* posts */}
            <path d="M-120 330 V40 M120 330 V40" stroke="#c9c5bb" strokeWidth={7} strokeLinecap="round" />
            {/* filament */}
            <path d={broken ? "M-120 40 L-60 20 L-30 60 L-14 38" : "M-120 40 L-60 20 L-30 60 L0 20 L30 60 L60 20 L120 40"} fill="none" stroke={broken ? "#7c7f89" : "#fff4dc"} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" style={{ filter: broken ? undefined : `drop-shadow(0 0 14px ${GOLD})` }} />
            {broken && <path d="M14 38 L30 60 L60 20 L120 40" fill="none" stroke="#7c7f89" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />}
            {broken && sparkP < 1 && Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={38} x2={Math.cos(i * 0.785) * 90 * sparkP} y2={38 + Math.sin(i * 0.785) * 90 * sparkP} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={1 - sparkP} />)}
            {/* shunt: coated wire wrapped beneath the filament */}
            <path d="M-120 205 V150 H-95 M95 150 H120 V205" stroke="#c9c5bb" strokeWidth={5} fill="none" />
            <path d="M-95 150 H95" stroke={burn > 0.5 ? GOLD : "#d98b4e"} strokeWidth={9} strokeLinecap="round" style={{ filter: burn > 0.2 ? `drop-shadow(0 0 ${14 * burn}px ${GOLD})` : undefined }} />
            <path d="M-95 150 H95" stroke="#3b2a4f" strokeWidth={13} strokeLinecap="round" strokeDasharray="22 8" opacity={1 - burn} />
            <text x={0} y={118} textAnchor="middle" fontFamily={FONT_MONO} fontSize={28} fill={burn > 0.5 ? GOLD : "#c9c5bb"} fontWeight={700}>{burn > 0.5 ? "coating burned off" : "coated shunt wire"}</text>
            {/* current dots */}
            {lt > 0.2 && Array.from({ length: 9 }, (_, i) => {
              const s = (i / 9 + flow) % 1;
              const p = dotPos(s, broken);
              return <circle key={i} cx={p.x} cy={p.y} r={8} fill={GOLD} style={{ filter: `drop-shadow(0 0 6px ${GOLD})` }} opacity={broken && burn < 0.4 ? 0 : 1} />;
            })}
          </svg>
        </Plane>
        {/* the rest of the string */}
        <Plane x={0} y={320} z={20} opacity={e(lt, 1.6)}>
          <div style={{ display: "flex", gap: 36, alignItems: "flex-end" }}>
            {BC.concat([GREEN, RED]).map((c, i) => <Bulb key={i} col={c} on={i === 2 ? 0.05 : 1} s={74} dead={i === 2} />)}
          </div>
        </Plane>
      </World>
      <Tag at={2.0} top={1390}>
        <Chip text="the rest of the string stays lit" color={GREEN} size={30} bg="rgba(8,12,10,0.8)" />
      </Tag>
      {void t}
    </>
  );
};

/* ───── LED ───── */
const Led: React.FC = () => {
  const { lt } = useScene();
  const T0 = 0.6, GAP = 0.62;
  const cols = [RED, GREEN, BLUE, GOLD];
  const bars = e(lt, 2.7, 0.9);
  return (
    <>
      <World keys={cam(15, 20, -1)}>
        <Plane x={0} y={-160} z={20} w={760} h={340}>
          <svg width={760} height={340} viewBox="-380 -170 760 340" style={{ overflow: "visible" }}>
            <rect x={-360} y={-90} width={360} height={200} rx={20} fill={`${BLUE}22`} stroke={BLUE} strokeWidth={3} />
            <rect x={0} y={-90} width={360} height={200} rx={20} fill={`${C.orange}22`} stroke={C.orange} strokeWidth={3} />
            <text x={-340} y={-100} fontFamily={FONT_MONO} fontWeight={800} fontSize={44} fill={BLUE}>P</text>
            <text x={318} y={-100} fontFamily={FONT_MONO} fontWeight={800} fontSize={44} fill={C.orange}>N</text>
            <line x1={0} y1={-90} x2={0} y2={110} stroke={C.cream} strokeWidth={3} strokeDasharray="8 8" opacity={0.6} />
            {/* idle carriers */}
            {Array.from({ length: 10 }, (_, i) => {
              const r = mulberry32(i + 7);
              const left = i < 5;
              const x = (left ? -1 : 1) * (60 + r() * 260) + Math.sin(lt * 1.5 + i) * 12;
              const y = -50 + r() * 140 + Math.cos(lt * 1.3 + i) * 10;
              return left ? <circle key={i} cx={x} cy={y} r={13} fill="none" stroke={BLUE} strokeWidth={4} opacity={0.65} /> : <circle key={i} cx={x} cy={y} r={11} fill={C.orange} opacity={0.65} />;
            })}
            {/* recombination events */}
            {Array.from({ length: 6 }, (_, k) => {
              const ts = T0 + k * GAP;
              const col = cols[k % 4];
              const approach = clamp((lt - (ts - 0.55)) / 0.55);
              const y = -10 + ((k * 37) % 60);
              const out = clamp((lt - ts) / 1.0);
              return (
                <g key={k}>
                  {approach > 0 && lt < ts && <>
                    <circle cx={lerp(-200, 0, easeInOutCubic(approach)) - 4} cy={y} r={13} fill="none" stroke={BLUE} strokeWidth={4} />
                    <circle cx={lerp(200, 0, easeInOutCubic(approach)) + 4} cy={y} r={11} fill={C.orange} />
                  </>}
                  {lt >= ts && out < 1 && <>
                    <circle cx={0} cy={y} r={20 + out * 50} fill="none" stroke={col} strokeWidth={4} opacity={1 - out} />
                    <circle cx={Math.sin(out * 9 + k) * 14} cy={lerp(y, -250, out * out)} r={11} fill={col} style={{ filter: `drop-shadow(0 0 14px ${col})` }} opacity={1 - Math.max(0, out - 0.7) / 0.3} />
                  </>}
                </g>
              );
            })}
          </svg>
        </Plane>
        <Plane x={-210} y={120} opacity={e(lt, 0.8)} w={300}><div style={{ ...mono(30, C.cream, 600), textAlign: "center", whiteSpace: "normal" }}><span style={{ color: BLUE }}>○ hole</span> meets <span style={{ color: C.orange }}>● electron</span></div></Plane>
        <Plane x={210} y={120} opacity={e(lt, 1.0)} w={300}><div style={{ ...mono(30, C.cream, 600), textAlign: "center", whiteSpace: "normal" }}>→ a <span style={{ color: GOLD }}>photon</span> each time</div></Plane>
        {/* energy bars */}
        <Plane x={0} y={310} z={20} w={820} opacity={bars}>
          <div style={{ width: 820 }}>
            {[{ l: "incandescent", v: 1, c: C.orange }, { l: "LED", v: 0.3, c: GREEN }].map((r, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 18 }}>
                <div style={{ width: 230, ...mono(30, C.cream, 600), textAlign: "right" }}>{r.l}</div>
                <div style={{ flex: 1, height: 44, borderRadius: 22, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}>
                  <div style={{ width: `${r.v * 100 * bars}%`, height: "100%", borderRadius: 22, background: r.c }} />
                </div>
              </div>
            ))}
          </div>
        </Plane>
      </World>
      <Tag at={3.4} top={1405}>
        <Chip text="LED strands: 70% less energy (US DOE)" color={GREEN} size={28} bg="rgba(8,12,10,0.85)" />
      </Tag>
    </>
  );
};

/* ───── payoff ───── */
const Finale: React.FC = () => {
  const { lt } = useScene();
  return (
    <World keys={cam(20, 26, 1)}>
      <Plane x={0} y={20} z={30} w={560} h={756} opacity={e(lt, 0.1)}><Tree lit={1} twinkle w={560} /></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} grid={false}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Shade />
      <Kinetic text={"Who lit the first\n*electric* Christmas tree?"} at={0.15} out={2.6} size={80} style={head} accent={GOLD} />
    </Scene>
    <Scene a={3} b={6}>
      <Eighty />
      <Shade />
      <Kinetic text={"Hand-wired in 1882:\n*80 bulbs.*"} at={3.2} out={5.6} size={86} style={head} accent={GOLD} />
    </Scene>
    <Scene a={6} b={9}>
      <LoopScene a={6} b={9} dir={1} />
      <Shade />
      <Kinetic text={"Old strings:\nbulbs in *series.*"} at={6.2} out={8.6} size={86} style={head} accent={GOLD} />
    </Scene>
    <Scene a={9} b={12}>
      <LoopScene a={9} b={12} dir={-1} />
      <Shade />
      <Kinetic text={"One dead bulb\nbreaks the *loop.*"} at={9.2} out={11.6} size={86} style={head} accent={GOLD} />
      <Tag at={1.4} top={1330}><Chip text="open circuit" color="#ff8a96" size={36} bg="rgba(8,12,10,0.85)" /></Tag>
    </Scene>
    <Scene a={12} b={15}>
      <Shunt />
      <Shade />
      <Kinetic text={"A *shunt* gives current\na detour."} at={12.2} out={14.6} size={80} style={head} accent={GOLD} />
    </Scene>
    <Scene a={15} b={20}>
      <Led />
      <Shade />
      <Kinetic text={"LEDs: electrons\nrelease *photons.*"} at={15.2} out={19.5} size={86} style={head} accent={GOLD} />
    </Scene>
    <Scene a={20} b={26}>
      <Finale />
      <Shade />
      <Kinetic text={"Every light is current\nfinding a *path.*"} at={20.2} out={23.1} size={80} style={head} accent={GOLD} />
      <Kinetic text={"Smarter parts keep\nit *shining.*"} at={23.5} out={25.6} size={86} style={head} accent={GOLD} />
    </Scene>
    <Scene a={26} b={30} exit={0.01}>
      <EndCard at={26.2} tagline={"Merry *Christmas*\nfrom DevFoundy"} />
    </Scene>
  </VideoFrame>
);
