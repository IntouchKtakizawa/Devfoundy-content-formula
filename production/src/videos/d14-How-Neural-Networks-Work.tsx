import React from "react";
import { C, FONT_MONO, FONT_SANS, SAFE, clamp, easeOutExpo, easeOutCubic, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, CamKey } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip, Panel } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d14-How-Neural-Networks-Work.meta.json";
import type { VideoMeta } from "../kit/types";
import { Seg, Bill, Node, Network, nodePos, useCam, RED, GOLD, PURPLE, V } from "./d14-How-Neural-Networks-Work.parts";

const M = meta as VideoMeta;
const MINT = "#7fd1b9";
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;
const mono = (size: number, color: string): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: 800, fontSize: size, color, whiteSpace: "nowrap" });
const Hud: React.FC<{ top: number; children: React.ReactNode; at?: number; out?: number }> = ({ top, children, at = 0, out = 1e9 }) => {
  const { lt } = useScene();
  const o = e(lt, at, 0.5) * (1 - smooth(clamp((lt - out) / 0.3)));
  if (o < 0.01) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: o, transform: `translateY(${(1 - o) * 24}px)` }}>{children}</div>;
};

const Hook: React.FC = () => {
  const t = useT();
  const keys: CamKey[] = [{ t: 0, x: 0, y: -90, z: -140, ry: -42, rx: 6 }, { t: 1.5, x: 0, y: -90, z: -60, ry: -25, rx: 4 }, { t: 3, x: 0, y: -90, z: 60, ry: 8, rx: 0 }];
  const cam = useCam(keys);
  return (
    <World keys={keys}>
      <Floaters chars="01" seed={14} count={14} color="#c0bbff" />
      <Network cam={cam} oy={-100} reveal={(l, i) => 0.35 + 0.65 * e(t, l * 0.25 + i * 0.06, 0.6)} edgeReveal={1} f={(t * 1.1) % 2.8} />
    </World>
  );
};

const NeuronScene: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [{ t: 3, x: 0, y: -90, z: -120, ry: -32, rx: 5 }, { t: 6, x: 0, y: -90, z: 10, ry: 4, rx: 2 }, { t: 9, x: 0, y: -90, z: 160, ry: 26, rx: 0 }];
  const cam = useCam(keys);
  const oy = -170;
  const A: V = [-300, oy - 130, 140], B: V = [-300, oy + 130, -140], N: V = [230, oy, 0], BI: V = [230, oy - 270, 0];
  const pa = clamp((lt - 2.0) / 0.9), pb = clamp((lt - 2.2) / 0.9), pc = clamp((lt - 2.9) / 0.6);
  const er = clamp((lt - 1.2) / 0.6);
  const done = lt >= 3.5;
  const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 36, (a[2] + b[2]) / 2];
  const nodeAct = done ? Math.exp(-(lt - 3.5) * 1.2) * 0.6 + 0.35 : clamp(pa * 0.4);
  return (
    <>
      <World keys={keys}>
        <Floaters chars="01" seed={2} count={12} color="#c0bbff" />
        <Seg a={A} b={N} p1={easeOutExpo(er)} th={7} color="#c0bbff" opacity={0.55} />
        <Seg a={B} b={N} p1={easeOutExpo(er)} th={7} color="#c0bbff" opacity={0.55} />
        <Seg a={BI} b={N} p1={easeOutExpo(clamp((lt - 2.7) / 0.6))} th={6} color={GOLD} opacity={0.6} />
        {pa > 0 && pa < 1 && <Seg a={A} b={N} p0={Math.max(0, pa - 0.22)} p1={pa} th={13} color="#f7f2e4" glow={26} />}
        {pb > 0 && pb < 1 && <Seg a={B} b={N} p0={Math.max(0, pb - 0.22)} p1={pb} th={13} color="#f7f2e4" glow={26} />}
        {pc > 0 && pc < 1 && <Seg a={BI} b={N} p0={Math.max(0, pc - 0.22)} p1={pc} th={11} color={GOLD} glow={24} />}
        <Bill p={A} cam={cam} opacity={e(lt, 0.4, 0.5)} scale={0.5 + 0.5 * e(lt, 0.4, 0.5)}><Node size={120} label="2" fs={64} /></Bill>
        <Bill p={B} cam={cam} opacity={e(lt, 0.7, 0.5)} scale={0.5 + 0.5 * e(lt, 0.7, 0.5)}><Node size={120} label="3" fs={64} /></Bill>
        <Bill p={N} cam={cam} opacity={e(lt, 0.9, 0.6)} scale={(0.5 + 0.5 * e(lt, 0.9, 0.6)) * (1 + (done ? 0.25 * Math.exp(-(lt - 3.5) * 5) : 0))}><Node size={210} a={nodeAct} color={done ? MINT : PURPLE} label={done ? "3" : "Σ"} fs={110} /></Bill>
        <Bill p={BI} cam={cam} opacity={e(lt, 2.4, 0.5)}><Node size={96} color={GOLD} label="−1" fs={44} /></Bill>
        <Bill p={mid(A, N)} cam={cam} opacity={e(lt, 1.5, 0.4)}><span style={mono(50, GOLD)}>×0.5</span></Bill>
        <Bill p={mid(B, N)} cam={cam} opacity={e(lt, 1.7, 0.4)}><span style={mono(50, GOLD)}>×1</span></Bill>
        <Bill p={[BI[0] + 190, BI[1], 0]} cam={cam} opacity={e(lt, 2.6, 0.4)}><span style={{ ...mono(36, "#9d98a4"), fontWeight: 600 }}>bias</span></Bill>
      </World>
      <Hud top={1290} at={1.8}>
        <div style={mono(60, C.cream)}>2×0.5 + 3×1 − 1{done && <span style={{ color: MINT }}> = 3</span>}</div>
      </Hud>
      <Hud top={1385} at={4.3}><Chip text="illustrative numbers" color="#9d98a4" size={30} /></Hud>
    </>
  );
};

const ReluScene: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const s = lt < 3.2 ? 3 * easeOutCubic(clamp((lt - 1.0) / 1.0)) : 3 + (-2 - 3) * easeOutCubic(clamp((lt - 3.2) / 0.9));
  const out = Math.max(0, s);
  const X = (x: number) => 360 + x * 75, Y = (y: number) => 330 - y * 70;
  const second = lt >= 3.2;
  const sx = lt < 3.2 ? "3" : "−2";
  return (
    <>
      <World keys={[{ t: 9, x: -40, y: -90, z: -100, ry: -14, rx: 4 }, { t: 12, x: 0, y: -90, z: 20, ry: 4 }, { t: 15, x: 50, y: -90, z: 130, ry: 16, rx: -2 }]}>
        <Floaters chars="01" seed={3} count={12} color="#c0bbff" />
        <Plane y={-110} scale={1.15} z={(1 - e(lt, 0.2, 0.8)) * -500} opacity={e(lt, 0.2, 0.6)} ry={-8 + 16 * Math.sin(t * 0.7)}>
          <Panel w={720} h={520} title="relu( weighted sum )" accent={PURPLE}>
            <svg width={720} height={462} viewBox="0 0 720 462" style={{ position: "absolute", inset: 0 }}>
              <rect x={60} y={330} width={300} height={60} fill={RED} opacity={0.12} />
              <line x1={40} y1={330} x2={690} y2={330} stroke="#6d6a75" strokeWidth={3} />
              <line x1={360} y1={30} x2={360} y2={400} stroke="#6d6a75" strokeWidth={3} />
              <polyline points={`${X(-4)},${Y(0)} ${X(0)},${Y(0)} ${X(4)},${Y(4)}`} fill="none" stroke={PURPLE} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" opacity={e(lt, 0.5, 0.8)} />
              <line x1={X(s)} y1={Y(0)} x2={X(s)} y2={Y(out)} stroke={C.cream} strokeWidth={3} strokeDasharray="8 8" opacity={lt > 0.9 ? 0.7 : 0} />
              <circle cx={X(s)} cy={Y(out)} r={20} fill={second ? RED : MINT} opacity={lt > 0.9 ? 1 : 0} />
              <text x={640} y={380} textAnchor="end" fontFamily={FONT_MONO} fontSize={28} fill="#9d98a4">weighted sum</text>
              <text x={376} y={52} fontFamily={FONT_MONO} fontSize={28} fill="#9d98a4">output</text>
              <text x={80} y={318} fontFamily={FONT_MONO} fontSize={28} fill={RED}>negative → 0</text>
            </svg>
          </Panel>
        </Plane>
        <Plane y={225} opacity={e(lt, 0.6, 0.5)}><Chip text="activation function" color={PURPLE} size={38} /></Plane>
      </World>
      <Hud top={1330} at={1.0}>
        <div style={mono(76, C.cream)}>ReLU({sx}) = <span style={{ color: second ? RED : MINT }}>{second ? "0" : "3"}</span></div>
      </Hud>
    </>
  );
};

const LayersScene: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [{ t: 15, x: 0, y: -90, z: -80, ry: -6, rx: 8 }, { t: 19, x: 0, y: -90, z: -50, ry: 18, rx: 3 }, { t: 23, x: 0, y: -90, z: 50, ry: 44, rx: 0 }];
  const cam = useCam(keys);
  const f = lt > 2.6 ? ((lt - 2.6) * 1.0) % 2.8 : -9;
  const w = lt >= 3.5, bi = lt >= 4.6, tot = lt >= 5.8;
  return (
    <>
      <World keys={keys}>
        <Floaters chars="01" seed={4} count={14} color="#c0bbff" />
        <Network cam={cam} oy={-190} reveal={(l, i) => e(lt, 0.3 + l * 0.7 + i * 0.1, 0.6)} edgeReveal={clamp((lt - 1.3) / 1.6)} f={f}
          labels={() => undefined} />
      </World>
      <Hud top={1250} at={3.4}>
        <div style={{ textAlign: "center", lineHeight: 1.25 }}>
          <div style={mono(42, C.cream)}>weights {w && <span style={{ color: PURPLE }}>3×4 + 4×1 = 16</span>}</div>
          <div style={{ ...mono(42, C.cream), opacity: bi ? 1 : 0 }}>biases <span style={{ color: GOLD }}>4 + 1 = 5</span></div>
          <div style={{ ...mono(58, MINT), opacity: tot ? 1 : 0 }}>= 21 parameters</div>
        </div>
      </Hud>
    </>
  );
};

const Chart: React.FC<{ title: string; accent: string; children: React.ReactNode }> = ({ title, accent, children }) => (
  <Panel w={780} h={380} title={title} accent={accent}>
    <svg width={780} height={322} viewBox="0 0 780 322" style={{ position: "absolute", inset: 0 }}>{children}</svg>
  </Panel>
);
const PTS: [number, number][] = [[-3, 2.5], [-2, 1.7], [-1, 0.9], [0, 0.1], [1, 0.8], [2, 1.7], [3, 2.4]];
const CX = (x: number) => 390 + x * 110, CY = (y: number) => 280 - y * 85;

const NonlinScene: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const dots = (c: string) => PTS.map(([x, y], i) => <circle key={i} cx={CX(x)} cy={CY(y)} r={13} fill={c} opacity={e(lt, 0.5 + i * 0.08, 0.4)} />);
  const l1 = e(lt, 1.0, 0.7), l2 = e(lt, 1.8, 0.7), merge = easeOutCubic(clamp((lt - 2.7) / 0.8));
  const lineA = (k: number, c: string, o: number) => <line x1={CX(-3)} y1={CY(1.0 + k * 0.6)} x2={CX(-3) + (CX(3) - CX(-3)) * 1} y2={CY(1.0 + k * 0.6 + (k > 0 ? 0.5 : -0.5) * 0.0)} stroke={c} strokeWidth={8} strokeLinecap="round" opacity={o} />;
  const bend = e(lt, 3.3, 0.9);
  const curve = `${CX(-3)},${CY(2.5)} ${CX(0)},${CY(0.1 + (1 - bend) * 1.3)} ${CX(3)},${CY(2.4)}`;
  return (
    <World keys={[{ t: 23, x: 50, y: -90, z: -100, ry: 12, rx: 4 }, { t: 26, x: 0, y: -90, z: 20, ry: -3 }, { t: 29, x: -50, y: -90, z: 130, ry: -14, rx: -2 }]}>
      <Floaters chars="01" seed={5} count={12} color="#c0bbff" />
      <Plane y={-275} z={(1 - e(lt, 0.2, 0.8)) * -400} opacity={e(lt, 0.2, 0.6)} ry={-6 + 12 * Math.sin(t * 0.8)}>
        <Chart title="two linear layers" accent={RED}>
          {dots(C.cream)}
          <polyline points={`${CX(-3)},${CY(2.0 * (1 - merge) + 1.45 * merge)} ${CX(3)},${CY(0.6 * (1 - merge) + 1.4 * merge)}`} stroke={RED} strokeWidth={9} strokeLinecap="round" opacity={l1} fill="none" />
          <polyline points={`${CX(-3)},${CY(0.4 * (1 - merge) + 1.45 * merge)} ${CX(3)},${CY(2.3 * (1 - merge) + 1.4 * merge)}`} stroke={GOLD} strokeWidth={9} strokeLinecap="round" opacity={l2 * (1 - 0.4 * merge)} fill="none" />
          {lineA(0, "transparent", 0)}
        </Chart>
      </Plane>
      <Plane y={-62} opacity={e(lt, 3.0, 0.5)}><Chip text="= one straight line" color={RED} size={36} /></Plane>
      <Plane y={215} z={(1 - e(lt, 3.1, 0.8)) * -400} opacity={e(lt, 3.1, 0.6)} ry={6 - 12 * Math.sin(t * 0.8)}>
        <Chart title="linear → bend → linear" accent={MINT}>
          {dots(C.cream)}
          <polyline points={curve} stroke={MINT} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" fill="none" opacity={bend} />
        </Chart>
      </Plane>
      <Plane y={425} opacity={e(lt, 4.6, 0.5)}><Chip text="the bend follows the data" color={MINT} size={36} /></Plane>
    </World>
  );
};

const TrainScene: React.FC = () => {
  const { lt } = useScene();
  const keys: CamKey[] = [{ t: 29, x: 0, y: -90, z: -120, ry: 34, rx: 6 }, { t: 33, x: 0, y: -90, z: -40, ry: 4, rx: 3 }, { t: 37, x: 0, y: -90, z: 50, ry: -34, rx: 0 }];
  const cam = useCam(keys);
  const f1 = 2.2 * clamp((lt - 0.5) / 1.7), f2 = 2.2 * clamp((lt - 6.3) / 1.5);
  const f = lt < 2.5 ? f1 : lt >= 6.3 ? f2 : -9;
  const b = lt >= 2.6 && lt < 4.6 ? 2.2 * clamp((lt - 2.6) / 1.8) : lt >= 4.6 && lt < 5.0 ? 2.2 : -9;
  const nudge = lt >= 4.5 && lt < 5.8 ? Math.sin(Math.PI * clamp((lt - 4.5) / 1.2)) : 0;
  const loss = lt < 2.1 ? 0 : lt < 4.8 ? 0.82 : lt < 6.0 ? 0.82 - 0.74 * easeOutCubic(clamp((lt - 4.8) / 1.2)) : 0.08;
  const stage = lt < 2.5 ? "forward pass: 0.2 vs label 1" : lt < 4.6 ? "backpropagation" : lt < 6.0 ? "weights nudge" : "again: 0.9 vs label 1";
  const stageCol = lt < 2.5 ? C.cream : lt < 4.6 ? RED : lt < 6.0 ? GOLD : MINT;
  const lc = loss > 0.5 ? RED : loss > 0.25 ? GOLD : MINT;
  return (
    <>
      <World keys={keys}>
        <Floaters chars="01" seed={6} count={14} color="#c0bbff" />
        <Network cam={cam} oy={-190} reveal={() => 1} edgeReveal={1} f={f} b={b} nudge={nudge} />
      </World>
      <Hud top={1275} at={0.3}><Chip text={stage} color={stageCol} size={40} /></Hud>
      <Hud top={1370} at={2.0}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, width: 800 }}>
          <span style={mono(40, "#c2bdc4")}>LOSS</span>
          <div style={{ flex: 1, height: 28, borderRadius: 14, background: "rgba(255,255,255,0.09)", overflow: "hidden" }}><div style={{ width: `${loss * 100}%`, height: "100%", background: lc, borderRadius: 14, boxShadow: `0 0 24px ${lc}88` }} /></div>
          <span style={{ ...mono(44, lc), width: 110 }}>{loss.toFixed(2)}</span>
        </div>
      </Hud>
    </>
  );
};

const RepeatScene: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const p = easeOutCubic(clamp((lt - 0.4) / 2.6));
  const n = 70;
  const pts: string[] = [];
  for (let i = 0; i <= Math.floor(n * p); i++) {
    const x = i / n;
    const y = 0.06 + 0.8 * Math.exp(-4 * x) + 0.03 * Math.sin(x * 70) * Math.exp(-3 * x);
    pts.push(`${70 + x * 600},${340 - y * 300}`);
  }
  return (
    <World keys={[{ t: 37, x: 30, y: -90, z: -80, ry: 10, rx: 3 }, { t: 41, x: -20, y: -90, z: 90, ry: -6 }]}>
      <Floaters chars="01" seed={7} count={12} color="#c0bbff" />
      <Plane y={-60} z={(1 - e(lt, 0.1, 0.8)) * -400} opacity={e(lt, 0.1, 0.6)} ry={6 * Math.sin(t * 0.9)}>
        <Panel w={760} h={500} title="loss over many examples" accent={MINT}>
          <svg width={760} height={442} viewBox="0 0 760 442" style={{ position: "absolute", inset: 0 }}>
            <line x1={70} y1={360} x2={700} y2={360} stroke="#6d6a75" strokeWidth={3} />
            <line x1={70} y1={40} x2={70} y2={360} stroke="#6d6a75" strokeWidth={3} />
            <polyline points={pts.join(" ")} fill="none" stroke={MINT} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" transform="translate(0,20)" />
            <text x={90} y={62} fontFamily={FONT_MONO} fontSize={28} fill="#9d98a4">loss</text>
            <text x={690} y={404} textAnchor="end" fontFamily={FONT_MONO} fontSize={28} fill="#9d98a4">examples seen</text>
          </svg>
        </Panel>
      </Plane>
      <Plane y={290} opacity={e(lt, 2.6, 0.5)}><Chip text="converged: prediction ≈ label" color={MINT} size={36} /></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Kinetic text={"What is *actually*\ninside a neural\nnetwork?"} at={0} out={2.6} size={92} accent={PURPLE} style={{ ...head, top: SAFE.top - 30 }} />
      <Hook />
    </Scene>
    <Scene a={3} b={9}>
      <Kinetic text={"A neuron is a\n*weighted sum*"} at={3.2} out={8.5} size={88} accent={PURPLE} style={head} />
      <NeuronScene />
    </Scene>
    <Scene a={9} b={15}>
      <Kinetic text={"Then a\n*nonlinear* step"} at={9.2} out={14.5} size={88} accent={PURPLE} style={head} />
      <ReluScene />
    </Scene>
    <Scene a={15} b={23}>
      <Kinetic text={"Stack them\nin *layers*"} at={15.2} out={22.5} size={90} accent={PURPLE} style={head} />
      <LayersScene />
    </Scene>
    <Scene a={23} b={29}>
      <Kinetic text={"Why\n*nonlinearity?*"} at={23.2} out={28.5} size={90} accent={MINT} style={head} />
      <NonlinScene />
    </Scene>
    <Scene a={29} b={37}>
      <Kinetic text={"Training:\nlower the *loss*"} at={29.2} out={36.5} size={90} accent={RED} style={head} />
      <TrainScene />
    </Scene>
    <Scene a={37} b={41}>
      <Kinetic text={"Repeat on\n*many* examples"} at={37.2} out={39.1} size={84} accent={MINT} style={head} />
      <Kinetic text={"Layers of *weighted sums,*\ntuned by *training.*"} at={39.3} out={40.7} size={66} accent={PURPLE} style={head} />
      <RepeatScene />
    </Scene>
    <Scene a={41} b={44} exit={0.01}>
      <EndCard at={41.2} tagline={"Start with *Introduction to*\n*Artificial Intelligence*"} url />
    </Scene>
  </VideoFrame>
);
