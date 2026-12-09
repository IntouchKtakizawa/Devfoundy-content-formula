import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, SCHOOL, clamp, easeInOutCubic, easeOutExpo, easeOutBack, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, driftKeys } from "../kit/Camera";
import { Kinetic } from "../kit/Text";
import { Chip, Panel } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d19-What-Is-An-API.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const IND = C.blueLight; // light indigo accent
const ACC = "#8e92ff";
const GREEN = "#4fd18b";
const RED = "#ff5d6c";
const BEAT = 60 / M.bpm;
const T = (n: number) => n * BEAT;
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;

/* ---- icons ---- */
const Customer: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-46} y={-30} width={92} height={110} rx={34} fill={ACC} />
    <circle cx={0} cy={-62} r={34} fill="#f7f2e4" />
    <rect x={-80} y={70} width={160} height={14} rx={6} fill="#5c585b" />
    <rect x={-6} y={84} width={12} height={78} fill="#3a383d" />
    <rect x={-44} y={160} width={88} height={10} rx={5} fill="#3a383d" />
  </g>
);
const Waiter: React.FC<{ x: number; y: number; carry: "slip" | "plate"; flip: number }> = ({ x, y, carry, flip }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-34} y={-70} width={68} height={140} rx={30} fill="#f7f2e4" />
    <rect x={-34} y={-20} width={68} height={90} rx={22} fill="#2a2830" />
    <circle cx={0} cy={-100} r={30} fill="#ffd9b0" />
    <path d="M-14 -66 L0 -58 L14 -66 L14 -54 L0 -60 L-14 -54 Z" fill={C.orange} />
    <rect x={-30} y={150} width={24} height={14} rx={6} fill="#17161b" />
    <rect x={6} y={150} width={24} height={14} rx={6} fill="#17161b" />
    <rect x={-22} y={70} width={14} height={80} fill="#2a2830" />
    <rect x={8} y={70} width={14} height={80} fill="#2a2830" />
    <g transform={`translate(${flip * 46} -8)`}>
      <rect x={-6} y={0} width={flip * 40} height={7} rx={3} fill="#9d98a4" />
      {carry === "slip" ? (
        <g transform={`translate(${flip * 22} -24) rotate(${flip * 6})`}>
          <rect x={-18} y={-4} width={36} height={44} rx={4} fill="#fffdf6" />
          <rect x={-11} y={6} width={22} height={4} fill="#9d98a4" /><rect x={-11} y={16} width={22} height={4} fill="#9d98a4" /><rect x={-11} y={26} width={14} height={4} fill="#9d98a4" />
        </g>
      ) : (
        <g transform={`translate(${flip * 22} -6)`}>
          <path d="M-22 0 A22 22 0 0 1 22 0 Z" fill="#c9c5bb" />
          <circle cx={0} cy={-24} r={4} fill="#c9c5bb" />
        </g>
      )}
    </g>
  </g>
);
const Kitchen: React.FC<{ x: number; t: number }> = ({ x, t }) => (
  <g transform={`translate(${x} 0)`}>
    <rect x={-170} y={330} width={340} height={100} rx={10} fill="#2a2830" stroke="#4a4752" strokeWidth={3} />
    <rect x={-60} y={252} width={120} height={78} rx={14} fill="#5c585b" />
    <rect x={-76} y={262} width={20} height={12} rx={6} fill="#5c585b" /><rect x={56} y={262} width={20} height={12} rx={6} fill="#5c585b" />
    {[-26, 0, 26].map((dx, i) => <path key={i} d={`M${dx} 236 q-12 -20 0 -36 q12 -16 0 -34`} fill="none" stroke="#c9c5bb" strokeWidth={5} strokeLinecap="round" opacity={0.25 + 0.35 * Math.abs(Math.sin(t * 2 + i))} transform={`translate(0 ${-((t * 18 + i * 10) % 24)})`} />)}
    <path d="M-30 330 q8 -28 0 -44 q18 14 14 44 Z M2 330 q10 -34 0 -54 q24 18 16 54 Z" fill={C.orange} opacity={0.85} />
    <circle cx={-110} cy={290} r={26} fill="#f7f2e4" /><circle cx={-84} cy={282} r={22} fill="#f7f2e4" /><circle cx={-132} cy={284} r={22} fill="#f7f2e4" /><rect x={-132} y={290} width={70} height={36} rx={6} fill="#f7f2e4" />
  </g>
);

/* ---- hook: phone -> server ---- */
const Hook: React.FC = () => {
  const t = useT();
  const k = e(t, 0, 0.8), k2 = e(t, 0.5, 0.8);
  const q = ((t * 0.9) % 1);
  return (
    <World keys={driftKeys(0, T(6), 1, 200)}>
      <Floaters chars="?{}/<>" seed={19} count={14} color="#aab0ff" />
      <Plane x={0} y={-200} z={(1 - k) * -600} rx={(1 - k) * 40} ry={-10 + 5 * Math.sin(t * 1.3)} opacity={k}>
        <div style={{ width: 250, height: 430, borderRadius: 44, background: "#17161d", border: `4px solid ${ACC}`, boxShadow: `0 40px 90px rgba(0,0,0,0.6), 0 0 60px ${ACC}33`, padding: 22 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 20 }}>
            {[ACC, C.orange, SCHOOL.education, SCHOOL.professional, SCHOOL.creative, SCHOOL.ai, C.blueLight, SCHOOL.programming, SCHOOL.cs].map((c, i) => <div key={i} style={{ height: 58, borderRadius: 16, background: c, opacity: i === 4 ? 1 : 0.55 }} />)}
          </div>
          <div style={{ marginTop: 26, height: 12, borderRadius: 6, background: "rgba(255,255,255,0.12)" }} /><div style={{ marginTop: 14, height: 12, width: "60%", borderRadius: 6, background: "rgba(255,255,255,0.12)" }} />
        </div>
      </Plane>
      <Plane x={0} y={70} opacity={e(t, 0.8, 0.4)}>
        <svg width={40} height={200} viewBox="0 0 40 200"><line x1={20} y1={0} x2={20} y2={200} stroke={ACC} strokeWidth={5} strokeDasharray="2 14" strokeLinecap="round" /></svg>
      </Plane>
      <Plane x={0} y={-30 + q * 200} z={40} opacity={e(t, 0.8, 0.4) * Math.sin(q * Math.PI)}>
        <div style={{ width: 78, height: 78, borderRadius: 78, background: ACC, color: "#17161d", fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 700, fontSize: 60, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 40px ${ACC}88` }}>?</div>
      </Plane>
      <Plane x={0} y={260} z={(1 - k2) * -500} rx={(1 - k2) * 50} opacity={k2}>
        <div style={{ width: 360 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ height: 78, marginBottom: 10, borderRadius: 16, background: "linear-gradient(160deg,#25242c,#16151b)", border: "2px solid rgba(255,255,255,0.14)", display: "flex", alignItems: "center", padding: "0 24px", gap: 14, boxShadow: "0 20px 40px rgba(0,0,0,0.45)" }}>
              <div style={{ width: 14, height: 14, borderRadius: 14, background: Math.sin(t * 6 + i * 2) > 0 ? GREEN : "#2c5a42" }} />
              <div style={{ flex: 1, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.14)" }} />
              <div style={{ width: 60, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.14)" }} />
            </div>
          ))}
          <div style={{ textAlign: "center", fontFamily: FONT_MONO, fontSize: 30, color: "#9d98a4", marginTop: 6 }}>server</div>
        </div>
      </Plane>
    </World>
  );
};

/* ---- 1: waiter analogy ---- */
const Cutaway: React.FC<{ lt: number; t: number; showLabels?: boolean; waiterX?: number; dim?: number }> = ({ lt, t, showLabels = true, waiterX, dim = 1 }) => {
  const ph = (lt * 0.36) % 1;
  const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * ph);
  const dir = Math.sin(2 * Math.PI * ph) > 0 ? 1 : -1; // 1: heading to kitchen
  const wx = waiterX ?? 270 + 170 * w;
  const bob = Math.abs(Math.sin(lt * 9)) * -6;
  return (
    <svg width={888} height={560} viewBox="0 0 888 560" style={{ overflow: "visible", opacity: dim }}>
      <rect x={0} y={436} width={888} height={8} fill="#3a383d" />
      <Customer x={160} y={216} />
      {/* wall with door gap */}
      <rect x={462} y={40} width={22} height={196} fill="#3a383d" />
      <rect x={462} y={436 - 120} width={22} height={0} fill="#3a383d" />
      <path d="M473 236 V316" stroke="#8c8793" strokeWidth={4} strokeDasharray="8 10" />
      <rect x={440} y={250} width={10} height={186} rx={5} fill={IND} opacity={0.8} transform={`rotate(${dir * 10 * Math.sin(Math.PI * clamp(1 - Math.abs(wx - 440) / 80))} 445 340)`} />
      <rect x={496} y={250} width={10} height={186} rx={5} fill={IND} opacity={0.8} />
      <Kitchen x={700} t={t} />
      <Waiter x={wx} y={226 + bob} carry={dir === 1 ? "slip" : "plate"} flip={dir} />
      {showLabels && (
        <g fontFamily={FONT_MONO} fontSize={34} fontWeight={700} textAnchor="middle">
          <text x={160} y={510} fill={C.cream}>your app</text>
          <text x={wx} y={510} fill={C.orange}>API</text>
          <text x={700} y={510} fill={C.cream}>server</text>
        </g>
      )}
    </svg>
  );
};
const Analogy: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const k = e(lt, 0.1, 0.9);
  return (
    <World keys={[{ t: T(6), x: -40, y: -130, z: -60, ry: 6, rx: 3 }, { t: T(13), x: 40, y: -100, z: 70, ry: -4, rx: 0 }]}>
      <Floaters chars="{}<>/=" seed={2} count={10} color="#aab0ff" />
      <Plane x={0} y={-225} scale={1.04} z={(1 - k) * -600} ry={(1 - k) * 30} opacity={clamp(k * 2)}>
        <Cutaway lt={lt} t={t} showLabels={lt > 0.9} />
      </Plane>
      {[["customer", "your app", ACC], ["waiter", "the API", C.orange], ["kitchen", "the server", C.cream]].map(([a, b, col], i) => {
        const kk = e(lt, 1.0 + i * 0.5, 0.6);
        return (
          <Plane key={a} x={0} y={125 + i * 78} opacity={kk} z={(1 - kk) * -250}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 48, whiteSpace: "nowrap", color: "#9d98a4" }}>
              <span style={{ width: 250, textAlign: "right" }}>{a}</span><span style={{ color: "#5c585b" }}>=</span><span style={{ color: col as string, fontWeight: 800, width: 270 }}>{b}</span>
            </div>
          </Plane>
        );
      })}
      <Plane x={0} y={375} opacity={e(lt, 2.8, 0.6)} z={(1 - e(lt, 2.8, 0.6)) * -250}>
        <div style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 40, color: "#d8d3de", whiteSpace: "nowrap" }}>The customer never enters the kitchen.</div>
      </Plane>
    </World>
  );
};

/* ---- 2: the order is a request ---- */
const Request: React.FC = () => {
  const { lt } = useScene();
  const slip = 1 - smooth(clamp((lt - 0.9) / 0.6));
  const pan = e(lt, 0.9, 0.9);
  const typed = (s: string, a: number, b: number) => s.slice(0, Math.floor(s.length * clamp((lt - a) / (b - a))));
  const cur = Math.floor(lt * 3) % 2 === 0 ? "▌" : " ";
  return (
    <World keys={[{ t: T(13), x: 80, y: -110, z: 40, ry: -6, rx: 3 }, { t: T(21), x: -60, y: -80, z: -80, ry: 7, rx: -1 }]}>
      <Floaters chars="GET/200" seed={3} count={10} color="#aab0ff" />
      <Plane x={0} y={-140} z={(1 - e(lt, 0, 0.7)) * -400 + (1 - slip) * 200} ry={(1 - slip) * 70 + 6} opacity={slip}>
        <div style={{ width: 360, height: 440, background: "#fffdf6", borderRadius: 10, boxShadow: "0 40px 90px rgba(0,0,0,0.55)", padding: "50px 44px", boxSizing: "border-box" }}>
          <div style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 56, color: "#212023" }}>Order</div>
          {[0, 1, 2].map((i) => <div key={i} style={{ marginTop: 34, height: 10, width: [260, 220, 150][i], background: "#cbc7bc", borderRadius: 5 }} />)}
          <div style={{ marginTop: 56, fontFamily: FONT_MONO, fontSize: 40, color: C.orange, fontWeight: 700 }}>1 × todo #1</div>
        </div>
      </Plane>
      <Plane x={0} y={-90} z={(1 - pan) * -500} rx={(1 - pan) * -40} opacity={clamp(pan * 1.5)}>
        <Panel w={888} h={360} title="request" accent={ACC}>
          <div style={{ padding: "36px 40px", fontFamily: FONT_MONO, fontWeight: 600, whiteSpace: "pre", lineHeight: 1.55 }}>
            <div style={{ fontSize: 50, color: C.cream }}><span style={{ color: ACC }}>{typed("GET", 1.3, 1.7)}</span> <span style={{ color: C.orangeSoft }}>{typed("/todos/1", 1.6, 2.2)}</span> <span style={{ color: "#8c8793" }}>{typed("HTTP/1.1", 2.1, 2.6)}</span></div>
            <div style={{ fontSize: 33, color: "#bdb8c4", marginTop: 16 }}><span style={{ color: ACC }}>{typed("Host:", 2.7, 3.0)}</span> {typed("jsonplaceholder.typicode.com", 3.0, 3.9)}{cur}</div>
          </div>
        </Panel>
      </Plane>
      <Plane x={0} y={210} opacity={e(lt, 3.4, 0.6)} z={(1 - e(lt, 3.4, 0.6)) * -250}>
        <Chip text="free public test API" color={IND} size={36} />
      </Plane>
    </World>
  );
};

/* ---- 3: method + path ---- */
const MethodPath: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const a = e(lt, 0.2, 0.8), b = e(lt, 1.2, 0.7), c = e(lt, 2.1, 0.7);
  const ph = clamp((lt - 2.4) / 1.8);
  const x = -300 + 560 * easeInOutCubic(ph);
  return (
    <World keys={[{ t: T(21), x: -60, y: -150, z: 50, ry: 6, rx: 3 }, { t: T(29), x: 60, y: -110, z: -50, ry: -5, rx: -1 }]}>
      <Floaters chars="GET/1" seed={4} count={10} color="#aab0ff" />
      <Plane x={0} y={-270} z={(1 - a) * -500} rx={(1 - a) * 40} opacity={clamp(a * 2)}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 104, whiteSpace: "nowrap", color: C.cream }}><span style={{ color: ACC }}>GET</span> <span style={{ color: C.orangeSoft }}>/todos/1</span></div>
      </Plane>
      <Plane x={-279} y={-135} opacity={b}>
        <div style={{ textAlign: "center", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 44, color: ACC, lineHeight: 1.15, whiteSpace: "nowrap" }}>
          <svg width={30} height={50} viewBox="0 0 30 50"><path d="M15 50 V8 M4 20 L15 6 L26 20" stroke={ACC} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div>what:</div><div style={{ color: C.cream }}>read something</div>
        </div>
      </Plane>
      <Plane x={124} y={-135} opacity={c}>
        <div style={{ textAlign: "center", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 44, color: C.orangeSoft, lineHeight: 1.15, whiteSpace: "nowrap" }}>
          <svg width={30} height={50} viewBox="0 0 30 50"><path d="M15 50 V8 M4 20 L15 6 L26 20" stroke={C.orangeSoft} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div>which:</div><div style={{ color: C.cream }}>item number 1</div>
        </div>
      </Plane>
      <Plane x={0} y={150} opacity={e(lt, 2.0, 0.6)}>
        <div style={{ position: "relative", width: 888, height: 300 }}>
          <svg width={888} height={300} viewBox="0 0 888 300" style={{ position: "absolute", inset: 0 }}>
            <rect x={0} y={190} width={888} height={8} fill="#3a383d" />
            <rect x={80} y={20} width={22} height={170} fill="#3a383d" transform="translate(690 0)" />
            <rect x={760} y={80} width={10} height={116} rx={5} fill={IND} opacity={0.8} />
            <text x={30} y={254} fill="#9d98a4" fontFamily={FONT_MONO} fontSize={30}>app</text>
            <text x={800} y={254} fill="#9d98a4" fontFamily={FONT_MONO} fontSize={30} textAnchor="end">server</text>
            <g transform={`translate(${440 + x} ${110 + Math.abs(Math.sin(t * 9)) * -5}) scale(0.85)`}><Waiter x={0} y={0} carry="slip" flip={1} /></g>
          </svg>
        </div>
      </Plane>
    </World>
  );
};

/* ---- 4: status ---- */
const Status: React.FC = () => {
  const { lt } = useScene();
  const bad = easeInOutCubic(clamp((lt - 2.6) / 0.7));
  const k = e(lt, 0.2, 0.8);
  const pathSwap = lt > 2.5;
  const col = bad > 0.5 ? RED : GREEN;
  return (
    <World keys={[{ t: T(29), x: 90, y: -130, z: 20, ry: -7, rx: 3 }, { t: T(38), x: -70, y: -90, z: 80, ry: 5, rx: -1 }]}>
      <Floaters chars="200404" seed={5} count={10} color="#aab0ff" />
      <Plane x={0} y={-290} opacity={k} z={(1 - k) * -400}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 60, whiteSpace: "nowrap", color: "#9d98a4" }}>
          <span>request</span><span style={{ color: ACC }}>GET</span>
          <span style={{ color: C.orangeSoft, display: "inline-block", transform: `rotateX(${pathSwap ? 0 : 0}deg)` }}>{pathSwap ? "/nope" : "/todos/1"}</span>
        </div>
      </Plane>
      <Plane x={0} y={-90} ry={bad * 0} rx={Math.sin(bad * Math.PI) * 55} z={(1 - k) * -500} opacity={clamp(k * 2)}>
        <div style={{ width: 888, height: 220, borderRadius: 32, background: `${col}22`, border: `4px solid ${col}`, boxShadow: `0 0 80px ${col}44`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: bad > 0.5 ? 58 : 72, color: col, whiteSpace: "nowrap" }}>
          {bad > 0.5 ? "HTTP/1.1 404 Not Found" : "HTTP/1.1 200 OK"}
        </div>
      </Plane>
      <Plane x={0} y={130} opacity={e(lt, 1.1, 0.6)} z={(1 - e(lt, 1.1, 0.6)) * -250}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 76, color: col, letterSpacing: "-0.03em", textAlign: "center", whiteSpace: "nowrap" }}>
          {bad > 0.5 ? <>server can't <span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 500 }}>find that</span></> : <>it <span style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 500 }}>worked</span></>}
        </div>
      </Plane>
      <Plane x={0} y={300} opacity={e(lt, 0.9, 0.6)}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 32, color: "#9d98a4", textAlign: "center", whiteSpace: "nowrap" }}>{bad > 0.5 ? "the status line says how it went" : "the status line comes first"}</div>
      </Plane>
    </World>
  );
};

/* ---- 5: JSON ---- */
const KEYS = [
  { k: '"userId"', v: "1", c: SCHOOL.ai },
  { k: '"id"', v: "1", c: SCHOOL.professional },
  { k: '"title"', v: '"delectus aut autem"', c: SCHOOL.education },
  { k: '"completed"', v: "false", c: SCHOOL.creative },
];
const Json: React.FC = () => {
  const { lt } = useScene();
  const k = e(lt, 0.1, 0.8);
  const ts = KEYS.map((_, i) => 1.0 + i * 0.85);
  const phone = e(lt, 0.4, 0.9);
  const dest = [{ x: -90, y: 130 }, { x: 90, y: 130 }, { x: 0, y: 220 }, { x: -100, y: 220 }];
  return (
    <World keys={[{ t: T(38), x: -80, y: -120, z: 30, ry: 8, rx: 3 }, { t: T(47), x: 70, y: -80, z: -60, ry: -6, rx: -1 }]}>
      <Floaters chars='{}":,' seed={6} count={10} color="#aab0ff" />
      <Plane x={0} y={-300} z={(1 - k) * -500} rx={(1 - k) * -40} opacity={clamp(k * 2)}>
        <Panel w={888} h={420} title="response body" accent={ACC}>
          <div style={{ padding: "24px 36px", fontFamily: FONT_MONO, fontSize: 38, fontWeight: 600, lineHeight: 1.36, color: "#8c8793", whiteSpace: "pre" }}>
            <div>{"{"}</div>
            {KEYS.map((r, i) => {
              const on = clamp((lt - ts[i]) / 0.3) * (1 - clamp((lt - ts[i] - 0.8) / 0.4) * 0.65);
              return (
                <div key={r.k} style={{ marginLeft: 36, marginRight: -8, padding: "0 12px", borderRadius: 10, background: `${r.c}${Math.round(on * 40).toString(16).padStart(2, "0")}`, color: on > 0.3 ? C.cream : "#8c8793" }}>
                  <span style={{ color: r.c }}>{r.k}</span>: {r.v}{i < 3 ? "," : ""}
                </div>
              );
            })}
            <div>{"}"}</div>
          </div>
        </Panel>
      </Plane>
      <Plane x={0} y={195} z={(1 - phone) * -500} ry={(1 - phone) * 40} opacity={phone}>
        <div style={{ width: 380, height: 400, borderRadius: 48, background: "#17161d", border: `4px solid ${ACC}`, boxShadow: "0 40px 90px rgba(0,0,0,0.55)", padding: "28px 28px", boxSizing: "border-box", position: "relative" }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 40, color: C.cream, marginBottom: 20 }}>My to-dos</div>
          <div style={{ height: 230, borderRadius: 22, background: "#22212a", padding: "20px 22px", position: "relative", boxSizing: "border-box" }}>
            <div style={{ opacity: e(lt, ts[3] + 0.5, 0.4), position: "absolute", left: 22, top: 26, width: 46, height: 46, borderRadius: 12, border: `4px solid ${KEYS[3].c}` }} />
            <div style={{ position: "absolute", left: 84, top: 22, right: 18, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 36, lineHeight: 1.12, color: C.cream, opacity: e(lt, ts[2] + 0.5, 0.4) }}>delectus aut autem</div>
            <div style={{ position: "absolute", left: 22, bottom: 20, display: "flex", gap: 12, fontFamily: FONT_MONO, fontSize: 30, fontWeight: 700 }}>
              <span style={{ padding: "4px 14px", borderRadius: 999, background: `${KEYS[1].c}33`, color: KEYS[1].c, opacity: e(lt, ts[1] + 0.5, 0.4) }}>#1</span>
              <span style={{ padding: "4px 14px", borderRadius: 999, background: `${KEYS[0].c}33`, color: KEYS[0].c, opacity: e(lt, ts[0] + 0.5, 0.4) }}>user 1</span>
            </div>
          </div>
        </div>
      </Plane>
      {KEYS.map((r, i) => {
        const p = clamp((lt - ts[i] - 0.1) / 0.7);
        if (p <= 0 || p >= 1) return null;
        const sx = 250, sy = -345 + i * 52, ex = [-30, -115, 20, -117][i], ey = [275, 275, 125, 132][i];
        const q = easeInOutCubic(p);
        return (
          <Plane key={i} x={sx + (ex - sx) * q} y={sy + (ey - sy) * q - Math.sin(q * Math.PI) * 60} z={60} opacity={Math.sin(q * Math.PI) * 1.3}>
            <div style={{ width: 28, height: 28, borderRadius: 28, background: r.c, boxShadow: `0 0 36px 10px ${r.c}88` }} />
          </Plane>
        );
      })}
      {void dest}
    </World>
  );
};

/* ---- payoff ---- */
const Contract: React.FC = () => {
  const { lt } = useScene();
  const a = e(lt, 0.2, 0.9), b = e(lt, 0.6, 0.9), c = e(lt, 1.3, 0.8);
  return (
    <World keys={[{ t: T(47), x: 0, y: -90, z: 60, ry: 22, rx: 3 }, { t: T(53), x: 0, y: -80, z: 0, ry: -4, rx: 0 }, { t: T(58), x: 0, y: -70, z: 140, ry: -20, rx: -2 }]}>
      <Floaters chars="{}200GET" seed={7} count={12} color="#aab0ff" />
      <Plane x={-235} y={-60} ry={26} z={(1 - a) * -600} opacity={a}>
        <div style={{ width: 360, height: 390, borderRadius: 28, background: "linear-gradient(160deg,#25242c,#15141a)", border: `3px solid ${ACC}`, boxShadow: `0 40px 80px rgba(0,0,0,0.5)`, padding: 30, boxSizing: "border-box" }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 30, color: ACC, letterSpacing: "0.1em", marginBottom: 16 }}>REQUEST</div>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: C.cream, lineHeight: 1.3 }}>GET<br /><span style={{ color: C.orangeSoft }}>/todos/1</span></div>
          <div style={{ marginTop: 26, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 34, color: "#bdb8c4" }}>agreed format</div>
        </div>
      </Plane>
      <Plane x={235} y={-60} ry={-26} z={(1 - b) * -600} opacity={b}>
        <div style={{ width: 360, height: 390, borderRadius: 28, background: "linear-gradient(160deg,#25242c,#15141a)", border: `3px solid ${GREEN}`, boxShadow: `0 40px 80px rgba(0,0,0,0.5)`, padding: 30, boxSizing: "border-box" }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 30, color: GREEN, letterSpacing: "0.1em", marginBottom: 16 }}>RESPONSE</div>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 40, color: C.cream, lineHeight: 1.3 }}>200 OK<br /><span style={{ color: GREEN, fontSize: 34 }}>+ JSON</span></div>
          <div style={{ marginTop: 26, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 34, color: "#bdb8c4" }}>predictable</div>
        </div>
      </Plane>
      <Plane x={0} y={-60} z={60} opacity={c} scale={0.5 + 0.5 * easeOutBack(clamp((lt - 1.3) / 0.8), 1.4)}>
        <div style={{ width: 110, height: 110, borderRadius: 110, background: C.orange, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 60px ${C.orange}77` }}>
          <svg width={70} height={70} viewBox="0 0 70 70"><path d="M14 36 L30 52 L58 18" stroke="#17161d" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </Plane>
      <Plane x={0} y={260} opacity={e(lt, 0.9, 0.6)}>
        <svg width={700} height={90} viewBox="0 0 700 90"><path d="M20 30 H640 M600 10 L640 30 L600 50 M680 66 H60 M100 46 L60 66 L100 86" stroke="#8c8793" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 14" /></svg>
      </Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={T(6)} enter={0}>
      <Hook />
      <Kinetic text={"What does an app\nactually ask\na *server?*"} at={0} out={T(6) - 0.5} size={84} style={head} accent={IND} />
    </Scene>
    <Scene a={T(6)} b={T(13)}>
      <Kinetic text={"An API is\nthe *waiter.*"} at={T(6) + 0.2} out={T(13) - 0.5} size={92} style={head} accent={IND} />
      <Analogy />
    </Scene>
    <Scene a={T(13)} b={T(21)}>
      <Kinetic text={"The order is\na *request.*"} at={T(13) + 0.2} out={T(21) - 0.5} size={92} style={head} accent={IND} />
      <Request />
    </Scene>
    <Scene a={T(21)} b={T(29)}>
      <Kinetic text={"*What* and *which.*"} at={T(21) + 0.2} out={T(29) - 0.5} size={92} style={head} accent={IND} />
      <MethodPath />
    </Scene>
    <Scene a={T(29)} b={T(38)}>
      <Kinetic text={"The reply starts\nwith a *status.*"} at={T(29) + 0.2} out={T(38) - 0.5} size={86} style={head} accent={IND} />
      <Status />
    </Scene>
    <Scene a={T(38)} b={T(47)}>
      <Kinetic text={"The data comes\nback as *JSON.*"} at={T(38) + 0.2} out={T(47) - 0.5} size={86} style={head} accent={IND} />
      <Json />
    </Scene>
    <Scene a={T(47)} b={T(58)}>
      <Kinetic text={"An API is\na *contract.*"} at={T(47) + 0.2} out={T(47) + 3.2} size={92} style={head} accent={IND} />
      <Kinetic text={"Agreed request in.\n*Predictable* reply out."} at={T(47) + 3.5} out={T(58) - 0.5} size={78} style={head} accent={IND} />
      <Contract />
    </Scene>
    <Scene a={T(58)} b={36} exit={0.01}>
      <EndCard at={T(58) + 0.2} tagline={"Build. Learn. *Innovate.*"} />
    </Scene>
  </VideoFrame>
);
