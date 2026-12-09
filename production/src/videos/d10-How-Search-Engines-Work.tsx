import React from "react";
import { C, FONT_MONO, FONT_SANS, SAFE, clamp, easeOutExpo, easeInOutCubic, easeOutBack, smooth, lerp, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip, Panel } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d10-How-Search-Engines-Work.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const LIME = "#c7db7b", BLUE = "#8fb7ef", INK = "#17161b";
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 };
const P3: React.CSSProperties = { transformStyle: "preserve-3d" };
const NW: React.CSSProperties = { whiteSpace: "nowrap" };

const POS: [number, number][] = [[-340, -210], [-130, -250], [110, -210], [320, -250], [-380, -20], [-170, -40], [60, -30], [270, -10], [-330, 190], [-120, 200], [100, 190], [320, 210]];
const EDGES: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 6], [3, 7], [4, 5], [5, 6], [6, 7], [4, 8], [5, 9], [6, 10], [7, 11], [8, 9], [9, 10], [10, 11]];
const PATH = [0, 1, 5, 6, 2, 3, 7, 11, 10, 9, 8, 4];

const PageIcon: React.FC<{ s?: number; lit?: boolean; col?: string }> = ({ s = 1, lit, col = LIME }) => (
  <div style={{ width: 70 * s, height: 86 * s, borderRadius: 10 * s, background: lit ? "#232a1c" : "#1f1e25", border: `${3 * s}px solid ${lit ? col : "#4a4750"}`, boxShadow: lit ? `0 0 ${30 * s}px ${col}66` : "none", position: "relative" }}>
    {[0, 1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", left: 12 * s, top: (18 + i * 14) * s, width: (i === 3 ? 22 : 46) * s, height: 5 * s, borderRadius: 3 * s, background: lit ? col : "#4a4750" }} />)}
  </div>
);

const Graph: React.FC<{ lit: (i: number) => boolean; size?: (i: number) => number; children?: React.ReactNode; edgeOp?: number; edgeCol?: string }> = ({ lit, size = () => 1, children, edgeOp = 0.5, edgeCol = BLUE }) => (
  <div style={{ position: "relative", width: 900, height: 700 }}>
    <svg style={{ position: "absolute", left: 0, top: 0 }} width={900} height={700} viewBox="-450 -350 900 700">
      {EDGES.map(([a, b], i) => <line key={i} x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} stroke={lit(a) && lit(b) ? LIME : edgeCol} strokeWidth={lit(a) && lit(b) ? 5 : 3} opacity={lit(a) && lit(b) ? 0.9 : edgeOp} />)}
    </svg>
    {POS.map(([x, y], i) => (
      <div key={i} style={{ position: "absolute", left: 450 + x, top: 350 + y, transform: "translate(-50%,-50%)" }}><PageIcon s={size(i)} lit={lit(i)} /></div>
    ))}
    {children}
  </div>
);

const Bot: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <div style={{ width: 96 * s, height: 96 * s, borderRadius: 26 * s, background: C.orange, position: "relative", boxShadow: "0 18px 40px rgba(0,0,0,0.5), 0 0 40px #fb633e66" }}>
    <div style={{ position: "absolute", left: 47 * s, top: -22 * s, width: 4 * s, height: 22 * s, background: C.orange }} />
    <div style={{ position: "absolute", left: 38 * s, top: -34 * s, width: 22 * s, height: 22 * s, borderRadius: 22 * s, background: "#ffb482" }} />
    <div style={{ position: "absolute", left: 20 * s, top: 34 * s, width: 20 * s, height: 20 * s, borderRadius: 20 * s, background: INK }} />
    <div style={{ position: "absolute", left: 56 * s, top: 34 * s, width: 20 * s, height: 20 * s, borderRadius: 20 * s, background: INK }} />
    <div style={{ position: "absolute", left: 28 * s, top: 66 * s, width: 40 * s, height: 6 * s, borderRadius: 4 * s, background: INK }} />
  </div>
);

/* HOOK: search box + glowing index lookup */
const Hook: React.FC = () => {
  const t = useT();
  const k = e(t, 0.1, 0.9);
  const typed = "tea".slice(0, Math.floor(clamp((t - 0.6) / 0.9) * 3.99));
  const keys: CamKey[] = [{ t: 0, x: -60, y: -90, z: -300, ry: 10, rx: 22, rz: -2 }, { t: 3, x: 40, y: -110, z: 40, ry: -6, rx: 4, rz: 1 }];
  const rows = [0, 1, 2];
  return (
    <World keys={keys}>
      <Floaters chars="·?" seed={10} count={10} color={LIME} size={120} />
      <Plane x={0} y={-60} z={(1 - k) * -500} opacity={k}>
        <div style={{ width: 780, height: 110, borderRadius: 60, background: "#f4efe2", display: "flex", alignItems: "center", padding: "0 44px", gap: 24, boxShadow: "0 40px 90px rgba(0,0,0,0.55)" }}>
          <svg width="52" height="52" viewBox="0 0 52 52"><circle cx="22" cy="22" r="14" fill="none" stroke={INK} strokeWidth="6" /><path d="M33 33 L47 47" stroke={INK} strokeWidth="7" strokeLinecap="round" /></svg>
          <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 58, color: INK }}>{typed}<span style={{ opacity: Math.sin(t * 12) > 0 ? 1 : 0 }}>|</span></span>
        </div>
      </Plane>
      {rows.map((i) => {
        const kk = e(t, 1.7 + i * 0.25, 0.7);
        return (
          <Plane key={i} x={0} y={110 + i * 120} z={(1 - kk) * -400} opacity={kk}>
            <div style={{ width: 740 - i * 40, height: 92, borderRadius: 18, background: "rgba(255,255,255,0.07)", border: `2px solid ${i === 0 ? LIME : "rgba(255,255,255,0.14)"}`, display: "flex", alignItems: "center", gap: 22, padding: "0 28px" }}>
              <div style={{ width: 52, height: 52, borderRadius: 12, background: i === 0 ? LIME : "#3a383d" }} />
              <div><div style={{ width: 300 - i * 40, height: 14, borderRadius: 7, background: i === 0 ? LIME : "#6b6770" }} /><div style={{ width: 440 - i * 60, height: 10, borderRadius: 5, background: "#4a4750", marginTop: 12 }} /></div>
            </div>
          </Plane>
        );
      })}
    </World>
  );
};

/* S1 crawl */
const Crawl: React.FC = () => {
  const { lt } = useScene();
  const HOP = 0.42, T0 = 0.8;
  const prog = clamp((lt - T0) / HOP, 0, PATH.length - 1 + 0.001) ;
  const idx = Math.min(PATH.length - 2, Math.floor(prog));
  const f = easeInOutCubic(clamp(prog - idx));
  const a = POS[PATH[idx]], b = POS[PATH[idx + 1]];
  const bx = lerp(a[0], b[0], f), by = lerp(a[1], b[1], f), bz = Math.sin(f * Math.PI) * 60;
  const visited = (i: number) => { const p = PATH.indexOf(i); return p >= 0 && lt >= T0 + p * HOP - 0.05; };
  const sitemap = (i: number) => (i === 8 || i === 10 || i === 3) && lt > 3.2;
  const lit = (i: number) => visited(i) || sitemap(i);
  const k = e(lt, 0.1, 0.9);
  const keys: CamKey[] = [
    { t: 3, x: -80, y: -40, z: -240, ry: 8, rx: 30, rz: -2 },
    { t: 6, x: 40, y: -90, z: -20, ry: -4, rx: 24, rz: 1 },
    { t: 9, x: 90, y: -110, z: 120, ry: -9, rx: 18, rz: 2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={11} count={10} color={LIME} size={120} />
      <Plane x={0} y={-30} z={(1 - k) * -500 - 40} rx={34} w={900} h={700} scale={1.15} opacity={k} style={P3}>
        <Graph lit={lit}>
          <div style={{ position: "absolute", left: 450 + bx, top: 350 + by, transform: `translate3d(-50%, -50%, ${bz + 60}px)`, ...P3 }}><Bot /></div>
        </Graph>
      </Plane>
      <Plane x={-250} y={410} z={30} opacity={e(lt, 0.6, 0.7)}><Chip text="Googlebot" color={C.orange} size={34} /></Plane>
      <Plane x={160} y={410} z={30} opacity={e(lt, 2.6, 0.7)}><Chip text="+ sitemap" color={LIME} size={34} /></Plane>
    </World>
  );
};

/* S2 render */
const Render: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.15, 0.9);
  const spin = lt < 3.2 ? lt * 380 : 0;
  const loaded = e(lt, 3.2, 0.7);
  const keys: CamKey[] = [
    { t: 9, x: 90, y: -110, z: -240, ry: -14, rx: 8, rz: 2 },
    { t: 12, x: 0, y: -130, z: 20, ry: 3, rx: 0 },
    { t: 15, x: -80, y: -150, z: 160, ry: 10, rx: -3, rz: -1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="{}<>" seed={12} count={10} color={LIME} size={120} />
      <Plane x={0} y={-40} z={(1 - k) * -500} ry={(1 - k) * -40} opacity={k} style={P3}>
        <Panel w={760} h={760} title="page.html" accent={LIME}>
          <div style={{ position: "absolute", left: 40, top: 36, right: 40, height: 150, borderRadius: 16, background: loaded > 0.5 ? "linear-gradient(135deg, #2a3320, #3b4a2b)" : "rgba(255,255,255,0.06)" }} />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ position: "absolute", left: 40, top: 230 + i * 62, height: 22, borderRadius: 11, width: (i % 2 ? 520 : 640) * (loaded > 0.05 ? 1 : 1) * (loaded > 0.2 ? clamp((lt - 3.3 - i * 0.18) / 0.4) : 1), background: loaded > 0.2 ? LIME : "rgba(255,255,255,0.08)", opacity: loaded > 0.2 ? 0.85 : 1 }} />
          ))}
          {lt < 3.4 && (
            <div style={{ position: "absolute", left: 380 - 70, top: 400 - 70 + 40, width: 140, height: 140, borderRadius: 140, border: `12px solid rgba(255,255,255,0.12)`, borderTopColor: LIME, transform: `rotate(${spin}deg)` }} />
          )}
        </Panel>
      </Plane>
      <Plane x={-250} y={-380} z={60} opacity={e(lt, 0.9, 0.6) * (lt < 3.4 ? 1 : 0.5)}><div style={{ ...NW, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 36, color: "#e8c46a", background: "rgba(13,12,17,0.8)", padding: "8px 20px", borderRadius: 10, border: "2px solid #e8c46a" }}>{"<script>"} running</div></Plane>
      <Plane x={0} y={430} opacity={e(lt, 1.6, 0.7)} z={(1 - e(lt, 1.6, 0.7)) * -200}><Chip text="renders with a recent Chrome" color={LIME} size={34} /></Plane>
    </World>
  );
};

/* S3 index */
const DOCS = [{ n: 1, words: ["I", "drink", "tea"] }, { n: 2, words: ["learn", "to", "code"] }, { n: 3, words: ["tea", "while", "I", "code"] }];
const Index: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.8);
  const tbl = e(lt, 1.0, 0.8);
  const fly = (a: number) => easeInOutCubic(clamp((lt - a) / 0.8));
  const rows = [{ w: "tea", docs: "1, 3", a: 2.0 }, { w: "code", docs: "2, 3", a: 3.4 }];
  const keys: CamKey[] = [
    { t: 15, x: -100, y: -100, z: -260, ry: 12, rx: 10, rz: -2 },
    { t: 19, x: 30, y: -150, z: 20, ry: -4, rx: 2 },
    { t: 23, x: 100, y: -170, z: 180, ry: -10, rx: -3, rz: 1.5 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={13} count={10} color={LIME} size={120} />
      {DOCS.map((d, i) => (
        <Plane key={d.n} x={-300 + i * 300} y={-250} z={(1 - e(lt, 0.2 + i * 0.25, 0.8)) * -500} opacity={e(lt, 0.2 + i * 0.25, 0.8)} rz={(i - 1) * -3}>
          <div style={{ width: 270, height: 200, borderRadius: 14, background: "#f4efe2", boxShadow: "0 30px 60px rgba(0,0,0,0.5)", padding: "18px 20px", ...NW }}>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 28, color: "#8c8793", marginBottom: 14 }}>DOC {d.n}</div>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 36, color: INK, lineHeight: 1.25, whiteSpace: "normal" }}>
              {d.words.map((w, j) => {
                const hit = (w === "tea" && lt > 1.8) || (w === "code" && lt > 3.2);
                return <span key={j} style={{ background: hit ? LIME : "transparent", borderRadius: 6, padding: "0 6px", marginRight: 4 }}>{w}</span>;
              })}
            </div>
          </div>
        </Plane>
      ))}
      <Plane x={0} y={110} z={(1 - tbl) * -400} rx={(1 - tbl) * 30} opacity={tbl} style={P3}>
        <div style={{ width: 740, background: "#1b1a21", border: "2px solid rgba(255,255,255,0.14)", borderRadius: 20, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.55)" }}>
          <div style={{ display: "flex", background: LIME, color: INK, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 36, padding: "16px 30px", letterSpacing: "0.12em" }}><span style={{ width: 330 }}>WORD</span><span>PAGES</span></div>
          {rows.map((r, i) => {
            const on = e(lt, r.a + 0.5, 0.6);
            return (
              <div key={i} style={{ display: "flex", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 64, color: C.cream, padding: "26px 30px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                <span style={{ width: 330, color: LIME }}>{r.w}</span><span style={{ opacity: on }}>→ {r.docs}</span>
              </div>
            );
          })}
        </div>
      </Plane>
      {/* travelling words */}
      {rows.map((r, i) => {
        const f = fly(r.a);
        if (f <= 0 || f >= 1) return null;
        const x0 = i === 0 ? -300 : 0, y0 = -230;
        return <Plane key={i} x={lerp(x0, -250, f)} y={lerp(y0, 170 + i * 105, f)} z={Math.sin(f * Math.PI) * 120 + 40}><div style={{ ...NW, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 48, background: LIME, color: INK, padding: "4px 18px", borderRadius: 10 }}>{r.w}</div></Plane>;
      })}
      <Plane x={0} y={425} opacity={e(lt, 5.0, 0.6)}><Chip text="like a book's index" color={LIME} size={34} /></Plane>
    </World>
  );
};

/* S4 lookup vs scan */
const Lookup: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.8);
  const scanN = Math.floor(clamp((lt - 1.0) / 4.4) * 24);
  const look = e(lt, 1.0, 0.35);
  const keys: CamKey[] = [
    { t: 23, x: 100, y: -100, z: -240, ry: -12, rx: 10, rz: 2 },
    { t: 26, x: 0, y: -140, z: 20, ry: 3, rx: 1 },
    { t: 29, x: -100, y: -150, z: 160, ry: 10, rx: -3, rz: -1.5 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={14} count={10} color={LIME} size={120} />
      <Plane x={0} y={-190} z={(1 - k) * -400} opacity={k}>
        <div style={{ width: 800 }}>
          <div style={{ ...NW, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: C.orange, marginBottom: 18 }}>scan every document</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 10 }}>
            {Array.from({ length: 24 }, (_, i) => <div key={i} style={{ height: 70, borderRadius: 10, background: i < scanN ? "#4a3a30" : "rgba(255,255,255,0.07)", border: `2px solid ${i === scanN ? C.orange : i < scanN ? C.orange + "66" : "rgba(255,255,255,0.12)"}`, boxShadow: i === scanN ? `0 0 28px ${C.orange}` : undefined }} />)}
          </div>
        </div>
      </Plane>
      <Plane x={0} y={210} z={(1 - k) * -400} opacity={k}>
        <div style={{ width: 800 }}>
          <div style={{ ...NW, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: LIME, marginBottom: 18 }}>look up in the index</div>
          <div style={{ height: 78, borderRadius: 16, background: "rgba(255,255,255,0.07)", border: "2px solid rgba(255,255,255,0.14)", overflow: "hidden", position: "relative" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${look * 100}%`, background: LIME }} />
            {look >= 1 && <div style={{ position: "absolute", right: 24, top: 6, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 52, color: INK }}>✓ found</div>}
          </div>
        </div>
      </Plane>
      <Plane x={0} y={420} opacity={e(lt, 1.2, 0.6)}><div style={{ ...NW, fontFamily: FONT_MONO, fontSize: 30, color: "#8c8793" }}>illustration, not real timings</div></Plane>
    </World>
  );
};

/* S5 rank */
const VOTES: [number, number][] = [[5, 6], [7, 6], [2, 6], [10, 6], [1, 5], [4, 5], [9, 5], [3, 2], [0, 1], [11, 10], [8, 9]];
const SIZES = [0.75, 0.9, 1.1, 0.75, 0.8, 1.3, 1.9, 0.8, 0.7, 0.9, 1.0, 0.7];
const Rank: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.8);
  const grow = e(lt, 1.2, 1.3);
  const factors = e(lt, 3.4, 0.7);
  const keys: CamKey[] = [
    { t: 29, x: -100, y: -80, z: -240, ry: 10, rx: 28, rz: -2 },
    { t: 31.5, x: 30, y: -110, z: 0, ry: -3, rx: 20, rz: 1 },
    { t: 34, x: 90, y: -130, z: 140, ry: -9, rx: 14, rz: 2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={15} count={10} color={LIME} size={120} />
      <Plane x={0} y={-30} z={(1 - k) * -500 - 40} rx={32} w={900} h={700} scale={1.15} opacity={k * (1 - factors)} style={P3}>
        <Graph lit={(i) => SIZES[i] > 1.2} size={(i) => lerp(0.75, SIZES[i], grow)} edgeOp={0.18}>
          {VOTES.map(([a, b], i) => {
            const f = ((lt * 0.9 + i * 0.37) % 1);
            const x = lerp(POS[a][0], POS[b][0], f), y = lerp(POS[a][1], POS[b][1], f);
            return lt > 0.9 ? <div key={i} style={{ position: "absolute", left: 450 + x, top: 350 + y, width: 22, height: 22, marginLeft: -11, marginTop: -11, borderRadius: 22, background: C.orange, boxShadow: `0 0 18px ${C.orange}`, opacity: Math.sin(f * Math.PI) }} /> : null;
          })}
        </Graph>
      </Plane>
      <Plane x={0} y={400} opacity={e(lt, 1.8, 0.7)} z={(1 - e(lt, 1.8, 0.7)) * -200}><Chip text="PageRank, 1998" color={LIME} size={38} /></Plane>
      <Plane x={0} y={-30} opacity={factors} z={(1 - factors) * -300}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 100px)", gap: 14 }}>
            {Array.from({ length: 24 }, (_, i) => <div key={i} style={{ height: 70, borderRadius: 14, background: `rgba(199,219,125,${0.12 + (i % 5) * 0.07})`, border: `2px solid ${LIME}66`, transform: `translateY(${Math.sin(lt * 3 + i) * 5}px)` }} />)}
          </div>
          <div style={{ ...NW, fontFamily: FONT_MONO, fontWeight: 800, fontSize: 42, color: C.cream, marginTop: 14 }}>hundreds of other factors</div>
        </div>
      </Plane>
    </World>
  );
};

/* S6 payoff: ahead of time vs when you search */
const Payoff: React.FC = () => {
  const { lt } = useScene();
  const k1 = e(lt, 0.2, 0.7), k2 = e(lt, 1.0, 0.7), k3 = e(lt, 1.8, 0.7);
  const keys: CamKey[] = [
    { t: 34, x: 80, y: -100, z: -200, ry: -10, rx: 10, rz: 2 },
    { t: 36, x: 0, y: -130, z: 20, ry: 2, rx: 0 },
    { t: 38, x: -60, y: -140, z: 120, ry: 8, rx: -2, rz: -1 },
  ];
  const rows = [0, 1, 2];
  return (
    <World keys={keys}>
      <Floaters chars="·" seed={16} count={10} color={LIME} size={120} />
      <Plane x={-195} y={-120} z={(1 - k1) * -400} opacity={k1}><div style={{ textAlign: "center", ...NW }}><div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 36, color: "#9d98a4" }}>AHEAD OF TIME</div><div style={{ marginTop: 14 }}><Chip text="crawl → index" color={LIME} size={40} /></div></div></Plane>
      <Plane x={215} y={-120} z={(1 - k2) * -400} opacity={k2}><div style={{ textAlign: "center", ...NW }}><div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 36, color: "#9d98a4" }}>WHEN YOU SEARCH</div><div style={{ marginTop: 14 }}><Chip text="look up → rank" color={C.orange} size={40} /></div></div></Plane>
      <Plane x={0} y={30} z={(1 - k3) * -300} opacity={k3}>
        <div style={{ width: 760, height: 100, borderRadius: 60, background: "#f4efe2", display: "flex", alignItems: "center", padding: "0 40px", gap: 22 }}>
          <svg width="46" height="46" viewBox="0 0 52 52"><circle cx="22" cy="22" r="14" fill="none" stroke={INK} strokeWidth="6" /><path d="M33 33 L47 47" stroke={INK} strokeWidth="7" strokeLinecap="round" /></svg>
          <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 52, color: INK }}>tea</span>
        </div>
      </Plane>
      {rows.map((i) => {
        const kk = e(lt, 2.3 + i * 0.2, 0.6);
        return <Plane key={i} x={0} y={190 + i * 105} z={(1 - kk) * -300} opacity={kk}><div style={{ width: 700 - i * 40, height: 80, borderRadius: 16, background: "rgba(255,255,255,0.07)", border: `2px solid ${i === 0 ? LIME : "rgba(255,255,255,0.14)"}`, display: "flex", alignItems: "center", gap: 20, padding: "0 24px" }}><div style={{ width: 44, height: 44, borderRadius: 10, background: i === 0 ? LIME : "#3a383d" }} /><div style={{ width: 300 - i * 50, height: 14, borderRadius: 7, background: i === 0 ? LIME : "#6b6770" }} /></div></Plane>;
      })}
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} brandUntil={0}>
    <Scene a={0} b={3} enter={0}>
      <Kinetic text={"How does search find\none page so *fast?*"} at={0.1} out={2.6} size={82} style={head} accent={LIME} />
      <Hook />
    </Scene>
    <Scene a={3} b={9}>
      <Kinetic text={"1. *Crawl:*\nfollow the links"} at={3.15} out={8.5} size={90} style={head} accent={LIME} />
      <Crawl />
    </Scene>
    <Scene a={9} b={15}>
      <Kinetic text={"Pages are\n*rendered* too"} at={9.15} out={14.5} size={90} style={head} accent={LIME} />
      <Render />
    </Scene>
    <Scene a={15} b={23}>
      <Kinetic text={"2. *Index:*\nword → pages"} at={15.15} out={22.5} size={90} style={head} accent={LIME} />
      <Index />
    </Scene>
    <Scene a={23} b={29}>
      <Kinetic text={"Lookup beats\n*scanning*"} at={23.15} out={28.5} size={90} style={head} accent={LIME} />
      <Lookup />
    </Scene>
    <Scene a={29} b={34}>
      <Kinetic text={"3. *Rank:*\nlinks as votes"} at={29.15} out={33.5} size={90} style={head} accent={LIME} />
      <Rank />
    </Scene>
    <Scene a={34} b={38}>
      <Kinetic text={"Built *ahead of time.*\nSearch just looks up."} at={34.15} out={37.6} size={72} style={head} accent={LIME} />
      <Payoff />
    </Scene>
    <Scene a={38} b={42} exit={0.01}>
      <EndCard at={38.2} tagline={"More at *DevFoundy Academy.*"} url />
    </Scene>
  </VideoFrame>
);
