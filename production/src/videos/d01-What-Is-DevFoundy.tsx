import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, W, H, clamp, lerp, easeOutExpo, easeInOutCubic, smooth, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, sampleCam, BASE_Y, type CamKey } from "../kit/Camera";
import { Kinetic, Fade, Label } from "../kit/Text";
import { Panel, Chip, useCount, useTyped, bobY } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import { Slab, Ring, Beam3D, pointsOnSphere } from "./d01-What-Is-DevFoundy.parts";
import meta from "./d01-What-Is-DevFoundy.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const SC = [SCHOOL.ai, SCHOOL.programming, SCHOOL.cs, SCHOOL.creative, SCHOOL.professional, SCHOOL.education];
const SCHOOL_NAMES = ["AI", "Programming", "CS & Engineering", "Creative Tech", "Professional", "Education"];
const head = (top = SAFE.top - 20): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top });
const PRESERVE: React.CSSProperties = { transformStyle: "preserve-3d" };

/* ---------- scene 1+2: the mark ---------- */
const MarkStage: React.FC = () => {
  const t = useT();
  // assembly 0..1.6 s, then a slow turntable; faces front again for the iris split at 7.4
  const bars = [0, 1, 2, 3].map((i) => e(t, 0.3 + i * 0.22, 0.9));
  const tile = e(t, 0, 0.9);
  const turn = t < 3 ? 22 * Math.sin(t * 1.2) : 360 * easeInOutCubic(clamp((t - 3) / 4.4)) + 22 * Math.sin(3.6) * (1 - easeInOutCubic(clamp((t - 3) / 1)));
  const split = easeInOutCubic(clamp((t - 7.3) / 0.7));
  const keys: CamKey[] = [
    { t: 0, x: -40, y: BASE_Y + 60, z: 260, ry: 6, rx: 3 },
    { t: 3, x: 20, y: BASE_Y + 30, z: 80, ry: -3, rx: 0 },
    { t: 5.5, x: -30, y: BASE_Y - 10, z: -120, ry: 5, rx: -2 },
    { t: 8, x: 0, y: BASE_Y, z: -380, ry: 0, rx: 0 },
  ];
  const my = t < 3 ? 120 : lerp(120, -20, easeInOutCubic(clamp((t - 3) / 1.2)));
  return (
    <World keys={keys}>
      <Floaters chars="{}<>/=;()*" seed={11} count={16} color="#c0bbff" />
      {[0, 1, 2].map((i) => (
        <Plane key={i} x={0} y={my} z={-30} style={PRESERVE} opacity={smooth(clamp((t - 1.2 - i * 0.2) / 0.8)) * (1 - split)}>
          <Ring r={330 + i * 120} rx={72 - i * 28} ry={i * 40 - 20} spin={t * (28 - i * 9) * (i % 2 ? -1 : 1) + i * 90} color={i === 1 ? C.orangeSoft : "#c0bbff"} o={0.4 - i * 0.08} bead={20 - i * 3} />
        </Plane>
      ))}
      <Plane x={0} y={my} z={0} w={420} h={420} style={PRESERVE} opacity={1 - split}>
        <div style={{ transform: `translateX(${-split * 160}px)`, ...PRESERVE }}>
          <Slab size={420} tile={tile} bars={bars} ry={turn} rx={t < 3 ? -4 : 0} />
        </div>
      </Plane>
    </World>
  );
};

/* ---------- scene 3: panels ---------- */
const CodeBlock: React.FC = () => {
  const t = useT();
  const src = "function build(idea) {\n  learn(idea);\n  return innovate(idea);\n}";
  const s = useTyped(src, 9.0, 13.0);
  const colour = (l: string) => {
    const kw = /^(\s*)(function|return)(.*)$/.exec(l);
    if (kw) return <><span>{kw[1]}</span><span style={{ color: C.orangeSoft }}>{kw[2]}</span><span style={{ color: C.cream }}>{kw[3]}</span></>;
    return <span style={{ color: C.cream }}>{l}</span>;
  };
  const caret = Math.floor(t * 2) % 2 === 0;
  return (
    <div style={{ padding: "22px 28px", fontFamily: FONT_MONO, fontSize: 30, lineHeight: 1.5, whiteSpace: "pre" }}>
      {s.split("\n").map((l, i, a) => <div key={i}>{colour(l)}{i === a.length - 1 && caret ? <span style={{ color: C.orange }}>|</span> : null}</div>)}
    </div>
  );
};
const TermBlock: React.FC = () => {
  const l1 = useTyped("$ npm run build", 9.5, 11.0);
  const t = useT();
  return (
    <div style={{ padding: "22px 28px", fontFamily: FONT_MONO, fontSize: 30, lineHeight: 1.6, color: C.cream, whiteSpace: "pre" }}>
      <div>{l1}</div>
      {t > 11.2 && <div style={{ color: SCHOOL.programming }}>{"✓ compiled"}</div>}
      {t > 11.9 && <div style={{ color: "#9d98a4" }}>{"$ git push"}</div>}
    </div>
  );
};
const UiBlock: React.FC = () => {
  const t = useT();
  return (
    <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", gap: 14 }}>{SC.slice(0, 4).map((c) => <div key={c} style={{ width: 62, height: 26, borderRadius: 13, background: c }} />)}</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, height: 190 }}>
        {[0.45, 0.7, 0.55, 0.9, 0.65].map((v, i) => <div key={i} style={{ flex: 1, height: `${v * 100 * (0.75 + 0.25 * Math.sin(t * 2 + i))}%`, background: i === 3 ? C.orange : "rgba(192,187,255,0.5)", borderRadius: 10 }} />)}
      </div>
    </div>
  );
};
const MiniCard: React.FC<{ i: number }> = ({ i }) => (
  <div style={{ width: 300, height: 190, borderRadius: 24, background: "#1d1c23", border: `1.5px solid ${SC[i]}77`, boxShadow: "0 30px 70px rgba(0,0,0,0.5)", padding: 24, boxSizing: "border-box" }}>
    <div style={{ width: 56, height: 14, borderRadius: 7, background: SC[i], marginBottom: 20 }} />
    <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 36, color: C.cream, letterSpacing: "-0.03em" }}>{SCHOOL_NAMES[i]}</div>
    <div style={{ marginTop: 18, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.12)", width: "80%" }} />
    <div style={{ marginTop: 10, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.08)", width: "55%" }} />
  </div>
);

const Panels: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const items: { x: number; y: number; z: number; ry: number; rx: number; at: number; node: React.ReactNode }[] = [
    { x: -110, y: 40, z: -20, ry: 14, rx: 0, at: 0.0, node: <Panel w={600} h={330} title="build.js"><CodeBlock /></Panel> },
    { x: 270, y: 250, z: -160, ry: -18, rx: 3, at: 0.4, node: <Panel w={520} h={300} title="terminal" accent="#8e92ff"><TermBlock /></Panel> },
    { x: -80, y: 420, z: 140, ry: 10, rx: -4, at: 0.8, node: <Panel w={500} h={320} title="app" accent={SCHOOL.cs}><UiBlock /></Panel> },
    { x: 330, y: -150, z: -420, ry: -24, rx: 0, at: 1.5, node: <MiniCard i={0} /> },
    { x: -330, y: 620, z: -260, ry: 20, rx: 0, at: 1.9, node: <MiniCard i={3} /> },
    { x: 60, y: -230, z: -650, ry: 8, rx: 4, at: 2.2, node: <MiniCard i={5} /> },
  ];
  const keys: CamKey[] = [
    { t: 8, x: -120, y: BASE_Y + 20, z: 40, ry: -7, rx: 2 },
    { t: 11.5, x: 20, y: BASE_Y - 10, z: -140, ry: 2, rx: -1 },
    { t: 15, x: 110, y: BASE_Y - 30, z: -320, ry: 8, rx: -3 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="{}</>=;()" seed={12} count={14} color="#c0bbff" />
      {items.map((it, i) => {
        const k = e(lt, it.at, 1.0);
        return (
          <Plane key={i} x={it.x + (1 - k) * (it.x > 0 ? 500 : -500)} y={it.y + bobY(t, i, 14)} z={it.z + (1 - k) * -900} ry={it.ry + (1 - k) * 50} rx={it.rx} scale={i < 3 ? 1.12 : 1.05} opacity={smooth(clamp(k * 2))}>
            {it.node}
          </Plane>
        );
      })}
    </World>
  );
};

const Scene3: React.FC = () => (
  <>
    <Panels />
    {[["Build.", 8.5], ["Learn.", 10], ["*Innovate.*", 11.5]].map(([w, at], i) => (
      <Kinetic key={i} text={w as string} at={at as number} out={14.6} size={104} accent={C.orangeSoft} style={{ ...head(SAFE.top - 30 + i * 112), }} />
    ))}
  </>
);

/* ---------- scene 4: Academy window -> catalogue ---------- */
const Academy: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const keys: CamKey[] = [
    { t: 15, x: 40, y: BASE_Y + 10, z: 420, ry: -6, rx: 2 },
    { t: 18.6, x: 0, y: BASE_Y, z: 120, ry: 2, rx: 0 },
    { t: 21, x: 0, y: BASE_Y - 20, z: -1280, ry: 0, rx: 0 },
    { t: 23, x: 30, y: BASE_Y - 30, z: -1420, ry: 4, rx: -1 },
  ];
  const camZ = sampleCam(keys, t, "z");
  const k = e(lt, 0.1, 1.0);
  const winO = (1 - smooth(clamp((camZ + 150) / -500))) * smooth(clamp(k * 2));
  const rand = mulberry32(21);
  const cards = Array.from({ length: 12 }, (_, i) => ({ c: i % 3, r: Math.floor(i / 3), col: SC[i % 6], name: SCHOOL_NAMES[i % 6], j: rand() }));
  const nav = ["Courses", "Pathways", "Labs", "About"];
  return (
    <World keys={keys} perspective={1500}>
      <Floaters chars="0123456789<>/" seed={14} count={12} color="#c0bbff" />
      {cards.map((c, i) => {
        const a = e(lt, 1.8 + i * 0.1, 0.9);
        return (
          <Plane key={i} x={(c.c - 1) * 315} y={-430 + c.r * 255 + bobY(t, i, 8)} z={-1500 + (1 - a) * -300} opacity={smooth(clamp(a * 2)) * 0.95} rz={(1 - a) * (c.j - 0.5) * 20}>
            <div style={{ width: 300, height: 200, borderRadius: 24, background: C.surface, border: `2px solid ${c.col}`, boxShadow: "0 30px 70px rgba(0,0,0,0.5)", padding: 24, boxSizing: "border-box" }}>
              <div style={{ width: 60, height: 14, borderRadius: 7, background: c.col, marginBottom: 20 }} />
              <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 34, color: C.ink, letterSpacing: "-0.03em" }}>{c.name}</div>
              <div style={{ marginTop: 18, height: 10, borderRadius: 5, background: "#d9d5ca", width: "80%" }} />
              <div style={{ marginTop: 10, height: 10, borderRadius: 5, background: "#e6e2d7", width: "50%" }} />
            </div>
          </Plane>
        );
      })}
      <Plane x={0} y={40} z={0} scale={1.12} ry={(1 - k) * 40} rx={(1 - k) * -10} opacity={winO} w={900} h={900}>
        <div style={{ width: 900, height: 900, borderRadius: 36, background: C.paper, overflow: "hidden", boxShadow: "0 60px 140px rgba(0,0,0,0.6)", border: "2px solid rgba(255,255,255,0.25)" }}>
          <div style={{ height: 78, background: C.panel, display: "flex", alignItems: "center", gap: 12, padding: "0 28px", borderBottom: `1.5px solid ${C.line}` }}>
            <span style={{ width: 14, height: 14, borderRadius: 14, background: C.orange }} />
            <span style={{ width: 14, height: 14, borderRadius: 14, background: "#cbc7bc" }} />
            <span style={{ width: 14, height: 14, borderRadius: 14, background: "#cbc7bc" }} />
            <div style={{ marginLeft: 24, flex: 1, height: 40, borderRadius: 20, background: C.paper, fontFamily: FONT_MONO, fontSize: 24, color: C.muted, display: "flex", alignItems: "center", padding: "0 20px" }}>devfoundyacadamy.is-cool.dev</div>
          </div>
          <div style={{ display: "flex", gap: 30, padding: "30px 44px", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 32, color: C.inkSoft }}>
            {nav.map((n, i) => <span key={n} style={{ color: i === 0 ? C.orange : C.inkSoft }}>{n}</span>)}
          </div>
          <div style={{ padding: "50px 52px 0" }}>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 86, lineHeight: 1.02, letterSpacing: "-0.05em", color: C.ink }}>
              Learn the technology.<br />
              <span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 500, color: C.blue }}>Build the future.</span>
            </div>
            <div style={{ marginTop: 36, fontFamily: FONT_SANS, fontSize: 38, lineHeight: 1.35, color: C.muted, width: 720 }}>Free, practical technology education from DevFoundy.</div>
            <div style={{ marginTop: 40, display: "flex", gap: 14 }}>{SC.map((c) => <div key={c} style={{ width: 92, height: 20, borderRadius: 10, background: c }} />)}</div>
          </div>
        </div>
      </Plane>
    </World>
  );
};

const Scene4: React.FC = () => {
  const t = useT();
  return (
    <>
      <Academy />
      <Kinetic text={"DevFoundy\n*Academy*"} at={15.2} out={19.4} size={100} accent={C.orangeSoft} style={head(SAFE.top - 30)} />
      <Fade at={20.3} out={22.6} style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 20, display: "flex", justifyContent: "center" }}><Label text="Course catalogue" at={20.3} size={34} /></Fade>
      {t < 0 && null}
    </>
  );
};

/* ---------- scene 5: 54 cards -> sphere ---------- */
const Sphere: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const pts = React.useMemo(() => pointsOnSphere(54, 350), []);
  const spin = lt * 24 + 40;
  const keys: CamKey[] = [
    { t: 23, x: 0, y: BASE_Y - 10, z: 120, ry: 0, rx: 4 },
    { t: 30, x: 0, y: BASE_Y - 10, z: -60, ry: 0, rx: -2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="0123456789" seed={15} count={10} color="#c0bbff" />
      <Plane x={0} y={110} z={0} style={PRESERVE}>
        <div style={{ ...PRESERVE, transform: `rotateX(-14deg) rotateY(${spin}deg)` }}>
          {pts.map((p, i) => {
            const k = e(lt, 0.2 + i * 0.022, 1.0);
            const R = 350 * k + (1 - k) * 40;
            const col = SC[i % 6];
            return (
              <div key={i} style={{ position: "absolute", left: -62, top: -44, width: 124, height: 88, borderRadius: 14, background: "#1d1c23", border: `2px solid ${col}`, opacity: smooth(clamp(k * 2)) * 0.95, boxSizing: "border-box", padding: 12, transform: `rotateY(${(p.az * 180) / Math.PI}deg) rotateX(${(p.el * 180) / Math.PI}deg) translateZ(${R}px) scale(${0.4 + 0.6 * k})`, boxShadow: `0 0 26px ${col}33` }}>
                <div style={{ width: 34, height: 8, borderRadius: 4, background: col, marginBottom: 12 }} />
                <div style={{ height: 7, borderRadius: 4, background: "rgba(255,255,255,0.18)", width: "88%" }} />
                <div style={{ height: 7, borderRadius: 4, background: "rgba(255,255,255,0.1)", width: "55%", marginTop: 8 }} />
              </div>
            );
          })}
        </div>
      </Plane>
      {t < 0 && null}
    </World>
  );
};

const Scene5: React.FC = () => {
  const { lt } = useScene();
  const n = useCount(0, 54, 23.4, 25.5);
  const chip = (at: number) => ({ opacity: e(lt, at - 23 + 23 - 23, 0.6) });
  return (
    <>
      <Sphere />
      <div style={{ ...head(SAFE.top - 40), display: "flex", justifyContent: "center", alignItems: "baseline", gap: 26, opacity: e(lt, 0.2, 0.6) }}>
        <span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 250, lineHeight: 0.95, color: C.orangeSoft, minWidth: 330, textAlign: "right" }}>{n}</span>
        <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 70, lineHeight: 1.04, letterSpacing: "-0.04em", color: C.cream }}>published<br />courses</span>
      </div>
      <Fade at={26.9} out={29.8} style={{ position: "absolute", left: 0, right: 0, top: 575, display: "flex", justifyContent: "center" }}>
        <Chip text="19 in development" color={C.orangeSoft} size={36} />
      </Fade>
      <Fade at={28.0} out={29.9} style={{ position: "absolute", left: 0, right: 0, top: 665, display: "flex", justifyContent: "center", gap: 20 }}>
        <Chip text="Free" color={SCHOOL.programming} size={36} />
        <Chip text="In your browser" color={SCHOOL.cs} size={36} />
      </Fade>
      {chip(0) && null}
    </>
  );
};

/* ---------- scene 6: tunnel + network converging on the mark ---------- */
const NODE_COUNT = 24;
const Tunnel: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const MARK_Z = -2500;
  const keys: CamKey[] = [
    { t: 30, x: 0, y: BASE_Y, z: 200, ry: 0, rx: 0, rz: 4 },
    { t: 33.5, x: 40, y: BASE_Y - 10, z: -1000, ry: 3, rx: 0, rz: -2 },
    { t: 37, x: 0, y: BASE_Y, z: -1900, ry: 0, rx: 0, rz: 0 },
  ];
  const camZ = sampleCam(keys, t, "z");
  const nodes = React.useMemo(() => {
    const r = mulberry32(91);
    return Array.from({ length: NODE_COUNT }, (_, i) => {
      const ang = r() * 6.283, rad = 280 + r() * 380;
      return { x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * 0.85 - 250, z: -300 - r() * 2100, col: SC[i % 6] };
    });
  }, []);
  const gates = Array.from({ length: 9 }, (_, i) => -i * 330);
  const lit = (i: number) => t > 34.3 + i * 0.1;
  return (
    <World keys={keys}>
      {gates.map((gz, i) => {
        const rel = gz - camZ;
        const o = smooth(clamp((rel + 2400) / 700)) * (1 - smooth(clamp((rel - 700) / 500))) * e(lt, i * 0.07, 0.6);
        return (
          <Plane key={i} x={0} y={-250} z={gz} opacity={o * 0.9}>
            <div style={{ width: 820, height: 1000, border: `3px solid ${i % 2 ? C.orangeSoft : "#c0bbff"}`, borderRadius: 40, boxShadow: `0 0 50px ${i % 2 ? "rgba(251,99,62,0.25)" : "rgba(192,187,255,0.2)"}, inset 0 0 40px rgba(192,187,255,0.08)` }} />
          </Plane>
        );
      })}
      {nodes.map((nd, i) => {
        const p = easeInOutCubic(clamp((t - 30.6 - i * 0.07) / 1.3));
        const on = lit(i);
        return (
          <React.Fragment key={i}>
            <Beam3D a={[nd.x, nd.y, nd.z]} b={[0, -250, MARK_Z]} p={p} color={on ? nd.col : "#8e92ff"} width={on ? 4 : 2} o={on ? 0.8 : 0.4} />
            <Plane x={nd.x} y={nd.y} z={nd.z} opacity={smooth(clamp((t - 30.4 - i * 0.05) / 0.5))} scale={on ? 1.25 : 1}>
              <div style={{ width: 30, height: 30, borderRadius: 30, background: on ? nd.col : "#8e92ff", boxShadow: `0 0 ${on ? 40 : 16}px ${on ? nd.col : "#8e92ff"}` }} />
            </Plane>
          </React.Fragment>
        );
      })}
      <Plane x={0} y={-250} z={MARK_Z} w={400} h={400} style={PRESERVE} opacity={smooth(clamp((t - 30.5) / 0.8))}>
        <Slab size={400} bars={[1, 1, 1, 1]} ry={-20 + 20 * easeInOutCubic(clamp((t - 30.5) / 6))} />
      </Plane>
    </World>
  );
};

const Scene6: React.FC = () => (
  <>
    <Tunnel />
    <Kinetic text={"Technology\nwith *purpose.*"} at={30.2} out={33.7} size={96} accent={C.orangeSoft} style={head(SAFE.top - 30)} />
    <Fade at={32.0} out={33.8} style={{ position: "absolute", left: 0, right: 0, top: 1290, display: "flex", justifyContent: "center", textShadow: "0 2px 18px #0d0c11, 0 0 30px #0d0c11" }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 40, color: "#e8e3ea", textAlign: "center", lineHeight: 1.3 }}>An independent technology<br />and education initiative</div>
    </Fade>
    <Kinetic text={"Education\nwithout *barriers.*"} at={34.1} out={36.8} size={96} accent={C.orangeSoft} style={head(SAFE.top - 30)} />
    <Fade at={35.0} out={36.8} style={{ position: "absolute", left: 0, right: 0, top: 1290, display: "flex", justifyContent: "center", textShadow: "0 2px 18px #0d0c11, 0 0 30px #0d0c11" }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 40, color: "#e8e3ea", textAlign: "center" }}>Building software. Free learning.</div>
    </Fade>
  </>
);

export const Video: React.FC = () => (
  <VideoFrame meta={M} brandUntil={0.1}>
    <Scene a={0} b={8} enter={0}>
      <MarkStage />
      <Kinetic text={"What is\n*DevFoundy?*"} at={0.15} out={2.9} size={112} style={head(SAFE.top - 30)} accent={C.orangeSoft} />
      <Kinetic text={"Ideas deserve to\nbecome *reality.*"} at={6.2} out={7.7} size={92} accent={C.orangeSoft} style={head(SAFE.top - 30)} />
    </Scene>
    <Scene a={8} b={15}><Scene3 /></Scene>
    <Scene a={15} b={23}><Scene4 /></Scene>
    <Scene a={23} b={30}><Scene5 /></Scene>
    <Scene a={30} b={37}><Scene6 /></Scene>
    <Scene a={37} b={40} exit={0.01}>
      <EndCard at={37.1} tagline={"Building ideas.\nCreating opportunities."} url />
    </Scene>
  </VideoFrame>
);
