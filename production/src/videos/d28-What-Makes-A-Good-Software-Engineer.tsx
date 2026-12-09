import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, smooth, mulberry32 } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, BASE_Y, type CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Panel, bobY } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import { Tag, ez } from "./d27-How-Cloud-Computing-Works.parts";
import meta from "./d28-What-Makes-A-Good-Software-Engineer.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const GOLD = SCHOOL.professional;
const GREEN = SCHOOL.programming;
const RED = "#ff5d6c";
const HEAD = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;
const mono = (size: number, color: string, extra?: React.CSSProperties): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: 600, fontSize: size, color, whiteSpace: "pre", ...extra });

/* ---------- hook: frantic typing ---------- */
const TOK = ["def", "for", "if", "return", "x", "=", "(i)", "data", "self.", "else:", "[0]", "+=", "len(", "None", "try:"];
const Hook: React.FC = () => {
  const t = useT();
  const lines = React.useMemo(() => {
    const r = mulberry32(2828);
    return Array.from({ length: 40 }, () => ({ ind: Math.floor(r() * 3) * 2, toks: Array.from({ length: 2 + Math.floor(r() * 3) }, () => TOK[Math.floor(r() * TOK.length)]) }));
  }, []);
  const n = Math.floor(t * 22);
  const q = ez(t, 1.0, 1.0);
  const keys: CamKey[] = [
    { t: 0, x: -50, y: BASE_Y, z: 150, ry: 6, rz: 1 },
    { t: 3, x: 60, y: BASE_Y - 10, z: -40, ry: -5, rz: -1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="?{}" seed={28} count={10} color={GOLD} zMax={-400} />
      <Plane x={0} y={-30} z={-30} ry={-10} rx={4} opacity={ez(t, 0.05, 0.5)}>
        <Panel w={900} h={560} title="typing_contest.py" accent={GOLD}>
          <div style={{ position: "absolute", left: 40, top: 28 }}>
            {Array.from({ length: Math.min(10, n) }, (_, i) => lines[(n - Math.min(10, n) + i) % 40]).map((l, i, arr) => (
              <div key={n - arr.length + i} style={mono(32, i === arr.length - 1 ? C.cream : "#8c8793", { height: 46 })}>{" ".repeat(l.ind) + l.toks.join(" ")}{i === arr.length - 1 && <span style={{ color: GOLD }}>▌</span>}</div>
            ))}
          </div>
        </Panel>
      </Plane>
      <Plane x={250} y={-320} z={200} rz={10} opacity={q} scale={0.4 + 0.6 * q}>
        <div style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 380, color: GOLD, lineHeight: 1, textShadow: "0 30px 80px rgba(242,195,107,0.35)" }}>?</div>
      </Plane>
    </World>
  );
};

/* ---------- 1: clear beats clever ---------- */
const Compare: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 3, x: -60, y: BASE_Y, z: 60, ry: 5 },
    { t: 5.4, x: 0, y: BASE_Y - 10, z: -40, ry: 0 },
    { t: 7.8, x: 60, y: BASE_Y, z: 60, ry: -5 },
  ];
  const clever = "a=[u for u in U if u[2]>17 and u[3]]";
  const read = ["for user in users:", "    if user.age >= 18 and user.is_active:", "        adults.append(user)"];
  const tA = clamp((lt - 1.4) / 2.6); // clever timer
  const tB = clamp((lt - 1.4) / 0.9);
  const tm = (v: number, max: number) => (Math.min(v, 1) * max).toFixed(1) + "s";
  const Bar: React.FC<{ v: number; color: string }> = ({ v, color }) => (
    <div style={{ height: 12, borderRadius: 6, background: "rgba(255,255,255,0.1)", overflow: "hidden", flex: 1 }}><div style={{ width: `${v * 100}%`, height: "100%", background: color }} /></div>
  );
  return (
    <World keys={keys}>
      <Floaters chars="<>=" seed={3} count={8} color={GOLD} zMax={-500} />
      <Plane x={0} y={-270} z={(1 - ez(lt, 0.2, 0.9)) * -500} ry={-6} opacity={ez(lt, 0.2, 0.5)}>
        <Panel w={900} h={290} title="clever.py" accent={RED}>
          <div style={{ position: "absolute", left: 34, top: 36, ...mono(32, C.cream) }}>{clever}</div>
          <div style={{ position: "absolute", left: 34, right: 34, bottom: 28, display: "flex", alignItems: "center", gap: 18 }}>
            <span style={mono(30, "#c2bdc4")}>teammate reads</span>
            <Bar v={tA} color={RED} />
            <span style={mono(30, RED, { minWidth: 96, textAlign: "right" })}>{tm(tA, 8.4)}</span>
          </div>
        </Panel>
      </Plane>
      <Plane x={0} y={85} z={(1 - ez(lt, 0.5, 0.9)) * -500} ry={-6} opacity={ez(lt, 0.5, 0.5)}>
        <Panel w={900} h={360} title="clear.py" accent={GREEN}>
          <div style={{ position: "absolute", left: 34, top: 30, lineHeight: "50px" }}>
            {read.map((l, i) => <div key={i} style={mono(30, i === 1 ? C.cream : "#d8d3de")}>{l}</div>)}
          </div>
          <div style={{ position: "absolute", left: 34, right: 34, bottom: 28, display: "flex", alignItems: "center", gap: 18 }}>
            <span style={mono(30, "#c2bdc4")}>teammate reads</span>
            <Bar v={tB} color={GREEN} />
            <span style={mono(30, GREEN, { minWidth: 96, textAlign: "right" })}>{tm(tB, 2.1)}</span>
          </div>
        </Panel>
      </Plane>
    </World>
  );
};

/* ---------- 2: understand the problem ---------- */
const Board: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 7.8, x: 70, y: BASE_Y, z: 40, ry: -5, rz: 0.5 },
    { t: 10.2, x: 0, y: BASE_Y - 10, z: -60, ry: 0, rz: 0 },
    { t: 12.6, x: -70, y: BASE_Y, z: 40, ry: 5, rz: -0.5 },
  ];
  const items = [
    { h: "User need", s: "who is it for?", c: GOLD, at: 0.7 },
    { h: "Questions", s: "what could go wrong?", c: C.blueLight, at: 1.5 },
    { h: "Plan", s: "small steps", c: SCHOOL.education, at: 2.3 },
  ];
  const win = ez(lt, 3.6, 0.7);
  return (
    <World keys={keys}>
      <Floaters chars="?" seed={4} count={8} color={GOLD} zMax={-500} />
      <Plane x={0} y={-130} z={(1 - ez(lt, 0.1, 0.9)) * -500} opacity={ez(lt, 0.1, 0.5)} ry={4}>
        <Panel w={920} h={600} light title="WHITEBOARD" accent={GOLD}>
          {items.map((it, i) => {
            const k = ez(lt, it.at, 0.7);
            return (
              <React.Fragment key={i}>
                <div style={{ position: "absolute", left: 38 + i * 290, top: 50, width: 250, height: 190, borderRadius: 14, background: it.c, transform: `translateY(${(1 - k) * 40}px) rotate(${(i - 1) * 2 * k}deg) scale(${0.7 + 0.3 * k})`, opacity: k, padding: 20, boxSizing: "border-box", boxShadow: "0 14px 30px rgba(0,0,0,0.18)" }}>
                  <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 40, color: C.ink, letterSpacing: "-0.03em" }}>{it.h}</div>
                  <div style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 32, color: C.inkSoft, marginTop: 12 }}>{it.s}</div>
                </div>
                {i < 2 && <div style={{ position: "absolute", left: 38 + i * 290 + 250, top: 135, width: 40, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 42, color: C.ink, opacity: ez(lt, it.at + 0.5, 0.5) }}>→</div>}
              </React.Fragment>
            );
          })}
          <div style={{ position: "absolute", left: 38, top: 290, right: 38, height: 4, background: C.line, opacity: ez(lt, 2.8, 0.5) }} />
          <div style={{ position: "absolute", left: 38, top: 320, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 32, color: C.muted, opacity: ez(lt, 2.9, 0.5) }}>then, and only then…</div>
          <div style={{ position: "absolute", left: 200, top: 380, width: 520, height: 160, borderRadius: 18, background: "#17161b", border: "2px solid #3a383d", opacity: win, transform: `scale(${0.8 + 0.2 * win}) translateY(${(1 - win) * 30}px)`, boxShadow: "0 24px 50px rgba(0,0,0,0.35)" }}>
            <div style={{ display: "flex", gap: 8, padding: "14px 18px" }}>{[GOLD, "#3a383d", "#3a383d"].map((c, i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 12, background: c }} />)}</div>
            <div style={mono(34, GREEN, { padding: "0 24px" })}>{"> code"}<span style={{ opacity: Math.sin(lt * 8) > 0 ? 1 : 0 }}>▌</span></div>
          </div>
        </Panel>
      </Plane>
    </World>
  );
};

/* ---------- 3: test honestly ---------- */
const TESTS = ["test_signup", "test_login", "test_cart", "test_checkout", "test_search", "test_profile"];
const Suite: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 12.6, x: 0, y: BASE_Y + 60, z: 160, rx: 7, ry: 5 },
    { t: 15, x: 20, y: BASE_Y, z: -40, rx: 1, ry: 0 },
    { t: 17.4, x: -10, y: BASE_Y - 40, z: 80, rx: -4, ry: -5 },
  ];
  const pass = TESTS.map((_, i) => lt > 1.2 + i * 0.6);
  const count = pass.filter(Boolean).length;
  return (
    <World keys={keys}>
      <Floaters chars="✓✕" seed={5} count={8} color={GREEN} zMax={-500} />
      <Plane x={0} y={-300} z={(1 - ez(lt, 0.1, 0.9)) * -500} opacity={ez(lt, 0.1, 0.5)} style={{ transformStyle: "preserve-3d" }}>
        <Panel w={920} h={160} title="TEST SUITE" accent={GREEN}>
          <div style={{ position: "absolute", left: 40, top: 28, ...mono(54, C.cream, { fontWeight: 800 }) }}>{count} / 6 <span style={{ color: count === 6 ? GREEN : RED }}>{count === 6 ? "passing" : "failing…"}</span></div>
        </Panel>
      </Plane>
      {TESTS.map((nm, i) => {
        const ok = pass[i];
        const k = ez(lt, 0.4 + i * 0.12, 0.7);
        const flip = ez(lt, 1.2 + i * 0.6, 0.35);
        const col = ok ? GREEN : RED;
        return (
          <Plane key={nm} x={0} y={-165 + i * 76} z={(1 - k) * -400 + flip * 40 * (ok ? 1 : 0)} opacity={k}>
            <div style={{ width: 900, height: 66, borderRadius: 18, background: ok ? "rgba(199,219,123,0.14)" : "rgba(255,93,108,0.12)", border: `2px solid ${col}`, display: "flex", alignItems: "center", padding: "0 30px", gap: 24, boxSizing: "border-box" }}>
              <div style={{ width: 46, height: 46, borderRadius: 46, background: col, color: "#16151a", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 32, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${ok ? 0.8 + 0.2 * flip + 0.25 * Math.sin(flip * Math.PI) : 1})` }}>{ok ? "✓" : "✕"}</div>
              <span style={mono(36, C.cream)}>{nm}</span>
              <span style={mono(30, col, { marginLeft: "auto" })}>{ok ? "passed" : "failed"}</span>
            </div>
          </Plane>
        );
      })}
    </World>
  );
};

/* ---------- 4: review ---------- */
const Bubble: React.FC<{ who: string; text: string; color: string }> = ({ who, text, color }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 28px 16px 18px", borderRadius: 999, background: "rgba(20,19,26,0.92)", border: `2px solid ${color}`, boxShadow: "0 24px 50px rgba(0,0,0,0.5)" }}>
    <div style={{ width: 54, height: 54, borderRadius: 54, background: color, color: "#16151a", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 30, display: "flex", alignItems: "center", justifyContent: "center" }}>{who}</div>
    <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 36, color: C.cream, whiteSpace: "nowrap" }}>{text}</span>
  </div>
);
const Review: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 17.4, x: 60, y: BASE_Y, z: 100, ry: -5, rx: 2 },
    { t: 19.8, x: 0, y: BASE_Y - 10, z: -40, ry: 0, rx: 0 },
    { t: 22.2, x: -60, y: BASE_Y, z: 100, ry: 5, rx: -2 },
  ];
  const upd = lt > 2.6;
  const approved = ez(lt, 3.5, 0.5);
  return (
    <World keys={keys}>
      <Floaters chars="+−" seed={6} count={8} color={GOLD} zMax={-500} />
      <Plane x={0} y={-190} z={(1 - ez(lt, 0.1, 0.9)) * -500} opacity={ez(lt, 0.1, 0.5)} ry={-4}>
        <Panel w={920} h={400} title="PULL REQUEST" accent={GOLD}>
          <div style={{ position: "absolute", left: 34, top: 30, right: 34, lineHeight: "56px" }}>
            <div style={mono(32, "#8c8793")}>  def total(price, shipping):</div>
            <div style={mono(32, RED, { background: "rgba(255,93,108,0.12)", borderRadius: 8, padding: "0 8px", opacity: upd ? 0.35 : 1 })}>- return price + ship</div>
            <div style={mono(32, GREEN, { background: "rgba(199,219,123,0.12)", borderRadius: 8, padding: "0 8px" })}>+ return price + shipping</div>
            <div style={mono(32, GREEN, { background: "rgba(199,219,123,0.12)", borderRadius: 8, padding: "0 8px", opacity: ez(lt, 2.6, 0.5), transform: `translateX(${(1 - ez(lt, 2.6, 0.5)) * 40}px)` })}>+ test_total_adds_shipping()</div>
          </div>
        </Panel>
      </Plane>
      <Plane x={-60} y={110} z={110 + (1 - ez(lt, 0.9, 0.7)) * -300} opacity={ez(lt, 0.9, 0.5)}><Bubble who="A" text="Nice, clear names." color={SCHOOL.cs} /></Plane>
      <Plane x={90} y={215} z={160 + (1 - ez(lt, 1.7, 0.7)) * -300} opacity={ez(lt, 1.7, 0.5)}><Bubble who="B" text="Could we add a test?" color={SCHOOL.creative} /></Plane>
      <Plane x={260} y={-400} z={200} opacity={approved} scale={0.6 + 0.4 * approved} rz={-4}>
        <div style={{ padding: "14px 30px", borderRadius: 18, background: GREEN, color: "#16151a", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, boxShadow: `0 0 50px ${GREEN}88` }}>✓ Approved</div>
      </Plane>
    </World>
  );
};

/* ---------- 5: keep learning ---------- */
const Head: React.FC<{ color: string; label: string; x: number }> = ({ color, label, x }) => (
  <div style={{ width: 0, position: "absolute", left: x, top: 0 }}>
    <div style={{ position: "absolute", left: -90, top: -70, width: 180, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <svg width={120} height={120} viewBox="0 0 100 100"><circle cx="50" cy="32" r="21" fill={color} /><path d="M10 98 C10 64 30 56 50 56 C70 56 90 64 90 98 Z" fill={color} /></svg>
      <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 32, color }}>{label}</span>
    </div>
  </div>
);
const Learn: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [
    { t: 22.2, x: -50, y: BASE_Y, z: 120, ry: 5, rz: 0.6 },
    { t: 24.6, x: 20, y: BASE_Y - 10, z: -30, ry: 0, rz: 0 },
    { t: 27, x: 50, y: BASE_Y, z: 100, ry: -5, rz: -0.6 },
  ];
  const notes = ["solved: broken loop", "solved: unclear error", "solved: slow lookup", "next: ask why"];
  const swap = easeSwap(lt);
  return (
    <World keys={keys}>
      <Floaters chars="?!" seed={7} count={8} color={GOLD} zMax={-500} />
      <Plane x={0} y={-200} z={(1 - ez(lt, 0.1, 0.9)) * -500} opacity={ez(lt, 0.1, 0.5)} ry={5} rz={-1.5}>
        <Panel w={820} h={450} light title="NOTEBOOK" accent={GOLD}>
          {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ position: "absolute", left: 40, right: 40, top: 100 + i * 70, height: 2, background: C.line }} />)}
          {notes.map((n, i) => {
            const k = ez(lt, 0.8 + i * 0.6, 0.5);
            return <div key={i} style={{ position: "absolute", left: 50, top: 50 + i * 70, fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 40, color: i === 3 ? "#b4631f" : C.ink, opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}>{n}</div>;
          })}
        </Panel>
      </Plane>
      <Plane x={0} y={165} opacity={ez(lt, 2.0, 0.6)} z={60}>
        <div style={{ position: "relative", width: 0, height: 0 }}>
          <Head x={-240 + swap * 480} color={SCHOOL.cs} label={swap < 0.5 ? "mentor" : "learner"} />
          <Head x={240 - swap * 480} color={SCHOOL.creative} label={swap < 0.5 ? "learner" : "mentor"} />
          <div style={{ position: "absolute", left: -60, top: -30, width: 120, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 56, color: GOLD }}>⇄</div>
        </div>
      </Plane>
    </World>
  );
};
function easeSwap(lt: number) {
  const u = clamp((lt - 3.0) / 0.9);
  return u * u * (3 - 2 * u);
}

/* ---------- payoff ---------- */
const CARDS = [
  { g: "</>", t: "Clear code", c: SCHOOL.programming },
  { g: "✓", t: "Honest testing", c: SCHOOL.cs },
  { g: "⇄", t: "Learning together", c: SCHOOL.creative },
];
const Payoff: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const keys: CamKey[] = [
    { t: 27, x: 0, y: BASE_Y, z: 200, ry: 0, rx: -3 },
    { t: 30.6, x: 0, y: BASE_Y - 10, z: -20, ry: 0, rx: 1 },
    { t: 34.2, x: 0, y: BASE_Y, z: 120, ry: 0, rx: -1 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="{}" seed={8} count={8} color={GOLD} zMax={-500} />
      {CARDS.map((cd, i) => {
        const k = ez(lt, 1.4 + i * 0.6, 0.9);
        return (
          <Plane key={i} x={(i - 1) * 10} y={-130 + i * 185} z={(1 - k) * -700 + (i === 1 ? 40 : 0)} rx={(1 - k) * 40} opacity={k} ry={Math.sin(t * 0.9 + i) * 5 - 6}>
            <div style={{ width: 820, height: 150, borderRadius: 28, background: "linear-gradient(160deg,#242330,#16151c)", border: `2px solid ${cd.c}`, boxShadow: `0 30px 70px rgba(0,0,0,0.5), 0 0 40px ${cd.c}22`, display: "flex", alignItems: "center", padding: "0 40px", gap: 34, boxSizing: "border-box" }}>
              <div style={{ width: 90, height: 90, borderRadius: 22, background: cd.c, color: "#16151a", fontFamily: FONT_MONO, fontWeight: 800, fontSize: cd.g.length > 2 ? 34 : 50, display: "flex", alignItems: "center", justifyContent: "center" }}>{cd.g}</div>
              <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 56, color: C.cream, letterSpacing: "-0.03em" }}>{cd.t}</span>
            </div>
          </Plane>
        );
      })}
      <Plane y={bobY(t, 2, 0) - 999} opacity={0}><div /></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} grid={false}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"Is a good engineer\njust the *fastest* coder?"} at={0.15} out={2.5} size={80} style={HEAD} accent={GOLD} />
    </Scene>
    <Scene a={3} b={7.8}>
      <Compare />
      <Kinetic text={"Clear beats\n*clever.*"} at={3.2} out={7.3} size={90} style={HEAD} accent={GOLD} />
      <Tag text="can readers understand it quickly?" at={4.2} out={7.4} sub="timers: illustrative" color={GOLD} top={1370} />
    </Scene>
    <Scene a={7.8} b={12.6}>
      <Board />
      <Kinetic text={"Understand the\nproblem *first.*"} at={8.0} out={12.1} size={86} style={HEAD} accent={GOLD} />
      <Tag text="is it good for the people who use it?" at={9.0} out={12.2} color={GOLD} top={1410} />
    </Scene>
    <Scene a={12.6} b={17.4}>
      <Suite />
      <Kinetic text={"Test your work\n*honestly.*"} at={12.8} out={16.9} size={90} style={HEAD} accent={GREEN} />
      <Tag text="tests do not test themselves" at={13.8} out={17.0} sub="so check the tests too" color={GREEN} top={1370} />
    </Scene>
    <Scene a={17.4} b={22.2}>
      <Review />
      <Kinetic text={"Review each\nother's *work.*"} at={17.6} out={21.7} size={90} style={HEAD} accent={GOLD} />
      <Tag text="goal: healthier code over time" at={18.6} out={21.8} sub="one published example: Google's guide" color={GOLD} top={1370} />
    </Scene>
    <Scene a={22.2} b={27}>
      <Learn />
      <Kinetic text={"Keep learning,\nstay *curious.*"} at={22.4} out={26.5} size={90} style={HEAD} accent={GOLD} />
      <Tag text="a perspective, not a rule" at={23.4} out={26.6} color={GOLD} top={1410} />
    </Scene>
    <Scene a={27} b={34.2}>
      <Payoff />
      <Kinetic text={"Good engineering\nis *judgement.*"} at={27.2} out={33.7} size={86} style={HEAD} accent={GOLD} />
      <Tag text="every team does it differently" at={31.2} out={33.8} color="#c2bdc4" top={1410} />
    </Scene>
    <Scene a={34.2} b={38} exit={0.01}>
      <EndCard at={34.4} tagline={"Technology with *purpose.*"} />
    </Scene>
  </VideoFrame>
);
