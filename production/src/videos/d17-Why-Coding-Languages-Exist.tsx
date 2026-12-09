import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, SCHOOL, clamp, easeInOutCubic, easeOutExpo, easeOutBack, mulberry32, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, driftKeys } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Cell, Chip, Panel, Line } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d17-Why-Coding-Languages-Exist.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const G = SCHOOL.programming;
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;

const HexTile: React.FC<{ s: string; w?: number; color?: string }> = ({ s, w = 130, color = G }) => (
  <div style={{ width: w, height: w * 1.1, borderRadius: w * 0.16, background: color, color: "#17161b", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: w * 0.5, boxShadow: "0 30px 60px rgba(0,0,0,0.45)" }}>{s}</div>
);

const Hook: React.FC = () => {
  const t = useT();
  const k = e(t, 0, 0.8);
  const k2 = e(t, 0.5, 0.8);
  const q = Math.sin(t * 7) > 0 ? 1 : 0.55;
  return (
    <World keys={driftKeys(0, 3, 1, 200)}>
      <Floaters chars="01{}<>/=;" seed={17} count={14} color="#c9d98f" />
      <Plane x={0} y={-170} z={(1 - k) * -600} rx={(1 - k) * 40} ry={-12 + 4 * Math.sin(t * 1.4)} opacity={k}>
        <Panel w={720} h={250} title="hello.py" accent={G}>
          <div style={{ padding: "34px 36px", fontFamily: FONT_MONO, fontSize: 56, fontWeight: 600, color: C.cream, whiteSpace: "nowrap" }}>
            <span style={{ color: G }}>print</span>(<span style={{ color: C.orangeSoft }}>"hello"</span>)
          </div>
        </Panel>
      </Plane>
      <Plane x={0} y={20} opacity={e(t, 0.9, 0.4)}>
        <svg width={40} height={110} viewBox="0 0 40 110"><Line x1={20} y1={0} x2={20} y2={90} p={e(t, 0.9, 0.9)} color={G} width={5} dash /></svg>
      </Plane>
      <Plane x={0} y={190} z={(1 - k2) * -500} rx={(1 - k2) * 60} opacity={k2}>
        <div style={{ position: "relative", width: 210, height: 210 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: 34 + i * 34, top: -18, width: 12, height: 22, background: "#8c8793", borderRadius: 3 }} />
              <div style={{ position: "absolute", left: 34 + i * 34, bottom: -18, width: 12, height: 22, background: "#8c8793", borderRadius: 3 }} />
              <div style={{ position: "absolute", top: 34 + i * 34, left: -18, height: 12, width: 22, background: "#8c8793", borderRadius: 3 }} />
              <div style={{ position: "absolute", top: 34 + i * 34, right: -18, height: 12, width: 22, background: "#8c8793", borderRadius: 3 }} />
            </React.Fragment>
          ))}
          <div style={{ position: "absolute", inset: 0, borderRadius: 30, background: "#24232b", border: `3px solid ${G}`, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", boxShadow: `0 0 60px ${G}33` }}>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 40, color: "#9d98a4" }}>CPU</div>
            <div style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 80, color: G, opacity: q, lineHeight: 0.9 }}>?</div>
          </div>
        </div>
      </Plane>
    </World>
  );
};

const BYTES = ["10110000", "01100001"];
const Machine: React.FC = () => {
  const { lt } = useScene();
  return (
    <World keys={driftKeys(3, 7, -1, 140)}>
      <Floaters chars="01" seed={2} count={16} color="#c9d98f" />
      {BYTES.map((byte, r) => (
        <Plane key={r} x={-70} y={-170 + r * 130}>
          <div style={{ display: "flex", gap: 8 }}>
            {byte.split("").map((b, i) => {
              const at = 0.5 + (r * 8 + i) * 0.07;
              const settled = lt > at + 0.35;
              const flick = mulberry32(Math.floor(lt * 16) * 31 + r * 8 + i)() > 0.5 ? "1" : "0";
              const k = e(lt, 0.2 + i * 0.04 + r * 0.1, 0.5);
              return (
                <div key={i} style={{ opacity: k, transform: `translateZ(${(1 - k) * -250}px) rotateX(${(1 - k) * 45}deg)` }}>
                  <Cell v={settled ? b : flick} size={76} on={settled && b === "1"} color={G} style={{ opacity: settled ? 1 : 0.55 }} />
                </div>
              );
            })}
          </div>
        </Plane>
      ))}
      {["B0", "61"].map((h, r) => {
        const k = easeOutBack(clamp((lt - (2.0 + r * 0.25)) / 0.6), 1.3);
        return (
          <Plane key={h} x={372} y={-170 + r * 130} z={0} opacity={clamp(k * 3)} scale={0.4 + 0.6 * k}>
            <div style={{ transform: "translateY(0)" }}><HexTile s={h} w={104} color={r ? C.cream : G} /></div>
          </Plane>
        );
      })}
      <Plane x={280} y={-110} opacity={e(lt, 2.2, 0.4)}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 40, color: "#8c8793" }}>=</div>
      </Plane>
      <Plane x={0} y={110} opacity={e(lt, 2.7, 0.6)} z={(1 - e(lt, 2.7, 0.6)) * -250}>
        <Chip text="machine code: what the CPU executes" color={G} size={32} />
      </Plane>
      <Plane x={0} y={230} opacity={e(lt, 3.1, 0.6)}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 30, color: "#9d98a4", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>one x86 instruction · two bytes</div>
      </Plane>
    </World>
  );
};

const Assembly: React.FC = () => {
  const { lt } = useScene();
  const slide = easeInOutCubic(clamp((lt - 0.3) / 0.8));
  const asm = e(lt, 1.0, 0.7);
  return (
    <World keys={driftKeys(7, 11, 1, 160)}>
      <Floaters chars="MOVAL61h" seed={3} count={14} color="#c9d98f" />
      <Plane x={-290 * slide} y={-120} opacity={1}>
        <div style={{ display: "flex", gap: 14 }}>
          <HexTile s="B0" w={100} />
          <HexTile s="61" w={100} color={C.cream} />
        </div>
      </Plane>
      <Plane x={-290} y={-10} opacity={slide}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#9d98a4", whiteSpace: "nowrap" }}>machine code</div>
      </Plane>
      <Plane x={-50} y={-120} opacity={asm} z={(1 - asm) * -200}>
        <svg width={90} height={50} viewBox="0 0 90 50"><path d="M5 25 H70 M52 8 L72 25 L52 42" fill="none" stroke={G} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Plane>
      <Plane x={240} y={-120} z={(1 - asm) * -350} ry={(1 - asm) * 40} opacity={asm}>
        <div style={{ padding: "26px 34px", borderRadius: 26, background: "#1c1b22", border: `2px solid ${G}`, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 52, whiteSpace: "nowrap", boxShadow: `0 30px 70px rgba(0,0,0,0.5), 0 0 50px ${G}22` }}>
          <span style={{ color: G }}>MOV</span> <span style={{ color: C.cream }}>AL,</span> <span style={{ color: C.orangeSoft }}>61h</span>
        </div>
      </Plane>
      <Plane x={240} y={-10} opacity={asm}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#9d98a4", whiteSpace: "nowrap" }}>assembly (x86 example)</div>
      </Plane>
      <Plane x={0} y={190} opacity={e(lt, 2.0, 0.6)} z={(1 - e(lt, 2.0, 0.6)) * -250}>
        <Chip text="1 line = 1 machine instruction" color={G} size={34} />
      </Plane>
      <Plane x={0} y={330} opacity={e(lt, 2.8, 0.6)}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 38, color: "#d8d3de", whiteSpace: "nowrap" }}>An <span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", color: G }}>assembler</span> converts it.</div>
      </Plane>
    </World>
  );
};

const High: React.FC = () => {
  const { lt } = useScene();
  const a = e(lt, 0.3, 0.7);
  const spin = lt * 90;
  const lines = ["LOAD price", "MUL qty", "STORE total"];
  return (
    <World keys={driftKeys(11, 15, -1, 150)}>
      <Floaters chars="=*+ab" seed={4} count={12} color="#c9d98f" />
      <Plane x={0} y={-330} z={(1 - a) * -300} opacity={a}>
        <div style={{ padding: "28px 42px", borderRadius: 26, background: "#1c1b22", border: `2px solid ${G}`, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 54, color: C.cream, whiteSpace: "nowrap", boxShadow: `0 0 60px ${G}22` }}>
          total <span style={{ color: G }}>=</span> price <span style={{ color: G }}>*</span> qty
        </div>
      </Plane>
      <Plane x={0} y={-215} opacity={e(lt, 1.0, 0.4)}>
        <svg width={40} height={90} viewBox="0 0 40 90"><Line x1={20} y1={0} x2={20} y2={80} p={e(lt, 1.0, 0.7)} color={G} width={5} dash /></svg>
      </Plane>
      <Plane x={0} y={-60} opacity={e(lt, 0.9, 0.6)} z={(1 - e(lt, 0.9, 0.6)) * -300}>
        <div style={{ width: 640, height: 150, borderRadius: 30, background: "rgba(199,219,123,0.10)", border: `2px solid ${G}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 26 }}>
          <svg width={70} height={70} viewBox="-35 -35 70 70"><g transform={`rotate(${spin})`}><circle r={24} fill="none" stroke={G} strokeWidth={9} strokeDasharray="12 9" /><circle r={8} fill={G} /></g></svg>
          <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 36, color: C.cream }}>compiler / interpreter</span>
        </div>
      </Plane>
      <Plane x={0} y={70} opacity={e(lt, 1.6, 0.4)}>
        <svg width={40} height={80} viewBox="0 0 40 80"><Line x1={20} y1={0} x2={20} y2={70} p={e(lt, 1.6, 0.6)} color="#8c8793" width={5} dash /></svg>
      </Plane>
      {lines.map((l, i) => {
        const k = e(lt, 1.9 + i * 0.35, 0.6);
        return (
          <Plane key={l} x={0} y={170 + i * 92} z={(1 - k) * -300} rx={(1 - k) * 40} opacity={k}>
            <div style={{ padding: "12px 34px", borderRadius: 16, background: "rgba(255,255,255,0.06)", border: "1.5px solid rgba(255,255,255,0.14)", fontFamily: FONT_MONO, fontWeight: 600, fontSize: 40, color: "#9d98a4", whiteSpace: "nowrap", width: 360, textAlign: "center" }}>{l}</div>
          </Plane>
        );
      })}
      <Plane x={0} y={470} opacity={e(lt, 3.0, 0.5)}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#8c8793", whiteSpace: "nowrap" }}>illustrative, not real output</div>
      </Plane>
    </World>
  );
};

type CardProps = { at: number; y: number; year: string; name: string; sub: string; children: React.ReactNode; hot: number };
const Card: React.FC<CardProps> = ({ at, y, year, name, sub, children, hot }) => {
  const { lt } = useScene();
  const k = e(lt, at, 0.8);
  return (
    <Plane x={0} y={y} z={(1 - k) * -600 + (1 - hot) * -60} rx={(1 - k) * 50} ry={(1 - k) * 22} opacity={clamp(k * 2) * (0.5 + 0.5 * hot)}>
      <div style={{ width: 888, height: 300, borderRadius: 32, background: "linear-gradient(160deg, #23222a, #16151b)", border: `2px solid ${hot > 0.5 ? G : "rgba(255,255,255,0.12)"}`, boxShadow: "0 40px 90px rgba(0,0,0,0.55)", display: "flex", padding: "30px 36px", gap: 28 }}>
        <div style={{ width: 470, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 40, color: G, whiteSpace: "nowrap" }}>{year}</div>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 74, color: C.cream, letterSpacing: "-0.04em", lineHeight: 1.02 }}>{name}</div>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 500, fontSize: 32, color: "#bdb8c4", lineHeight: 1.2 }}>{sub}</div>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
      </div>
    </Plane>
  );
};

const Timeline: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const typed = (s: string, a: number, b: number) => s.slice(0, Math.floor(s.length * clamp((lt - a) / (b - a))));
  const cursor = Math.floor(t * 2) % 2 === 0 ? "▌" : " ";
  const hot = [clamp(1 - (lt - 3) / 0.6), clamp(1 - (lt - 6) / 0.6), 1];
  return (
    <World keys={[{ t: 15, x: -40, y: -190, z: -120, ry: 5, rx: 3 }, { t: 19.5, x: 30, y: -90, z: 40, ry: -3, rx: 0 }, { t: 24, x: -10, y: -10, z: 150, ry: 3, rx: -2 }]}>
      <Floaters chars="195719701991" seed={5} count={14} color="#c9d98f" />
      <Card at={0.1} y={-400} year="1957 · IBM" name="FORTRAN" sub="Formula Translation" hot={hot[0]}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 38, color: C.cream, whiteSpace: "nowrap" }}>E = m * c ** 2</div>
      </Card>
      <Card at={3.1} y={-70} year="early 1970s" name="C" sub="made to build the Unix operating system" hot={hot[1]}>
        <div style={{ width: 300, height: 170, borderRadius: 16, background: "#0f0e13", border: "1.5px solid rgba(255,255,255,0.15)", padding: "16px 20px", fontFamily: FONT_MONO, fontSize: 30, color: G, overflow: "hidden" }}>
          <div style={{ color: "#8c8793", fontSize: 24, marginBottom: 12 }}>unix terminal</div>
          {typed("$ ls", 3.6, 4.2)}{cursor}
        </div>
      </Card>
      <Card at={6.1} y={260} year="Feb 1991" name="Python" sub="first posted to USENET" hot={hot[2]}>
        <div style={{ width: 300, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 28, color: C.cream, lineHeight: 1.35, whiteSpace: "pre" }}>
          <div><span style={{ color: G }}>for</span> i <span style={{ color: G }}>in</span> range(3):</div>
          <div>{"  "}<span style={{ color: G }}>print</span>(i)</div>
          <div style={{ marginTop: 10, color: C.orangeSoft, fontSize: 34 }}>{typed("0  1  2", 6.9, 8.0)}</div>
        </div>
      </Card>
    </World>
  );
};

const Layers: React.FC = () => {
  const { lt } = useScene();
  const rows = [
    { y: -260, label: "high-level code", sub: "total = price * qty", color: G },
    { y: -40, label: "assembly", sub: "MOV AL, 61h", color: C.cream },
    { y: 180, label: "machine code", sub: "B0 61", color: C.orange },
  ];
  const pulse = easeInOutCubic(clamp((lt - 3.0) / 2.2));
  return (
    <World keys={[{ t: 24, x: -120, y: -150, z: -150, ry: 16, rx: 4 }, { t: 27, x: 0, y: -70, z: 0, ry: -4, rx: 0 }, { t: 30, x: 120, y: -50, z: 120, ry: -14, rx: -3 }]}>
      <Floaters chars="01{}<>" seed={6} count={14} color="#c9d98f" />
      {rows.map((r, i) => {
        const k = e(lt, 0.2 + i * 0.3, 0.8);
        return (
          <Plane key={r.label} x={0} y={r.y} z={(1 - k) * -500 - i * 30} rx={(1 - k) * 45} opacity={clamp(k * 2)}>
            <div style={{ width: 760, height: 170, borderRadius: 28, background: "linear-gradient(160deg, #23222a, #15141a)", border: `2px solid ${r.color}`, boxShadow: `0 40px 80px rgba(0,0,0,0.55), 0 0 40px ${r.color}22`, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 40px", gap: 4 }}>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 52, color: r.color, letterSpacing: "-0.03em" }}>{r.label}</div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 600, fontSize: 34, color: "#bdb8c4" }}>{r.sub}</div>
            </div>
          </Plane>
        );
      })}
      <Plane x={-430 + 0} y={-260 + pulse * 440} z={40} opacity={e(lt, 2.8, 0.3) * (1 - clamp((lt - 5.3) / 0.4))}>
        <div style={{ width: 26, height: 26, borderRadius: 26, background: G, boxShadow: `0 0 40px 10px ${G}88` }} />
      </Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"Your computer\ncan't read *Python.*\nWho can?"} at={0} out={2.6} size={84} style={head} accent={G} />
    </Scene>
    <Scene a={3} b={7}>
      <Kinetic text={"The CPU runs\n*machine code.*"} at={3.2} out={6.5} size={86} style={head} accent={G} />
      <Machine />
    </Scene>
    <Scene a={7} b={11}>
      <Kinetic text={"Assembly gives\ninstructions *names.*"} at={7.2} out={10.5} size={86} style={head} accent={G} />
      <Assembly />
    </Scene>
    <Scene a={11} b={15}>
      <Kinetic text={"High-level code\nsays what you *mean.*"} at={11.2} out={14.5} size={80} style={head} accent={G} />
      <High />
    </Scene>
    <Scene a={15} b={24}>
      <Kinetic text={"Each language\nhas a *job.*"} at={15.2} out={23.4} size={86} style={head} accent={G} />
      <Timeline />
    </Scene>
    <Scene a={24} b={30}>
      <Kinetic text={"Describe work at\nthe *right level.*"} at={24.2} out={27.2} size={86} style={head} accent={G} />
      <Kinetic text={"Tools translate\nit *down.*"} at={27.4} out={29.5} size={86} style={head} accent={G} />
      <Layers />
    </Scene>
    <Scene a={30} b={34} exit={0.01}>
      <EndCard at={30.2} tagline={"Technology *with purpose.*"} />
    </Scene>
  </VideoFrame>
);
