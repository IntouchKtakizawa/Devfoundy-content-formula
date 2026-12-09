import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, smooth, easeInOutCubic } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, BASE_Y, type CamKey } from "../kit/Camera";
import { Kinetic, Fade } from "../kit/Text";
import { Panel, useTyped } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import { Tag, ez } from "./d27-How-Cloud-Computing-Works.parts";
import meta from "./d29-Why-Learn-To-Code.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const MINT = SCHOOL.education;
const GREEN = SCHOOL.programming;
const RED = "#ff5d6c";
const HEAD = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;
const mono = (size: number, color: string, extra?: React.CSSProperties): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: 600, fontSize: size, color, whiteSpace: "pre", ...extra });

/* ---------- hook ---------- */
const TILES = [SCHOOL.ai, SCHOOL.programming, SCHOOL.cs, SCHOOL.creative, SCHOOL.professional, MINT];
const Hook: React.FC = () => {
  const t = useT();
  const typed = useTyped("build(idea)", 0.4, 1.9);
  const keys: CamKey[] = [{ t: 0, x: 0, y: BASE_Y, z: 260, rz: 2, ry: 8 }, { t: 3, x: 0, y: BASE_Y - 10, z: -80, rz: -2, ry: -8 }];
  return (
    <World keys={keys}>
      {TILES.map((c, i) => {
        const a = t * 0.7 + (i / TILES.length) * Math.PI * 2;
        const k = ez(t, 0.2 + i * 0.12, 0.9);
        return (
          <Plane key={i} x={Math.cos(a) * 380} y={110 + Math.sin(a * 2) * 40} z={Math.sin(a) * 320 - 160 - (1 - k) * 600} rz={Math.sin(a) * 14} opacity={k}>
            <div style={{ width: 200, height: 200, borderRadius: 46, background: c, boxShadow: `0 30px 70px ${c}55` }} />
          </Plane>
        );
      })}
      <Plane x={0} y={110} z={120} opacity={ez(t, 0.1, 0.6)} ry={Math.sin(t * 0.9) * 6}>
        <Panel w={800} h={260} title="idea.py" accent={MINT}>
          <div style={{ position: "absolute", left: 40, top: 70, ...mono(64, C.cream, { fontWeight: 700 }) }}>{typed}<span style={{ color: MINT, opacity: Math.sin(t * 9) > 0 ? 1 : 0 }}>▌</span></div>
        </Panel>
      </Plane>
    </World>
  );
};

/* ---------- 1: daily life ---------- */
const Icon: React.FC<{ kind: number; c: string }> = ({ kind, c }) => {
  const p = { fill: "none", stroke: c, strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={74} height={74} viewBox="0 0 80 80">
      {kind === 0 && <><circle cx="40" cy="44" r="25" {...p} /><path d="M40 30 V44 L50 50 M16 18 L26 10 M64 18 L54 10" {...p} /></>}
      {kind === 1 && <><path d="M40 72 C20 48 16 40 16 30 a24 24 0 0 1 48 0 C64 40 60 48 40 72Z" {...p} /><circle cx="40" cy="30" r="8" {...p} /></>}
      {kind === 2 && <><path d="M10 14 H70 V54 H36 L20 68 V54 H10Z" {...p} /></>}
      {kind === 3 && <><path d="M14 20 l6 6 l10 -12 M14 44 l6 6 l10 -12 M44 22 H68 M44 46 H68 M14 68 H68" {...p} /></>}
      {kind === 4 && <><path d="M16 56 A30 30 0 1 1 64 56" {...p} /><path d="M40 44 L52 26" {...p} /><circle cx="40" cy="46" r="4" fill={c} /></>}
    </svg>
  );
};
const LIFE = [
  { n: "alarm", code: "alarm.ring()", c: SCHOOL.professional },
  { n: "maps", code: "route = find(a, b)", c: SCHOOL.cs },
  { n: "messages", code: "send(message)", c: SCHOOL.creative },
  { n: "list", code: 'list.add("milk")', c: GREEN },
  { n: "thermostat", code: "heat.set(21)", c: SCHOOL.ai },
];
const Life: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 3, x: 60, y: BASE_Y + 20, z: 160, ry: -6, rx: 3 },
    { t: 5.5, x: 0, y: BASE_Y, z: -20, ry: 0, rx: 0 },
    { t: 8, x: -60, y: BASE_Y - 20, z: 120, ry: 6, rx: -3 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="{}()" seed={29} count={8} color={MINT} zMax={-500} />
      {LIFE.map((it, i) => {
        const a = 0.5 + i * 0.7;
        const k = ez(lt, a, 0.8);
        const pulse = Math.max(0, 1 - Math.abs(lt - a - 0.3) * 2.5);
        const side = i % 2 === 0 ? -1 : 1;
        return (
          <Plane key={i} x={side * (1 - k) * -500} y={-270 + i * 130} z={(1 - k) * -300 + pulse * 40} ry={(1 - k) * side * -50} opacity={k} scale={1 + pulse * 0.04}>
            <div style={{ width: 900, height: 112, borderRadius: 28, background: "linear-gradient(160deg,#242330,#16151c)", border: `2px solid ${it.c}`, display: "flex", alignItems: "center", padding: "0 20px", gap: 26, boxSizing: "border-box", boxShadow: `0 20px 50px rgba(0,0,0,0.45), 0 0 ${pulse * 50}px ${it.c}66` }}>
              <div style={{ width: 82, height: 82, borderRadius: 22, background: `${it.c}2a`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 + pulse * 0.18})` }}><Icon kind={i} c={it.c} /></div>
              <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 44, color: C.cream, letterSpacing: "-0.03em", width: 250 }}>{it.n}</span>
              <span style={mono(34, it.c, { opacity: ez(lt, a + 0.35, 0.5), transform: `translateX(${(1 - ez(lt, a + 0.35, 0.5)) * 30}px)` })}>{it.code}</span>
            </div>
          </Plane>
        );
      })}
    </World>
  );
};

/* ---------- 2: recipe -> loop ---------- */
const Loop: React.FC = () => {
  const { lt } = useScene();
  const flip = easeInOutCubic(clamp((lt - 1.5) / 1.0));
  const keys: CamKey[] = [
    { t: 8, x: -40, y: BASE_Y, z: 100, ry: 5, rz: 1 },
    { t: 10.5, x: 20, y: BASE_Y - 10, z: -40, ry: 0, rz: 0 },
    { t: 13, x: 50, y: BASE_Y, z: 100, ry: -5, rz: -1 },
  ];
  const outs = ["0", "1", "2"];
  return (
    <World keys={keys}>
      <Floaters chars="012" seed={9} count={9} color={MINT} zMax={-500} />
      <Plane x={0} y={-130} z={(1 - ez(lt, 0.1, 0.9)) * -500} ry={flip * 180} opacity={ez(lt, 0.1, 0.5)} style={{ transformStyle: "preserve-3d" }}>
        <div style={{ position: "absolute", width: 0, height: 0, transformStyle: "preserve-3d" }}>
          <div style={{ position: "absolute", left: -400, top: -190, width: 800, height: 380, borderRadius: 26, background: C.surface, backfaceVisibility: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.5)", padding: "34px 44px", boxSizing: "border-box" }}>
            <div style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 54, color: "#b4631f" }}>Recipe: tea</div>
            {["1. Boil the water", "2. Add the tea", "3. Wait three minutes"].map((l, i) => <div key={i} style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 44, color: C.ink, marginTop: 20, opacity: ez(lt, 0.5 + i * 0.35, 0.5) }}>{l}</div>)}
          </div>
          <div style={{ position: "absolute", left: -400, top: -190, width: 800, height: 380, transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}>
            <Panel w={800} h={380} title="loop.py" accent={MINT}>
              <div style={{ position: "absolute", left: 44, top: 36, lineHeight: "84px" }}>
                <div style={mono(58, C.cream, { fontWeight: 700 })}><span style={{ color: MINT }}>for</span> i <span style={{ color: MINT }}>in</span> range(3):</div>
                <div style={mono(58, C.cream, { fontWeight: 700 })}>{"    "}print(i)</div>
              </div>
            </Panel>
          </div>
        </div>
      </Plane>
      <Plane x={0} y={225} z={(1 - ez(lt, 2.6, 0.8)) * -300} opacity={ez(lt, 2.6, 0.5)}>
        <div style={{ width: 560, borderRadius: 24, background: "#0f0e14", border: `2px solid ${MINT}77`, padding: "22px 36px 26px", boxSizing: "border-box" }}>
          <div style={mono(28, "#9d98a4")}>OUTPUT</div>
          {outs.map((o, i) => <div key={i} style={mono(56, MINT, { fontWeight: 800, opacity: ez(lt, 3.0 + i * 0.5, 0.35), transform: `translateX(${(1 - ez(lt, 3.0 + i * 0.5, 0.35)) * 40}px)`, height: 66 })}>{o}</div>)}
        </div>
      </Plane>
    </World>
  );
};

/* ---------- 3: break it down ---------- */
const Box: React.FC<{ text: string; c: string; w: number; size?: number }> = ({ text, c, w, size = 38 }) => (
  <div style={{ width: w, height: 84, borderRadius: 22, background: c, color: "#16151a", fontFamily: FONT_SANS, fontWeight: 800, fontSize: size, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: "-0.02em", boxShadow: "0 18px 40px rgba(0,0,0,0.45)" }}>{text}</div>
);
const KIDS = [
  { t: "Book travel", c: SCHOOL.cs, items: ["flights", "hotel"] },
  { t: "Pack", c: SCHOOL.creative, items: ["clothes", "charger"] },
  { t: "Plan days", c: SCHOOL.professional, items: ["map", "tickets"] },
];
const Split: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 13, x: 0, y: BASE_Y - 160, z: -300, ry: 0, rx: 6 },
    { t: 15.5, x: 0, y: BASE_Y - 40, z: 40, ry: 3, rx: 2 },
    { t: 18, x: 0, y: BASE_Y, z: 140, ry: -3, rx: 0 },
  ];
  const rootK = ez(lt, 0.2, 0.8);
  const sp = ez(lt, 1.3, 0.8);
  const lf = ez(lt, 2.4, 0.8);
  return (
    <World keys={keys}>
      <Floaters chars="✓" seed={10} count={8} color={MINT} zMax={-500} />
      {[0, 1, 2].map((i) => {
        const x = (i - 1) * 310;
        return (
          <svg key={i} style={{ position: "absolute", left: 540, top: 960, overflow: "visible" }} width={1} height={1}>
            <line x1={0} y1={-260 + 42} x2={x * sp} y2={(-260 + 42) + (-90 + 0 + 0 + 260 - 42 - 42) * sp} stroke={`${MINT}99`} strokeWidth={4} strokeDasharray="2 12" strokeLinecap="round" />
            {[0, 1].map((j) => <line key={j} x1={x} y1={-90 + 42} x2={x + (j ? 70 : -70) * lf} y2={-90 + 42 + (80 + j * 0) * lf} stroke={`${MINT}66`} strokeWidth={3} strokeDasharray="2 12" strokeLinecap="round" />)}
          </svg>
        );
      })}
      <Plane x={0} y={-260} z={(1 - rootK) * -400} opacity={rootK} scale={0.7 + 0.3 * rootK}><Box text="Plan a trip" c={MINT} w={420} size={46} /></Plane>
      {KIDS.map((k, i) => (
        <React.Fragment key={i}>
          <Plane x={(i - 1) * 310 * sp} y={-90 + (1 - sp) * -170} z={(1 - sp) * -200} opacity={sp}><Box text={k.t} c={k.c} w={290} size={34} /></Plane>
          {k.items.map((it, j) => {
            const done = lt > 3.2 + i * 0.25 + j * 0.15;
            return (
              <Plane key={j} x={(i - 1) * 310 + (j ? 70 : -70)} y={90 + j * 0 + (1 - lf) * -120} z={(1 - lf) * -200} opacity={lf}>
                <div style={{ width: 168, padding: "12px 12px", borderRadius: 16, border: `2px solid ${done ? GREEN : k.c}`, background: done ? "rgba(199,219,123,0.14)" : "rgba(255,255,255,0.05)", color: C.cream, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 30, display: "flex", alignItems: "center", gap: 10, boxSizing: "border-box" }}>
                  <span style={{ width: 32, height: 32, borderRadius: 8, background: done ? GREEN : "transparent", border: `2px solid ${done ? GREEN : "#8c8793"}`, color: "#16151a", fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{done ? "✓" : ""}</span>
                  {it}
                </div>
              </Plane>
            );
          })}
        </React.Fragment>
      ))}
    </World>
  );
};

/* ---------- 4: mistakes ---------- */
const Oops: React.FC = () => {
  const { lt } = useScene();
  const fixed = lt > 2.2;
  const run = lt > 2.9;
  const shake = lt > 0.7 && lt < 1.2 ? Math.sin(lt * 70) * 8 * (1.2 - lt) : 0;
  const keys: CamKey[] = [
    { t: 18, x: 60, y: BASE_Y, z: 120, ry: -5, rx: 2 },
    { t: 20, x: 0, y: BASE_Y - 10, z: -30, ry: 0, rx: 0 },
    { t: 22, x: -50, y: BASE_Y, z: 100, ry: 5, rx: -2 },
  ];
  const err = ez(lt, 0.7, 0.3);
  return (
    <World keys={keys}>
      <Floaters chars="!?" seed={11} count={8} color={RED} zMax={-500} />
      <Plane x={shake} y={-120} z={(1 - ez(lt, 0.1, 0.8)) * -500} opacity={ez(lt, 0.1, 0.5)} ry={-4}>
        <Panel w={900} h={470} title="terminal" accent={run ? GREEN : RED}>
          <div style={{ position: "absolute", left: 40, top: 36, ...mono(62, C.cream, { fontWeight: 700 }) }}>
            <span style={{ color: fixed ? GREEN : RED, textDecoration: fixed ? "none" : "underline wavy" }}>{fixed ? "print" : "pritn"}</span>(i)
          </div>
          {!fixed && <div style={{ position: "absolute", left: 40, right: 30, top: 150, padding: "16px 22px", borderRadius: 16, background: "rgba(255,93,108,0.14)", border: `2px solid ${RED}`, opacity: err, ...mono(32, RED) }}>NameError: name &#39;pritn&#39; is not defined</div>}
          {fixed && <div style={{ position: "absolute", left: 40, top: 150, ...mono(34, "#9d98a4") }}>fixed one character</div>}
          <div style={{ position: "absolute", left: 40, bottom: 40, display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ padding: "10px 28px", borderRadius: 999, background: run ? GREEN : "rgba(255,255,255,0.1)", color: run ? "#16151a" : C.cream, ...mono(34, run ? "#16151a" : C.cream, { fontWeight: 800 }) }}>▶ run</div>
            {run && <span style={mono(44, GREEN, { fontWeight: 800 })}>✓ it works</span>}
          </div>
        </Panel>
      </Plane>
    </World>
  );
};

/* ---------- 5: start small ---------- */
const Grow: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 22, x: -120, y: BASE_Y, z: 100, ry: 8, rz: 0.8 },
    { t: 24, x: 0, y: BASE_Y - 10, z: -30, ry: 0, rz: 0 },
    { t: 26, x: 100, y: BASE_Y, z: 90, ry: -7, rz: -0.8 },
  ];
  const steps = [
    { n: "script", w: 270, h: 210, at: 0.3 },
    { n: "page", w: 270, h: 340, at: 1.2 },
    { n: "app", w: 270, h: 470, at: 2.1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="+" seed={12} count={8} color={MINT} zMax={-500} />
      {steps.map((s, i) => {
        const k = ez(lt, s.at, 0.8);
        const x = (i - 1) * 310;
        return (
          <React.Fragment key={i}>
            <Plane x={x} y={250 - s.h / 2 - 20} z={(1 - k) * -500} ry={(1 - k) * 40 + (i - 1) * -6} opacity={k}>
              <div style={{ width: s.w, height: s.h, borderRadius: i === 2 ? 40 : 22, background: i === 0 ? "#17161b" : i === 1 ? C.surface : "linear-gradient(170deg,#2b2a36,#16151c)", border: `3px solid ${[MINT, SCHOOL.cs, SCHOOL.creative][i]}`, boxShadow: "0 30px 70px rgba(0,0,0,0.5)", padding: 22, boxSizing: "border-box", overflow: "hidden" }}>
                {i === 0 && <div style={mono(30, MINT, { lineHeight: "44px" })}>{"print(\n  \"hi\")"}</div>}
                {i === 1 && <><div style={{ height: 34, borderRadius: 8, background: SCHOOL.cs, width: "70%" }} /><div style={{ height: 14, borderRadius: 7, background: C.line, marginTop: 24 }} /><div style={{ height: 14, borderRadius: 7, background: C.line, marginTop: 14, width: "80%" }} /><div style={{ height: 120, borderRadius: 12, background: `${SCHOOL.cs}55`, marginTop: 26 }} /><div style={{ height: 14, borderRadius: 7, background: C.line, marginTop: 20, width: "60%" }} /></>}
                {i === 2 && <>{[0, 1, 2].map((r) => <div key={r} style={{ height: 66, borderRadius: 16, background: "rgba(255,255,255,0.08)", marginTop: r ? 16 : 14, display: "flex", alignItems: "center", padding: "0 14px", gap: 12 }}><span style={{ width: 30, height: 30, borderRadius: 30, background: [SCHOOL.creative, GREEN, SCHOOL.professional][r] }} /><span style={{ flex: 1, height: 12, borderRadius: 6, background: "#4b4954" }} /></div>)}<div style={{ height: 70, borderRadius: 20, background: SCHOOL.creative, marginTop: 22, color: "#16151a", ...mono(34, "#16151a", { display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }) }}>+ add</div></>}
              </div>
            </Plane>
            <Plane x={x} y={285} opacity={ez(lt, s.at + 0.3, 0.5)}><span style={mono(36, [MINT, SCHOOL.cs, SCHOOL.creative][i], { fontWeight: 700 })}>{s.n}</span></Plane>
            {i < 2 && <Plane x={x + 155} y={140} opacity={ez(lt, s.at + 0.9, 0.5)}><div style={{ textAlign: "center", ...mono(26, "#c2bdc4") }}>next step{"\n"}<span style={{ fontSize: 44, color: MINT }}>→</span></div></Plane>}
          </React.Fragment>
        );
      })}
    </World>
  );
};

/* ---------- payoff ---------- */
const Assemble: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const keys: CamKey[] = [
    { t: 26, x: 0, y: BASE_Y - 20, z: 260, rx: -4, ry: 12 },
    { t: 29, x: 0, y: BASE_Y, z: -20, rx: 0, ry: -4 },
    { t: 32, x: 0, y: BASE_Y, z: 120, rx: -2, ry: -10 },
  ];
  const cols = [SCHOOL.cs, SCHOOL.creative, SCHOOL.professional, GREEN, MINT, SCHOOL.ai, SCHOOL.cs, SCHOOL.creative, SCHOOL.professional];
  const order = [0, 1, 2, 5, 4, 3, 6, 7, 8];
  return (
    <World keys={keys}>
      <Floaters chars="✓" seed={13} count={9} color={MINT} zMax={-500} />
      {cols.map((c, i) => {
        const r = Math.floor(i / 3), cc = i % 3;
        const rank = order.indexOf(i);
        const k = ez(lt, 0.5 + rank * 0.17, 0.8);
        const ok = lt > 2.3 + rank * 0.2;
        const fx = (cc - 1) * 225;
        const fy = 160 + (r - 1) * 225;
        const ang = (i * 1.7) % 6.28;
        return (
          <Plane key={i} x={fx + Math.cos(ang) * (1 - k) * 600} y={fy + Math.sin(ang) * (1 - k) * 500} z={(1 - k) * -600} rz={(1 - k) * 60} opacity={k}>
            <div style={{ width: 205, height: 205, borderRadius: 34, background: c, boxShadow: `0 26px 60px ${c}44`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 90, color: "#16151a" }}>{ok ? "✓" : ""}</div>
          </Plane>
        );
      })}
      <Plane y={-9999} opacity={0}><div>{t}</div></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} grid={false}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"What could you\nbuild with *code?*"} at={0.15} out={2.6} size={92} style={HEAD} accent={MINT} />
    </Scene>
    <Scene a={3} b={8}>
      <Life />
      <Kinetic text={"Software shapes\n*daily life.*"} at={3.2} out={7.5} size={90} style={{ ...HEAD, top: 215 }} accent={MINT} />
    </Scene>
    <Scene a={8} b={13}>
      <Loop />
      <Kinetic text={"Code is clear,\n*step-by-step* instructions."} at={8.2} out={12.5} size={64} style={HEAD} accent={MINT} />
      <Tag text="range(3) gives 0, 1, 2" at={11.6} out={12.8} color={MINT} top={1410} />
    </Scene>
    <Scene a={13} b={18}>
      <Split />
      <Kinetic text={"Big problems become\n*small steps.*"} at={13.2} out={17.5} size={78} style={HEAD} accent={MINT} />
    </Scene>
    <Scene a={18} b={22}>
      <Oops />
      <Kinetic text={"Mistakes are part\nof *building.*"} at={18.2} out={21.5} size={82} style={HEAD} accent={MINT} />
      <Tag text="read, fix, run again" at={19.0} out={21.6} color={MINT} top={1410} />
    </Scene>
    <Scene a={22} b={26}>
      <Grow />
      <Kinetic text={"Start small.\nBuild something *real.*"} at={22.2} out={25.5} size={78} style={HEAD} accent={MINT} />
      <Tag text="your first project" at={23.0} out={25.6} color={MINT} top={1410} />
    </Scene>
    <Scene a={26} b={32}>
      <Assemble />
      <Kinetic text={"Break problems into\n*small steps.* Test.\nThen *build.*"} at={26.2} out={31.5} size={70} style={HEAD} accent={MINT} />
    </Scene>
    <Scene a={32} b={36} exit={0.01}>
      <EndCard at={32.2} tagline={"Free, practical\n*technology education*"} url />
      <Fade at={34.0} style={{ position: "absolute", left: 0, right: 0, top: 1215, textAlign: "center", ...mono(30, "#c2bdc4", { letterSpacing: "0.12em" }) }}>DEVFOUNDY ACADEMY</Fade>
    </Scene>
  </VideoFrame>
);
