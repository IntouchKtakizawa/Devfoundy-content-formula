import React from "react";
import { C, SCHOOL, FONT_MONO, FONT_SANS, SAFE, clamp, smooth, easeInOutCubic } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, sampleCam, BASE_Y, type CamKey } from "../kit/Camera";
import { Kinetic, Fade } from "../kit/Text";
import { Panel, Chip, useTyped, bobY } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import { Tag, Box, Rack, Cloud3D, mix, ez } from "./d27-How-Cloud-Computing-Works.parts";
import meta from "./d27-How-Cloud-Computing-Works.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const BLUE = SCHOOL.cs;
const SLICE = [SCHOOL.ai, SCHOOL.programming, SCHOOL.cs, SCHOOL.creative];
const HEAD = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;

/** Data-centre aisle: two rows of racks facing each other. Camera dolly is driven by the same keys as the World. */
const Aisle: React.FC<{ keys: CamKey[]; dim?: number }> = ({ keys, dim = 1 }) => {
  const t = useT();
  const cz = sampleCam(keys, t, "z");
  const items: React.ReactNode[] = [];
  for (let i = -3; i <= 17; i++) {
    const z = -250 * i;
    const rel = z - cz;
    const o = clamp((rel + 4900) / 1800) * (1 - clamp((rel - 450) / 450)) * dim;
    if (o < 0.01) continue;
    [-1, 1].forEach((s) => {
      const accent = s < 0 ? BLUE : SCHOOL.education;
      items.push(
        <Plane key={`${i}${s}`} x={s * 372} y={-20} z={z} ry={-s * 58} opacity={o}>
          <Rack t={t} seed={i * 2 + (s < 0 ? 0 : 1) + 20} led={accent} />
        </Plane>,
      );
    });
    items.push(
      <Plane key={`c${i}`} x={0} y={-440} z={z} rx={90} opacity={o * 0.8 * (1 - clamp((rel + 1000) / 500))}>
        <div style={{ width: 260, height: 40, borderRadius: 20, background: "#f7f2e4", boxShadow: "0 0 50px rgba(143,183,239,0.8)" }} />
      </Plane>,
    );
  }
  return <>{items}</>;
};

const Hook: React.FC = () => {
  const t = useT();
  const keys: CamKey[] = [
    { t: 0, z: 900, y: BASE_Y, x: -40, ry: 4 },
    { t: 1.5, z: 650, y: BASE_Y - 10, x: 0, ry: 0 },
    { t: 3, z: 350, y: BASE_Y, x: 40, ry: -4 },
  ];
  const k = ez(t, 0.1, 0.9);
  const shatter = smooth(clamp((t - 2.2) / 0.8));
  return (
    <World keys={keys}>
      <Aisle keys={keys} dim={0.55} />
      <Floaters chars="{}<>/01" seed={27} count={10} color="#8fb7ef" zMax={-500} />
      <Plane x={0} y={150 + bobY(t, 3, 14)} z={80 + shatter * 520} ry={34 * Math.sin(t * 1.1) - 12} rx={-8} opacity={k * (1 - shatter)} scale={0.5 + 0.5 * k + shatter * 0.4} style={{ transformStyle: "preserve-3d" }}>
        <Cloud3D size={1.55} />
      </Plane>
    </World>
  );
};

const Servers: React.FC = () => {
  const keys: CamKey[] = [
    { t: 3, z: 760, y: BASE_Y, x: -50, ry: 5, rz: 0.8 },
    { t: 4.2, z: 450, y: BASE_Y, x: -10, ry: 2, rz: 0.3 },
    { t: 6.8, z: -1250, y: BASE_Y - 10, x: 30, ry: -2, rz: -0.4 },
    { t: 8, z: -1550, y: BASE_Y, x: 40, ry: -4, rz: -0.8 },
  ];
  return (
    <World keys={keys} perspective={1400}>
      <Aisle keys={keys} />
    </World>
  );
};

const CUST = [SCHOOL.ai, SCHOOL.programming, SCHOOL.creative, SCHOOL.professional];
const Pool: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const keys: CamKey[] = [
    { t: 8, x: -300, z: 120, y: BASE_Y, ry: -22 },
    { t: 10.5, x: 0, z: -20, y: BASE_Y - 10, ry: 0 },
    { t: 13, x: 300, z: 140, y: BASE_Y, ry: 22 },
  ];
  return (
    <>
    <World keys={keys}>
      <Floaters chars="ABCD" seed={9} count={10} color="#c0bbff" />
      {[-1, 0, 1].map((r, ri) => (
        <Plane key={r} x={r * 372} y={-70} z={-Math.abs(r) * 80 - 20} ry={-r * 12} opacity={smooth(clamp(lt / 0.5))}>
          <Rack w={340} h={640} t={t} seed={ri + 3} units={9} cols={Array.from({ length: 9 }, (_, i) => (lt > 1.0 + (i + ri * 2.5) * 0.12 ? CUST[(i * 3 + ri * 2 + (i >> 1)) % 4] : null))} />
        </Plane>
      ))}
    </World>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1335, display: "flex", justifyContent: "center", gap: 16, opacity: ez(lt, 3.0), zIndex: 5 }}>
        <div style={{ display: "flex", gap: 16 }}>
          {CUST.map((c, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 22px", borderRadius: 999, border: `1.5px solid ${c}`, background: `${c}22`, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 30, color: c }}>
              <span style={{ width: 14, height: 14, borderRadius: 14, background: c }} />
              {String.fromCharCode(65 + i)}
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

const Slices: React.FC = () => {
  const { lt } = useScene();
  const k = ez(lt, 0.4, 0.8);
  const split = easeInOutCubic(clamp((lt - 1.5) / 1.3));
  const col = easeInOutCubic(clamp((lt - 2.1) / 1.0));
  const keys: CamKey[] = [
    { t: 13, x: -60, y: BASE_Y, z: 100, ry: -4, rx: 4 },
    { t: 15.5, x: 40, y: BASE_Y - 20, z: -80, ry: 2, rx: 0 },
    { t: 18, x: 70, y: BASE_Y, z: 120, ry: 5, rx: -3 },
  ];
  const gap = split * 44;
  return (
    <World keys={keys}>
      <Floaters chars="01" seed={11} count={10} color="#8fb7ef" />
      <Plane x={-40} y={-50} z={(1 - k) * -500} ry={-26 + split * 14 + 6 * Math.sin(lt * 0.8)} rx={-16} opacity={smooth(clamp(k * 2))} style={{ transformStyle: "preserve-3d" }}>
        {[0, 1, 2, 3].map((j) => {
          const y = (j - 1.5) * (74 + gap);
          return (
            <div key={j} style={{ position: "absolute", left: 0, top: 0, transform: `translate3d(0, ${y}px, ${(j - 1.5) * split * 24}px)`, transformStyle: "preserve-3d" }}>
              <Box w={560} h={74} d={330} color={mix("#26252e", SLICE[j], col * 0.28)} top={mix("#33323c", SLICE[j], col * 0.7)} edge={mix("#4b4954", SLICE[j], col)} front={
                <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 24px", gap: 16 }}>
                  <div style={{ flex: 1, height: 10, borderRadius: 5, background: mix("#4b4954", SLICE[j], col) }} />
                  <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 26, color: mix("#8c8793", SLICE[j], col) }}>{col > 0.5 ? `VM ${j + 1}` : "SERVER"}</span>
                </div>
              } />
            </div>
          );
        })}
      </Plane>
      <Plane x={0} y={-370} opacity={ez(lt, 0.9)}>
        <Chip text={lt < 2.6 ? "1 physical server" : "4 virtual slices"} color={lt < 2.6 ? "#c2bdc4" : C.orangeSoft} size={36} />
      </Plane>
    </World>
  );
};

/** Demand curve 0..1 over u in 0..1 */
const demand = (u: number) => 0.16 + 0.8 * Math.exp(-Math.pow((u - 0.48) / 0.2, 2)) + 0.03 * Math.sin(u * 40);

const Scale: React.FC = () => {
  const { lt } = useScene();
  const u = clamp((lt - 0.7) / 3.7);
  const W0 = 820, H0 = 300;
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const uu = (i / 80) * u;
    pts.push(`${(i / 80) * u * W0},${H0 - demand(uu) * (H0 - 20)}`);
  }
  const d = demand(u);
  const active = Math.max(1, Math.ceil(d * 8 - 0.15));
  const keys: CamKey[] = [
    { t: 18, x: 40, y: BASE_Y, z: 140, ry: 6, rx: 3 },
    { t: 20.5, x: 0, y: BASE_Y - 15, z: -30, ry: 0, rx: 0 },
    { t: 23, x: -40, y: BASE_Y, z: 130, ry: -6, rx: -2 },
  ];
  return (
    <World keys={keys}>
      <Floaters chars="↑↓" seed={13} count={8} color="#8fb7ef" />
      <Plane x={0} y={-150} z={(1 - ez(lt, 0.2, 0.9)) * -400} ry={-6} opacity={ez(lt, 0.2, 0.6)}>
        <Panel w={900} h={500} title="TRAFFIC" accent={BLUE}>
          <div style={{ position: "absolute", right: 28, top: 14, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 32, color: C.orangeSoft }}>{active} slices</div>
          <svg width={W0} height={H0} viewBox={`0 0 ${W0} ${H0}`} style={{ position: "absolute", left: 40, top: 100, overflow: "visible" }}>
            <line x1={0} y1={H0} x2={W0} y2={H0} stroke="rgba(255,255,255,0.18)" strokeWidth={2} />
            {pts.length > 2 && <polygon points={`0,${H0} ${pts.join(" ")} ${u * W0},${H0}`} fill="rgba(143,183,239,0.16)" />}
            <polyline points={pts.join(" ")} fill="none" stroke={BLUE} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={u * W0} cy={H0 - d * (H0 - 20)} r={14} fill={C.orange} />
          </svg>
        </Panel>
      </Plane>
      <Plane x={0} y={285} opacity={ez(lt, 0.8, 0.6)}>
        <div style={{ display: "flex", gap: 14 }}>
          {Array.from({ length: 8 }, (_, j) => {
            const k = clamp((d * 8 - j + 0.15) / 0.5);
            const e = smooth(k);
            return (
              <div key={j} style={{ width: 92, height: 92, borderRadius: 18, border: "1.5px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.04)", position: "relative" }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: SLICE[j % 4], opacity: e, transform: `scale(${0.6 + 0.4 * e}) translateZ(${e * 30}px)`, boxShadow: e > 0.5 ? `0 0 30px ${SLICE[j % 4]}66` : undefined }} />
              </div>
            );
          })}
        </div>
      </Plane>
    </World>
  );
};

const Pay: React.FC = () => {
  const { lt } = useScene();
  const u = clamp((lt - 0.6) / 3.6);
  const d = demand(u);
  const ang = -90 + 180 * d;
  const W0 = 800, H0 = 190;
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const uu = (i / 80) * u;
    pts.push(`${(i / 80) * u * W0},${H0 - demand(uu) * (H0 - 16)}`);
  }
  const keys: CamKey[] = [
    { t: 23, x: -50, y: BASE_Y, z: 120, ry: -5 },
    { t: 25.5, x: 0, y: BASE_Y - 10, z: -40, ry: 0 },
    { t: 28, x: 50, y: BASE_Y, z: 110, ry: 5 },
  ];
  const R = 230;
  return (
    <World keys={keys}>
      <Floaters chars="≈" seed={15} count={8} color="#ffb482" />
      <Plane x={0} y={-200} z={(1 - ez(lt, 0.2, 0.9)) * -400} opacity={ez(lt, 0.2, 0.6)} rx={-4}>
        <svg width={R * 2 + 60} height={R + 90} viewBox={`${-R - 30} ${-R - 30} ${R * 2 + 60} ${R + 90}`} style={{ overflow: "visible" }}>
          <path d={`M ${-R} 0 A ${R} ${R} 0 0 1 ${R} 0`} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={34} strokeLinecap="round" />
          <path d={`M ${-R} 0 A ${R} ${R} 0 0 1 ${R * Math.sin((ang * Math.PI) / 180)} ${-R * Math.cos((ang * Math.PI) / 180)}`} fill="none" stroke={C.orange} strokeWidth={34} strokeLinecap="round" />
          <g transform={`rotate(${ang})`}>
            <rect x={-6} y={-R + 40} width={12} height={R - 40} rx={6} fill={C.cream} />
          </g>
          <circle cx={0} cy={0} r={22} fill={C.cream} />
          <text x={0} y={80} textAnchor="middle" fontFamily={FONT_MONO} fontWeight={700} fontSize={34} fill="#c2bdc4">USAGE METER</text>
        </svg>
      </Plane>
      <Plane x={0} y={180} z={(1 - ez(lt, 0.6, 0.9)) * -300} opacity={ez(lt, 0.6, 0.6)}>
        <Panel w={900} h={300} title="BILL" accent={C.orange}>
          <svg width={W0} height={H0} viewBox={`0 0 ${W0} ${H0}`} style={{ position: "absolute", left: 50, top: 50, overflow: "visible" }}>
            <line x1={0} y1={H0} x2={W0} y2={H0} stroke="rgba(255,255,255,0.18)" strokeWidth={2} />
            <polyline points={pts.join(" ")} fill="none" stroke={C.orange} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={u * W0} cy={H0 - d * (H0 - 16)} r={13} fill={C.orangeSoft} />
          </svg>
        </Panel>
      </Plane>
    </World>
  );
};

const Request: React.FC = () => {
  const { lt } = useScene();
  const typed = useTyped("new server", 0.5 + 28, 1.6 + 28);
  const fire = clamp((lt - 1.7) / 1.0);
  const arrived = lt > 2.7;
  const keys: CamKey[] = [
    { t: 28, x: -30, y: BASE_Y, z: 120, rx: 4, ry: 4 },
    { t: 30, x: 10, y: BASE_Y - 20, z: -60, rx: 0, ry: 0 },
    { t: 32, x: 40, y: BASE_Y, z: 100, rx: -3, ry: -4 },
  ];
  // path: laptop (0,150) -> target cell
  const tx = 84, ty = -290;
  const f = easeInOutCubic(fire);
  const px = tx * f + Math.sin(f * Math.PI) * -140, py = 60 + (ty - 60) * f;
  const pulse = arrived ? clamp((lt - 2.7) / 0.8) : 0;
  return (
    <World keys={keys}>
      <Floaters chars="{}" seed={17} count={8} color="#8fb7ef" />
      <Plane x={0} y={-290} z={(1 - ez(lt, 0.1, 0.8)) * -500} opacity={ez(lt, 0.1, 0.5)} rx={-6}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 150px)", gap: 18 }}>
          {Array.from({ length: 12 }, (_, i) => {
            const target = i === 6;
            const lit = target && arrived;
            return (
              <div key={i} style={{ height: 100, borderRadius: 16, background: lit ? SCHOOL.programming : "#1d1c24", border: `2px solid ${lit ? SCHOOL.programming : "rgba(192,187,255,0.22)"}`, boxShadow: lit ? `0 0 ${40 + 40 * (1 - pulse)}px ${SCHOOL.programming}aa` : undefined, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 700, fontSize: 28, color: "#16151a" }}>
                {lit ? "new" : <span style={{ width: 12, height: 12, borderRadius: 12, background: "#34323c" }} />}
              </div>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={180} z={(1 - ez(lt, 0.2, 0.8)) * -300} opacity={ez(lt, 0.2, 0.5)} rx={-12} ry={Math.sin(lt) * 6}>
        <div style={{ width: 460, height: 290, borderRadius: 22, background: "#16151b", border: "3px solid #3a383d", padding: 26, boxSizing: "border-box" }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#9d98a4" }}>developer laptop</div>
          <div style={{ marginTop: 22, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 40, color: C.cream }}>
            {"> "}{typed}<span style={{ opacity: Math.sin(lt * 9) > 0 ? 1 : 0, color: C.orange }}>▌</span>
          </div>
          {arrived && <div style={{ marginTop: 14, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 34, color: SCHOOL.programming }}>ready</div>}
        </div>
      </Plane>
      {fire > 0 && fire < 1 &&
        [0, 1, 2, 3, 4].map((i) => {
          const ff = easeInOutCubic(clamp(fire - i * 0.05));
          return <Plane key={i} x={tx * ff + Math.sin(ff * Math.PI) * -140} y={60 + (ty - 60) * ff} z={30} opacity={1 - i * 0.18}><div style={{ width: 30 - i * 3, height: 30 - i * 3, borderRadius: 30, background: C.orange, boxShadow: `0 0 30px ${C.orange}` }} /></Plane>;
        })}
      {px < -9999 && null}{py < -9999 && null}
    </World>
  );
};

const Payoff: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const keys: CamKey[] = [
    { t: 32, x: 0, y: BASE_Y - 30, z: 250, rx: -6, ry: -10 },
    { t: 35, x: 0, y: BASE_Y - 10, z: 40, rx: -3, ry: 8 },
    { t: 38, x: 0, y: BASE_Y, z: 150, rx: -1, ry: 14 },
  ];
  const k = ez(lt, 0.4, 1.0);
  return (
    <World keys={keys}>
      <Floaters chars="{}01" seed={19} count={10} color="#8fb7ef" />
      <Plane x={0} y={100} z={-40} rx={-14} opacity={k} scale={(0.4 + 0.6 * k) * 1.3} style={{ transformStyle: "preserve-3d" }}>
        <div style={{ position: "absolute", left: 0, top: 0, transformStyle: "preserve-3d", transform: `rotateY(${t * 22}deg)` }}>
          <div style={{ position: "absolute", left: 0, top: 0, transform: `rotateY(${-t * 22}deg) scale(0.7)`, transformStyle: "preserve-3d" }}><Cloud3D size={1} /></div>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <div key={i} style={{ position: "absolute", left: 0, top: 0, transformStyle: "preserve-3d", transform: `translate3d(${Math.cos(a) * 330}px, ${Math.sin(a * 2) * 16 + 20}px, ${Math.sin(a) * 330}px) rotateY(${-(a * 180) / Math.PI + 90}deg)` }}>
                <Box w={150} h={60} d={90} color={mix("#26252e", SLICE[i % 4], 0.3)} top={SLICE[i % 4]} edge={SLICE[i % 4]} front={<div style={{ height: "100%", display: "flex", alignItems: "center", padding: "0 14px" }}><div style={{ width: "100%", height: 8, borderRadius: 4, background: SLICE[i % 4] }} /></div>} />
              </div>
            );
          })}
        </div>
      </Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Hook />
      <Kinetic text={"Where does\n*the cloud*\nactually live?"} at={0.15} out={2.6} size={96} style={HEAD} accent={BLUE} />
    </Scene>
    <Scene a={3} b={8}>
      <Servers />
      <Kinetic text={"The cloud is\n*someone's computers.*"} at={3.2} out={7.5} size={84} style={HEAD} accent={BLUE} />
      <Tag text="servers run by a provider" at={4.0} out={7.7} top={1410} />
    </Scene>
    <Scene a={8} b={13}>
      <Pool />
      <Kinetic text={"One shared pool,\n*many* customers."} at={8.2} out={12.5} size={84} style={HEAD} accent={C.orangeSoft} />
      <Tag text="pooled, multi-tenant" at={9.0} out={12.7} top={1410} />
    </Scene>
    <Scene a={13} b={18}>
      <Slices />
      <Kinetic text={"Software slices\n*one server.*"} at={13.2} out={17.5} size={84} style={HEAD} accent={BLUE} />
      <Tag text="physical and virtual resources" at={14.0} out={17.7} top={1370} sub="illustrative: 4 slices" />
    </Scene>
    <Scene a={18} b={23}>
      <Scale />
      <Kinetic text={"Scale up *and down*\nwith demand."} at={18.2} out={22.5} size={84} style={HEAD} accent={C.orangeSoft} />
      <Tag text="provisioned and released with demand" at={19.0} out={22.7} top={1410} />
    </Scene>
    <Scene a={23} b={28}>
      <Pay />
      <Kinetic text={"Pay for\n*what you use.*"} at={23.2} out={27.5} size={84} style={HEAD} accent={C.orangeSoft} />
      <Tag text="typically pay-per-use" at={24.0} out={27.7} top={1410} />
    </Scene>
    <Scene a={28} b={32}>
      <Request />
      <Kinetic text={"Request it\n*over the network.*"} at={28.2} out={31.5} size={84} style={HEAD} accent={BLUE} />
      <Tag text="on-demand self-service" at={28.8} out={31.7} top={1370} sub="no human step on the provider side" />
    </Scene>
    <Scene a={32} b={38}>
      <Payoff />
      <Kinetic text={"Cloud computing is\n*renting* shared,\nscalable computing\nover a network."} at={32.2} out={37.5} size={74} style={HEAD} accent={C.orangeSoft} />
      <Tag text="NIST SP 800-145 · 2011" at={34.0} out={37.7} top={1410} color="#c2bdc4" />
    </Scene>
    <Scene a={38} b={42} exit={0.01}>
      <EndCard at={38.2} tagline={"Learn the technology.\n*Build the future.*"} />
    </Scene>
  </VideoFrame>
);
