import React from "react";
import { C, FONT_MONO, FONT_SANS, SAFE, clamp, easeOutExpo, easeInOutCubic, smooth } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, driftKeys, CamKey } from "../kit/Camera";
import { Kinetic, Fade } from "../kit/Text";
import { Chip, Panel, bobY } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d12-How-Encryption-Works.meta.json";
import type { VideoMeta } from "../kit/types";
import { GOLD, RED, GLY, KeyIcon, Padlock, Person, Chest, Tile } from "./d12-How-Encryption-Works.parts";

const M = meta as VideoMeta;
const IND = M.accent;
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));
const head = { position: "absolute", left: 0, right: 0, top: SAFE.top - 20 } as const;
const gl = (i: number, t: number) => GLY[Math.floor(t * 16 + i * 5.3) % GLY.length];
/** char for tile i: `from` until t0, flicker glyphs until t1, then `to` (staggered). */
const morph = (i: number, lt: number, t0: number, t1: number, from: string, to: string, t: number) => {
  const a = t0 + i * 0.12, b = t1 + i * 0.12;
  return lt < a ? from : lt < b ? gl(i, t) : to;
};

const Hook: React.FC = () => {
  const t = useT();
  const k = Math.max(0.4, e(t, 0, 0.8));
  return (
    <World keys={driftKeys(0, 3, 1, 240)}>
      <Floaters chars={GLY} seed={12} count={16} color="#c0bbff" />
      <Plane x={0} y={20} z={-40 + (1 - k) * -500} ry={28 * Math.sin(t * 1.4)} opacity={k}>
        <Padlock size={330} color={IND} open={t > 2.2 ? 0 : 0.6 * (1 - e(t, 1.2, 0.6))} />
      </Plane>
      <Plane x={0} y={380} opacity={0.3 + 0.7 * e(t, 0, 0.5)}>
        <div style={{ position: "relative", width: 900, height: 80 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 38, height: 4, background: "repeating-linear-gradient(90deg,#8e92ff99 0 18px,transparent 18px 34px)" }} />
          {[0, 1, 2, 3].map((i) => {
            const p = ((t * 0.32 + i / 4) % 1);
            return (
              <div key={i} style={{ position: "absolute", left: p * 820, top: 10, width: 80, height: 60, borderRadius: 14, background: "#f7f2e4", color: "#17161b", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 34 }}>
                {p < 0.5 ? "HI" : gl(i, t) + gl(i + 3, t)}
              </div>
            );
          })}
        </div>
      </Plane>
    </World>
  );
};

const Row: React.FC<{ y: number; chars: (i: number) => string; color: (i: number) => string; fg?: (i: number) => string; kin: number }> = ({ y, chars, color, fg, kin }) => (
  <Plane y={y} z={(1 - kin) * -350} rx={(1 - kin) * 50} opacity={smooth(clamp(kin * 2))}>
    <div style={{ display: "flex", gap: 16 }}>
      {[0, 1, 2, 3, 4].map((i) => <Tile key={i} ch={chars(i)} size={104} color={color(i)} fg={fg ? fg(i) : "#17161b"} />)}
    </div>
  </Plane>
);

const Machine: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const word = "HELLO";
  const SC = "Q#7@Z";
  const rev = lt >= 3.4;
  const top = (i: number) => morph(i, lt, 3.4, 4.0, word[i], SC[i], t);
  const bot = (i: number) => (lt < 2.0 ? "?" : lt < 3.4 ? morph(i, lt, 2.0, 2.7, "?", SC[i], t) : morph(i, lt, 4.0, 4.7, SC[i], word[i], t));
  const topIsText = (i: number) => lt < 3.4 + i * 0.12 + 0.3;
  const botIsText = (i: number) => lt >= 4.7 + i * 0.12;
  const keyK = e(lt, 1.2, 0.7);
  return (
    <World keys={driftKeys(3, 8, -1, 200)}>
      <Floaters chars={GLY} seed={2} count={14} color="#c0bbff" />
      <Row y={-290} kin={e(lt, 0.5, 0.8)} chars={top} color={(i) => (topIsText(i) ? "#f7f2e4" : "#262533")} fg={(i) => (topIsText(i) ? "#17161b" : IND)} />
      <Plane y={-30} z={(1 - e(lt, 0.9, 0.8)) * -400} opacity={e(lt, 0.9, 0.8)}>
        <Panel w={780} h={250} title={rev ? "DECRYPT" : "ENCRYPT"} accent={IND}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}>
            <div style={{ transform: `translateY(${(1 - keyK) * -90}px) rotate(${rev ? 180 : 0}deg)`, opacity: keyK }}><KeyIcon size={190} /></div>
            <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 40, color: GOLD }}>key</span>
          </div>
        </Panel>
      </Plane>
      <Plane y={-170} opacity={e(lt, 1.8, 0.3)}><div style={{ fontFamily: FONT_MONO, fontSize: 56, color: IND, transform: rev ? "rotate(180deg)" : undefined }}>▼</div></Plane>
      <Row y={230} kin={e(lt, 1.9, 0.8)} chars={bot} color={(i) => (botIsText(i) ? GOLD : "#262533")} fg={(i) => (botIsText(i) ? "#17161b" : IND)} />
      <Plane y={400} opacity={e(lt, 2.9, 0.5) * (lt > 3.9 ? 0 : 1)}><Chip text="ciphertext" color={IND} size={40} /></Plane>
      <Plane y={400} opacity={e(lt, 4.6, 0.5)}><Chip text="same key: HELLO again" color={GOLD} size={38} /></Plane>
    </World>
  );
};

const Symmetric: React.FC = () => {
  const { lt } = useScene();
  const kin = e(lt, 0.4, 0.8);
  const msg = e(lt, 1.5, 0.7);
  const closing = easeInOutCubic(clamp((lt - 2.3) / 0.5));
  const snap = e(lt, 2.8, 0.4);
  const unlock = e(lt, 4.3, 0.4);
  const openLid = easeInOutCubic(clamp((lt - 4.7) / 0.5));
  const lid = lt < 2.3 ? 1 : lt < 4.7 ? 1 - closing : openLid;
  const lock = lt < 2.8 ? 0 : lt < 4.3 ? snap : 1 - unlock;
  const pop = e(lt, 4.9, 0.6);
  const flash = (a: number) => Math.exp(-Math.max(0, lt - a) * 3) * (lt > a ? 1 : 0);
  return (
    <World keys={driftKeys(8, 15, 1, 160)}>
      <Floaters chars="01" seed={3} count={12} color="#c0bbff" />
      <Plane x={-330} y={-230} z={(1 - kin) * -400} opacity={kin} ry={10}><Person label="You" size={190} /></Plane>
      <Plane x={330} y={-230} z={(1 - kin) * -400} opacity={kin} ry={-10}><Person label="Friend" size={190} /></Plane>
      <Plane x={-330} y={-10} opacity={e(lt, 0.9)} scale={1 + 0.25 * flash(2.8)}><KeyIcon size={180} /></Plane>
      <Plane x={330} y={-10} opacity={e(lt, 1.1)} scale={1 + 0.25 * flash(4.3)}><KeyIcon size={180} /></Plane>
      <Plane x={0} y={-120} z={20}>
        <Chest w={280} open={lid} lock={lock} color={IND}>
          <div style={{ position: "absolute", left: 0, right: 0, top: -30, display: "flex", justifyContent: "center", transform: `translateY(${lt < 2.2 ? (1 - msg) * -120 : 0}px)`, opacity: lt < 2.3 ? msg : 0 }}>
            <div style={{ padding: "6px 18px", borderRadius: 8, background: "#f7f2e4", color: "#17161b", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 32 }}>HELLO</div>
          </div>
        </Chest>
      </Plane>
      <Plane x={0} y={-310} z={30} opacity={pop} scale={0.7 + 0.3 * pop}>
        <div style={{ padding: "6px 22px", borderRadius: 10, background: "#f7f2e4", color: "#17161b", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 36 }}>HELLO</div>
      </Plane>
      <Plane y={190} opacity={e(lt, 3.3)}><Chip text="AES · 128-bit blocks" color={C.cream} size={40} /></Plane>
      <Plane y={275} opacity={e(lt, 4.0)}><Chip text="Keys: 128 / 192 / 256 bits" color={C.cream} size={40} /></Plane>
      <Plane y={360} opacity={e(lt, 4.7)}><Chip text="NIST standard, 2001" color={GOLD} size={40} /></Plane>
    </World>
  );
};

const Wire: React.FC = () => {
  const { lt } = useScene();
  const tt = easeInOutCubic(clamp((lt - 1.0) / 3.0));
  const kx = -270 + 540 * tt;
  const midK = clamp((lt - 2.45) / 0.8);
  const drop = easeInOutCubic(midK);
  const warn = e(lt, 3.3, 0.5);
  const pulse = lt > 3.3 ? 0.5 + 0.5 * Math.sin((lt - 3.3) * 9) : 0;
  return (
    <World keys={[{ t: 15, x: -40, y: -60, z: -120, ry: 5, rx: 2 }, { t: 18, x: 30, y: -90, z: 40, ry: -2, rx: 0 }, { t: 21, x: 60, y: -100, z: 190, ry: -5, rx: -2 }]}>
      <Floaters chars="01" seed={4} count={12} color="#c0bbff" />
      <Plane x={-380} y={-110} opacity={e(lt, 0.3)}><Person label="You" size={170} /></Plane>
      <Plane x={380} y={-110} opacity={e(lt, 0.4)}><Person label="Friend" size={170} /></Plane>
      <Plane x={0} y={-60} opacity={e(lt, 0.5)}>
        <div style={{ width: 560, height: 8, borderRadius: 4, background: "repeating-linear-gradient(90deg,#8e92ffcc 0 22px,transparent 22px 40px)" }} />
      </Plane>
      <Plane x={kx} y={-60} z={30} opacity={e(lt, 0.9, 0.3) * (lt > 4.3 ? 0.35 : 1)}><KeyIcon size={110} /></Plane>
      <Plane x={0} y={200} z={(1 - e(lt, 1.5, 0.8)) * -400} opacity={e(lt, 1.5, 0.8)}>
        <div style={{ boxShadow: warn > 0.1 ? `0 0 ${60 * pulse}px ${RED}88` : undefined, borderRadius: 100 }}><Person label="Eavesdropper" size={170} color="#3a384a" hood /></div>
      </Plane>
      <Plane x={0} y={-60 + 220 * drop} z={50} opacity={midK > 0 ? 1 : 0}><div style={{ filter: `drop-shadow(0 0 20px ${RED})` }}><KeyIcon size={110} color={RED} /></div></Plane>
      <Plane x={0} y={10} opacity={warn} scale={0.8 + 0.2 * warn}><Chip text="Key copied!" color={RED} bg="rgba(255,93,108,0.16)" size={44} /></Plane>
      <Plane x={0} y={420} opacity={e(lt, 4.4, 0.6)}><div style={{ whiteSpace: "nowrap", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 44, color: C.cream }}>Anyone listening can copy it.</div></Plane>
    </World>
  );
};

const PublicPrivate: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const main = e(lt, 0.6, 0.8);
  const fan = easeInOutCubic(clamp((lt - 1.4) / 0.8));
  const fly = easeInOutCubic(clamp((lt - 2.4) / 0.7));
  const closed = e(lt, 3.0, 0.4);
  const lid = lt < 2.9 ? 1 : lt < 5.2 ? 1 - easeInOutCubic(clamp((lt - 2.9) / 0.4)) : easeInOutCubic(clamp((lt - 5.4) / 0.5));
  const keyK = e(lt, 3.8, 0.7);
  const rise = easeInOutCubic(clamp((lt - 4.5) / 0.7));
  const unlock = e(lt, 5.1, 0.35);
  const lockV = lt < 2.9 ? 0 : lt < 5.1 ? closed : 1 - unlock;
  const spots = [[-300, -300], [300, -300], [-170, -380], [170, -380]];
  return (
    <World keys={[{ t: 21, x: 90, y: -90, z: -80, ry: -10, rx: 3 }, { t: 24.5, x: -20, y: -100, z: 60, ry: 3, rx: 0 }, { t: 28, x: -70, y: -90, z: 200, ry: 8, rx: -2 }]}>
      <Floaters chars="01" seed={5} count={12} color="#c0bbff" />
      <Plane y={-290} z={(1 - main) * -300} opacity={main}><Padlock size={130} color={IND} /></Plane>
      {spots.map(([x, y], i) => (
        <Plane key={i} x={x * fan} y={-290 + (y + 290) * fan - (i === 1 ? 160 * fly : 0)} z={20} opacity={fan * (i === 1 && fly > 0.85 ? 0 : 1)} scale={0.55}>
          <Padlock size={130} color={IND} />
        </Plane>
      ))}
      <Plane y={-170} opacity={e(lt, 1.8, 0.5)}><Chip text="Public: copies for everyone" color={IND} size={38} /></Plane>
      <Plane y={110} z={(1 - e(lt, 0.4, 0.8)) * -300} opacity={e(lt, 0.4, 0.8)}>
        <Chest w={300} open={lid} lock={lockV} color={IND} />
      </Plane>
      {lt > 2.4 && lt < 3.2 && (
        <Plane x={300 * (1 - fly)} y={-290 + 330 * fly + 0 * t} z={40} scale={0.55 + 0.45 * fly}><Padlock size={130} color={IND} /></Plane>
      )}
      <Plane y={310 - 165 * rise} z={30} opacity={keyK * (1 - unlock * 0.6)} scale={1 + 0.2 * unlock}><KeyIcon size={170} /></Plane>
      <Plane y={395} opacity={e(lt, 4.0, 0.5)}><Chip text="Private: stays home" color={GOLD} size={38} /></Plane>
    </World>
  );
};

const Hybrid: React.FC = () => {
  const { lt } = useScene();
  const t = useT();
  const p1 = e(lt, 0.7, 0.6);
  const sec = e(lt, 2.5, 0.5);
  const p2 = e(lt, 3.0, 0.6);
  return (
    <World keys={[{ t: 28, x: -60, y: -60, z: -60, ry: 6 }, { t: 31, x: 0, y: -80, z: 60, ry: 0 }, { t: 34, x: 60, y: -80, z: 160, ry: -6 }]}>
      <Floaters chars="01" seed={6} count={12} color="#c0bbff" />
      <Plane x={-330} y={-150} z={(1 - e(lt, 0.2, 0.8)) * -400} opacity={e(lt, 0.2, 0.8)} ry={14}>
        <Panel w={320} h={300} title="BROWSER" accent={IND}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${0.5 + 0.5 * sec})`, opacity: sec }}><KeyIcon size={200} /></div>
        </Panel>
      </Plane>
      <Plane x={330} y={-150} z={(1 - e(lt, 0.3, 0.8)) * -400} opacity={e(lt, 0.3, 0.8)} ry={-14}>
        <Panel w={320} h={300} title="SERVER" accent={IND}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${0.5 + 0.5 * sec})`, opacity: sec }}><KeyIcon size={200} /></div>
        </Panel>
      </Plane>
      {lt > 0.8 && lt < 2.6 && [0, 1, 2].map((i) => {
        const p = ((lt - 0.8) * 0.9 + i / 3) % 1;
        return <Plane key={i} x={-120 + 240 * (i % 2 ? 1 - p : p)} y={-140 + (i - 1) * 50} z={20}><Padlock size={64} color={IND} /></Plane>;
      })}
      {lt > 3.0 && [0, 1, 2, 3, 4, 5].map((i) => {
        const p = (((t - 31) * 0.9 + i / 6) % 1 + 1) % 1;
        const dir = i % 2 ? 1 : -1;
        return <Plane key={i} x={dir * (-110 + 220 * p)} y={-140 + (i % 3 - 1) * 56} z={20} opacity={p2 * Math.sin(p * Math.PI)}>
          <div style={{ width: 74, height: 50, borderRadius: 12, background: GOLD, boxShadow: `0 0 20px ${GOLD}66` }} />
        </Plane>;
      })}
      <Plane y={110} opacity={p1}><Chip text="1  Public-key handshake" color={IND} size={42} /></Plane>
      <Plane y={205} opacity={p2} z={(1 - p2) * -200}><Chip text="2  Fast symmetric data" color={GOLD} size={42} /></Plane>
      <Plane y={330} opacity={e(lt, 4.2, 0.6)}><div style={{ whiteSpace: "nowrap", fontFamily: FONT_MONO, fontSize: 32, color: "#9d98a4" }}>TLS: handshake, then encrypted traffic</div></Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3} enter={0}>
      <Kinetic text={"How can *secrets*\ncross the open\ninternet?"} at={0} out={2.6} size={96} accent={IND} style={{ ...head, top: SAFE.top - 30 }} />
      <Hook />
    </Scene>
    <Scene a={3} b={8}>
      <Kinetic text={"Plaintext + key =\n*ciphertext*"} at={3.2} out={7.5} size={88} accent={IND} style={head} />
      <Machine />
    </Scene>
    <Scene a={8} b={15}>
      <Kinetic text={"Symmetric:\n*one* shared key"} at={8.2} out={14.5} size={88} accent={GOLD} style={head} />
      <Symmetric />
    </Scene>
    <Scene a={15} b={21}>
      <Kinetic text={"How to *share*\nthe key?"} at={15.2} out={20.5} size={92} accent={RED} style={head} />
      <Wire />
    </Scene>
    <Scene a={21} b={28}>
      <Kinetic text={"Public key locks,\nprivate key *opens*"} at={21.2} out={27.5} size={84} accent={IND} style={head} />
      <PublicPrivate />
    </Scene>
    <Scene a={28} b={34}>
      <Kinetic text={"Use both: *hybrid*"} at={28.2} out={31.2} size={92} accent={GOLD} style={head} />
      <Kinetic text={"Public key *agrees.*\nSymmetric *carries.*"} at={31.5} out={33.5} size={84} accent={IND} style={head} />
      <Hybrid />
    </Scene>
    <Scene a={34} b={38} exit={0.01}>
      <EndCard at={34.2} tagline={"Learn *cybersecurity* basics."} url />
    </Scene>
  </VideoFrame>
);
