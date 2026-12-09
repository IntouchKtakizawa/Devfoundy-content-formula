import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, FONT_SERIF, SAFE, clamp, lerp, easeOutExpo, easeInOutCubic, easeOutBack, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, BASE_Y, type CamKey } from "../kit/Camera";
import { Kinetic, Fade, Label } from "../kit/Text";
import { Chip, useTyped, bobY } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import { Beam3D } from "./d01-What-Is-DevFoundy.parts";
import meta from "./d05-Visit-A-Website.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const TEAL = SCHOOL.education;
const e = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));
const PRESERVE: React.CSSProperties = { transformStyle: "preserve-3d" };
const head = (top = SAFE.top - 20): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top });
const mono = (size: number, color: string, w = 700): React.CSSProperties => ({ fontFamily: FONT_MONO, fontWeight: w, fontSize: size, color, whiteSpace: "nowrap" });
const A: [number, number, number] = [0, 45, 0]; // browser top
const B: [number, number, number] = [0, -215, -300]; // server bottom
const pos = (u: number): [number, number, number] => [lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)];
const step = (n: number, label: string, at: number, out: number) => (
  <div style={{ ...head(SAFE.top - 78), display: "flex", justifyContent: "center" }}><Label text={`${n} / 6 · ${label}`} at={at} out={out} size={30} /></div>
);

/* ---------- actors ---------- */
const BrowserIcon: React.FC<{ url?: string; glow?: number; page?: number }> = ({ url = "example.com", glow = 0, page = 0 }) => (
  <div style={{ width: 400, height: 250, borderRadius: 26, background: "linear-gradient(160deg,#201f27,#15141b)", border: `2px solid ${TEAL}${glow > 0.5 ? "" : "66"}`, boxShadow: `0 30px 70px rgba(0,0,0,0.5), 0 0 ${glow * 50}px ${TEAL}88`, overflow: "hidden" }}>
    <div style={{ height: 62, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
      <span style={{ width: 12, height: 12, borderRadius: 12, background: C.orange }} /><span style={{ width: 12, height: 12, borderRadius: 12, background: "#3a383d" }} /><span style={{ width: 12, height: 12, borderRadius: 12, background: "#3a383d" }} />
      <div style={{ marginLeft: 8, flex: 1, height: 36, borderRadius: 18, background: "rgba(255,255,255,0.07)", ...mono(24, "#d8d3de", 600), lineHeight: "36px", paddingLeft: 16 }}>{url}</div>
    </div>
    <div style={{ padding: 22, opacity: 0.35 + page * 0.65 }}>
      <div style={{ height: 26, width: "55%", borderRadius: 8, background: page > 0.5 ? TEAL : "rgba(255,255,255,0.18)" }} />
      <div style={{ height: 16, width: "90%", borderRadius: 8, background: "rgba(255,255,255,0.12)", marginTop: 18 }} />
      <div style={{ height: 16, width: "70%", borderRadius: 8, background: "rgba(255,255,255,0.12)", marginTop: 12 }} />
    </div>
  </div>
);
const ServerIcon: React.FC<{ glow?: number }> = ({ glow = 0 }) => (
  <div style={{ width: 320, display: "flex", flexDirection: "column", gap: 10 }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ height: 62, borderRadius: 14, background: "linear-gradient(160deg,#26252d,#17161c)", border: `2px solid ${glow > 0.4 ? TEAL : "rgba(192,187,255,0.28)"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 22px", boxShadow: glow > 0.4 ? `0 0 ${30 * glow}px ${TEAL}66` : undefined }}>
        <div style={{ display: "flex", gap: 8 }}>{[0, 1, 2].map((j) => <span key={j} style={{ width: 12, height: 12, borderRadius: 12, background: j <= i && glow > 0.2 ? TEAL : "#3a383d" }} />)}</div>
        <div style={{ width: 90, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.14)" }} />
      </div>
    ))}
  </div>
);
const Pill: React.FC<{ text: string; u: number; color?: string; o?: number; dx?: number; size?: number }> = ({ text, u, color = C.orange, o = 1, dx = 0, size = 48 }) => {
  const p = pos(u);
  return (
    <Plane x={p[0] + dx} y={p[1]} z={p[2] + 40} opacity={o}>
      <div style={{ padding: "10px 26px", borderRadius: 999, background: color, color: "#16151a", ...mono(size, "#16151a", 800), boxShadow: `0 0 40px ${color}99` }}>{text}</div>
    </Plane>
  );
};
const Padlock: React.FC<{ closed: number }> = ({ closed }) => (
  <svg width={150} height={180} viewBox="0 0 100 120" style={{ overflow: "visible" }}>
    <path d={`M28 52 V34 A22 22 0 0 1 72 34 V${52 - (1 - closed) * 14}`} fill="none" stroke={C.cream} strokeWidth={9} strokeLinecap="round" transform={`translate(0 ${-(1 - closed) * 14})`} />
    <rect x={14} y={52} width={72} height={58} rx={12} fill={closed > 0.9 ? TEAL : "#6f6a78"} />
    <circle cx={50} cy={80} r={7} fill="#16151a" />
  </svg>
);

const Journey: React.FC = () => {
  const t = useT();
  // link state
  const draw = clamp((t - 8.4) / 1.0);
  const solid = e(t, 13.0, 0.6);
  const secure = e(t, 17.3, 0.6);
  const srvGlow = (t > 9.9 && t < 10.7) || (t > 15.9 && t < 16.7) || (t > 20.7 && t < 22.0) || (t > 25.0 && t < 28.6) ? 1 : 0.2;
  const keys: CamKey[] = [
    { t: 8, x: -210, y: BASE_Y + 20, z: 140, ry: -16, rx: 3 },
    { t: 12, x: 40, y: BASE_Y, z: -40, ry: 6, rx: 0 },
    { t: 16, x: 190, y: BASE_Y - 20, z: -170, ry: 18, rx: -2 },
    { t: 20, x: 10, y: BASE_Y, z: -60, ry: -6, rx: 1 },
    { t: 25, x: -170, y: BASE_Y + 10, z: -140, ry: -18, rx: 3 },
    { t: 31, x: 0, y: BASE_Y, z: 40, ry: 4, rx: 0 },
  ];
  const lineCol = secure > 0.5 ? TEAL : "#8e92ff";
  const pk = (a: number, b: number) => clamp((t - a) / (b - a));
  const ud = (a: number, b: number) => easeInOutCubic(pk(a, b));
  const card = (text: string, u: number, o: number, c: string) => {
    const p = pos(u);
    return (
      <Plane x={p[0]} y={p[1]} z={p[2] + 40} opacity={o} ry={-10}>
        <div style={{ padding: "18px 28px", borderRadius: 20, background: "#f7f2e4", color: "#17161b", border: `3px solid ${c}`, boxShadow: `0 20px 50px rgba(0,0,0,0.5)`, ...mono(42, "#17161b", 700), whiteSpace: "pre", lineHeight: 1.35 }}>{text}</div>
      </Plane>
    );
  };
  // packets
  const N = 8;
  const slots = Array.from({ length: N }, (_, i) => ({ x: (i - (N - 1) / 2) * 98 }));
  return (
    <World keys={keys}>
      <Floaters chars="01./:" seed={51} count={14} color={TEAL} />
      <Plane x={0} y={-380} z={-300} scale={1.5}><ServerIcon glow={srvGlow} /></Plane>
      <Plane x={0} y={210} z={0} scale={1.35}><BrowserIcon glow={t > 24.8 ? 1 : 0.2} page={clamp((t - 28.5) / 1)} /></Plane>
      {/* link */}
      {draw > 0 && (
        <>
          <Beam3D a={A} b={B} p={draw} color={lineCol} width={solid < 0.5 ? 4 : 8} o={solid < 0.5 ? 0.45 : 0.9} />
          {solid < 0.5 && [0.2, 0.4, 0.6, 0.8].map((q) => <Plane key={q} x={pos(q * draw)[0]} y={pos(q * draw)[1]} z={pos(q * draw)[2]} opacity={0.0}><div /></Plane>)}
        </>
      )}
      {/* TCP */}
      {t > 9.0 && t < 10.6 && <Pill text="SYN" u={ud(9.0, 10.0)} color={C.orange} o={t < 10.2 ? 1 : 1 - pk(10.2, 10.6)} />}
      {t > 10.5 && t < 12.1 && <Pill text="SYN-ACK" u={1 - ud(10.5, 11.5)} color={C.orangeSoft} o={t < 11.7 ? 1 : 1 - pk(11.7, 12.1)} />}
      {t > 12.0 && t < 13.6 && <Pill text="ACK" u={ud(12.0, 13.0)} color={TEAL} o={t < 13.2 ? 1 : 1 - pk(13.2, 13.6)} />}
      {/* TLS */}
      {t > 15.0 && t < 17.2 && <Pill text="keys" u={t < 16.0 ? ud(15.0, 16.0) : 1 - ud(16.0, 17.0)} color={C.blueLight} />}
      {t > 14.6 && t < 19 && (
        <Plane x={t > 17 ? 0 : 0} y={pos(0.5)[1]} z={pos(0.5)[2] + 30} opacity={e(t, 17.0, 0.5)} scale={1.1 + 0.5 * easeOutBack(clamp((t - 17.0) / 0.7), 1.6)}>
          <Padlock closed={e(t, 17.2, 0.5)} />
        </Plane>
      )}
      <Plane x={300} y={pos(0.5)[1] + 20} z={pos(0.5)[2]} opacity={e(t, 15.2, 0.6) * (1 - pk(18.6, 19))}>
        <div style={mono(40, "#d8d3de", 700)}>TLS 1.3:<br />1 round trip</div>
      </Plane>
      {/* HTTP */}
      {t > 19.6 && t < 22.2 && card("GET / HTTP/2\nHost: example.com", ud(19.6, 20.8), t < 21.2 ? 1 : 1 - pk(21.2, 21.8), C.orange)}
      {t > 21.6 && t < 24.6 && card("200 OK", 1 - ud(22.2, 23.4), t < 24.0 ? 1 : 1 - pk(24.0, 24.6), TEAL)}
      {/* packets */}
      {Array.from({ length: N }, (_, i) => {
        const a = 25.6 + i * 0.42, b = a + 0.8;
        const u = 1 - ud(a, b);
        const arrived = t >= b;
        const sl = slots[i];
        if (t < a) return null;
        if (!arrived) {
          const p = pos(u);
          return <Plane key={i} x={p[0]} y={p[1]} z={p[2] + 40}><div style={{ width: 70, height: 50, borderRadius: 10, background: i < 3 ? C.orange : TEAL, boxShadow: `0 0 26px ${i < 3 ? C.orange : TEAL}99`, ...mono(30, "#16151a", 800), textAlign: "center", lineHeight: "50px" }}>{i + 1}</div></Plane>;
        }
        return <Plane key={i} x={sl.x} y={-25} z={20}><div style={{ width: 76, height: 56, borderRadius: 12, background: i < 3 ? C.orange : TEAL, ...mono(32, "#16151a", 800), textAlign: "center", lineHeight: "56px", boxShadow: "0 12px 24px rgba(0,0,0,0.4)" }}>{i + 1}</div></Plane>;
      })}
      {t > 28.2 && (
        <Plane x={-(98 * 3.5) + 98 * 1} y={-95} z={20} opacity={e(t, 28.2, 0.5)}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{ width: 98 * 3 - 20, borderTop: `4px solid ${C.orangeSoft}`, borderLeft: `4px solid ${C.orangeSoft}`, borderRight: `4px solid ${C.orangeSoft}`, height: 18 }} />
            <div style={mono(30, C.orangeSoft, 700)}>first chunk ~14 KB</div>
          </div>
        </Plane>
      )}
    </World>
  );
};

const Hook: React.FC = () => {
  const t = useT();
  const url = useTyped("example.com", 0.6, 1.8);
  const k = e(t, 0.0, 0.9);
  const keys: CamKey[] = [
    { t: 0, x: 120, y: BASE_Y + 20, z: 160, ry: 24, rx: 4 },
    { t: 3, x: -60, y: BASE_Y, z: -80, ry: -8, rx: 0 },
  ];
  const ring = (i: number) => clamp(((t * 0.55 + i * 0.34) % 1));
  return (
    <World keys={keys}>
      <Floaters chars="01./:" seed={52} count={16} color={TEAL} />
      <Plane x={0} y={110} z={(1 - k) * -500 + 60} ry={(1 - k) * -30} opacity={smooth(clamp(k * 2))} scale={1.45}><BrowserIcon url={url + (t < 1.8 && Math.floor(t * 3) % 2 === 0 ? "|" : "")} /></Plane>
      {[0, 1, 2].map((i) => (
        <Plane key={i} x={0} y={110} z={-60 - i * 60} rx={70} opacity={(1 - ring(i)) * 0.5 * e(t, 1.9, 0.3)} scale={1 + ring(i) * 3}>
          <div style={{ width: 400, height: 400, borderRadius: "50%", border: `3px solid ${TEAL}` }} />
        </Plane>
      ))}
    </World>
  );
};

const Dns: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const flip = easeInOutCubic(clamp((lt - 1.3) / 1.1));
  const ip = e(lt, 3.0, 0.6);
  const url = "example.com";
  const names = ["a-shop.example", "blog.example", "example.com", "school.example"];
  const keys: CamKey[] = [
    { t: 3, x: -180, y: BASE_Y + 30, z: 60, ry: -18, rx: 4 },
    { t: 5.5, x: 20, y: BASE_Y, z: -100, ry: 2, rx: 0 },
    { t: 8, x: 140, y: BASE_Y - 20, z: -160, ry: 14, rx: -2 },
  ];
  const page = (rows: string[], hi: number, key: string) => (
    <div key={key} style={{ position: "absolute", inset: 0, background: "#f7f2e4", borderRadius: "10px 24px 24px 10px", padding: "34px 40px", boxSizing: "border-box", backfaceVisibility: "hidden" }}>
      {rows.map((r, i) => (
        <div key={r} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 74, borderBottom: "2px solid #cbc7bc", ...mono(34, i === hi ? C.orange : "#3a383d", i === hi ? 800 : 600) }}>
          <span>{r}</span>
          <span>{i === hi && key === "b" ? <span style={{ opacity: ip, color: "#17161b", background: TEAL, padding: "4px 14px", borderRadius: 10 }}>203.0.113.42</span> : <span style={{ color: "#bdb8ad" }}>••••••••</span>}</span>
        </div>
      ))}
    </div>
  );
  return (
    <World keys={keys}>
      <Floaters chars="01./:" seed={53} count={12} color={TEAL} />
      <Plane x={0} y={-80} z={(1 - e(lt, 0.1, 0.8)) * -300} opacity={e(lt, 0.1, 0.6)}>
        <div style={{ width: 720, height: 90, borderRadius: 45, background: "rgba(255,255,255,0.08)", border: `2px solid ${TEAL}88`, ...mono(46, C.cream, 700), lineHeight: "86px", paddingLeft: 40, boxSizing: "border-box" }}>{url}</div>
      </Plane>
      <Plane x={0} y={250} z={(1 - e(lt, 0.4, 0.9)) * -400} ry={(1 - e(lt, 0.4, 0.9)) * 30} opacity={e(lt, 0.4, 0.6)} style={PRESERVE} w={760} h={400}>
        <div style={{ position: "relative", width: 760, height: 400, ...PRESERVE }}>
          <div style={{ position: "absolute", inset: 0 }}>{page(["old-news.example", "blog.example", url, "school.example"], 2, "b")}</div>
          <div style={{ position: "absolute", inset: 0, transformOrigin: "0% 50%", transform: `rotateY(${-flip * 170}deg)`, ...PRESERVE, opacity: 1 - clamp((flip - 0.9) / 0.1) }}>{page(names, 9, "a")}</div>
        </div>
      </Plane>
      <Plane x={0} y={510} opacity={e(lt, 3.4, 0.5)}><Chip text="placeholder address" color="#9d98a4" size={30} /></Plane>
      {t < 0 && null}
    </World>
  );
};

const Build: React.FC = () => {
  const { lt } = useScene();
  const tree = (c: string) => (
    <svg width={200} height={130} viewBox="0 0 200 130">
      <g stroke={c} strokeWidth={4} fill="none"><path d="M100 18 L50 62 M100 18 L150 62 M50 62 L26 112 M50 62 L74 112 M150 62 L150 112" /></g>
      {[[100, 18], [50, 62], [150, 62], [26, 112], [74, 112], [150, 112]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} fill={c} />)}
    </svg>
  );
  const box = (k: number, label: string, c: string, w = 330) => (
    <div style={{ width: w, padding: "14px 18px", borderRadius: 22, background: "linear-gradient(160deg,#201f27,#15141b)", border: `2px solid ${c}`, textAlign: "center", opacity: k }}>
      <div style={mono(36, c, 800)}>{label}</div>
      {tree(c)}
    </div>
  );
  const k1 = e(lt, 0.3, 0.8), k2 = e(lt, 0.9, 0.8), k3 = e(lt, 1.8, 0.8), k4 = e(lt, 2.8, 0.8), k5 = e(lt, 3.7, 0.8);
  const keys: CamKey[] = [
    { t: 31, x: -120, y: BASE_Y + 40, z: 60, ry: -16, rx: 3 },
    { t: 33.5, x: 40, y: BASE_Y + 20, z: -120, ry: 4, rx: -1 },
    { t: 36, x: 120, y: BASE_Y + 20, z: -60, ry: 10, rx: 0 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="</>{}" seed={54} count={12} color={TEAL} />
      <Plane x={-210} y={-270} z={(1 - k1) * -500} opacity={smooth(clamp(k1 * 2))}><div style={{ textAlign: "center" }}><div style={mono(34, C.orangeSoft, 700)}>HTML →</div>{box(1, "DOM", C.orange, 330)}</div></Plane>
      <Plane x={210} y={-270} z={(1 - k2) * -500} opacity={smooth(clamp(k2 * 2))}><div style={{ textAlign: "center" }}><div style={mono(34, C.blueLight, 700)}>CSS →</div>{box(1, "CSSOM", C.blueLight, 330)}</div></Plane>
      <Plane x={0} y={-10} z={(1 - k3) * -400} opacity={smooth(clamp(k3 * 2))}>
        <div style={{ padding: "16px 40px", borderRadius: 999, background: TEAL, ...mono(42, "#16151a", 800), boxShadow: `0 0 50px ${TEAL}88` }}>render tree</div>
      </Plane>
      <Plane x={0} y={120} z={(1 - k4) * -300} opacity={smooth(clamp(k4 * 2))}>
        <div style={{ display: "grid", gridTemplateColumns: "180px 120px 120px", gap: 12 }}>
          {[["#3a383d", 80, "span 3"], ["#3a383d", 110, ""], ["#3a383d", 110, "span 2"]].map(([c, h, sp], i) => <div key={i} style={{ height: h as number, gridColumn: sp as string, border: `3px dashed ${TEAL}`, borderRadius: 12, background: "rgba(127,209,185,0.08)" }} />)}
        </div>
        <div style={{ ...mono(32, TEAL, 700), textAlign: "center", marginTop: 12 }}>layout</div>
      </Plane>
      <Plane x={0} y={340} z={0} opacity={k5} scale={0.62 * (0.4 + 0.6 * easeOutBack(clamp((lt - 3.7) / 0.8), 1.6))}>
        <BrowserIcon url="example.com" glow={1} page={1} />
      </Plane>
      <Plane x={330} y={340} opacity={k5}><div style={mono(34, TEAL, 800)}>paint</div></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M} brandUntil={0.1}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"What happens when you\nvisit a *website?*"} at={0.15} out={2.9} size={90} accent={TEAL} style={head(SAFE.top - 30)} />
    </Scene>
    <Scene a={3} b={8}>
      {step(1, "DNS", 3.2, 7.6)}
      <Kinetic text={"Name → *address*"} at={3.2} out={7.6} size={96} accent={TEAL} style={head()} />
      <Dns />
    </Scene>
    <Scene a={8} b={31} enter={0.5} exit={0.4}>
      <Journey />
      {step(2, "TCP", 8.2, 13.7)}
      <Kinetic text={"TCP: *handshake*"} at={8.2} out={13.7} size={96} accent={TEAL} style={head()} />
      <Fade at={9.2} out={13.6} style={{ position: "absolute", left: 0, right: 0, top: 400, textAlign: "center", ...mono(36, "#d8d3de", 600) }}>SYN, SYN-ACK, ACK</Fade>
      {step(3, "TLS", 14.2, 18.7)}
      <Kinetic text={"TLS: agree on *keys*"} at={14.2} out={18.7} size={90} accent={TEAL} style={head()} />
      {step(4, "HTTP", 19.2, 24.7)}
      <Kinetic text={"HTTP: ask for the *page*"} at={19.2} out={24.7} size={84} accent={TEAL} style={head()} />
      {step(5, "PACKETS", 25.2, 30.7)}
      <Kinetic text={"Files arrive in *packets*"} at={25.2} out={30.7} size={84} accent={TEAL} style={head()} />
    </Scene>
    <Scene a={31} b={36}>
      {step(6, "RENDER", 31.2, 34.0)}
      <Kinetic text={"The browser\nbuilds the *page*"} at={31.2} out={34.0} size={90} accent={TEAL} style={head(SAFE.top - 30)} />
      <Kinetic text={"A page is a\n*conversation.*"} at={34.2} out={35.8} size={90} accent={TEAL} style={head(SAFE.top - 30)} />
      <Build />
    </Scene>
    <Scene a={36} b={40} exit={0.01}>
      <EndCard at={36.1} tagline={"Next: *HTML and CSS Foundations*"} url />
    </Scene>
  </VideoFrame>
);
