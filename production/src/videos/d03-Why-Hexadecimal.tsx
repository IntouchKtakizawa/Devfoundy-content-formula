import React from "react";
import { C, FONT_MONO, FONT_SANS, SAFE, W, H, clamp, easeOutExpo, smooth, inv } from "../kit/theme";
import { VideoFrame } from "../kit/Frame";
import { Scene, useScene } from "../kit/Scene";
import { World, Plane, Floaters, driftKeys } from "../kit/Camera";
import { Kinetic, Fade, Label } from "../kit/Text";
import { Cell, Chip } from "../kit/parts";
import { EndCard } from "../kit/EndCard";
import { useT } from "../kit/time";
import meta from "./d03-Why-Hexadecimal.meta.json";
import type { VideoMeta } from "../kit/types";

const M = meta as VideoMeta;
const HEX = "0123456789ABCDEF".split("");
const e = (t: number, a: number, d = 0.6) => easeOutExpo(clamp((t - a) / d));

/** A big hex-digit tile. */
const Tile: React.FC<{ ch: string; size: number; color?: string; fg?: string }> = ({ ch, size, color = C.orange, fg = "#17161b" }) => (
  <div style={{ width: size, height: size * 1.25, borderRadius: size * 0.16, background: color, color: fg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: size * 0.85, boxShadow: `0 ${size * 0.2}px ${size * 0.5}px rgba(0,0,0,0.45)` }}>{ch}</div>
);

const Hook: React.FC = () => {
  const t = useT();
  const word = "#FB633E".split("");
  return (
    <World keys={driftKeys(0, 3.5, 1, 220)}>
      <Floaters chars="0123456789ABCDEF" seed={1} count={14} color="#c0bbff" />
      <Plane x={0} y={-120} z={-80} ry={22 * Math.sin(t * 1.2)} rx={-6} w={420} h={420}>
        <div style={{ width: 420, height: 420, borderRadius: 56, background: C.orange, boxShadow: "0 60px 120px rgba(251,99,62,0.35)", opacity: e(t, 0.0, 0.7), transform: `scale(${0.6 + 0.4 * e(t, 0.0, 0.7)})` }} />
      </Plane>
      {word.map((ch, i) => {
        const k = e(t, 0.05 + i * 0.07, 0.6);
        return (
          <Plane key={i} x={(i - 3) * 126} y={330} z={(1 - k) * -700 + 40} rx={(1 - k) * 60} opacity={smooth(clamp(k * 2))}>
            <Tile ch={ch} size={102} color={ch === "#" ? "#2b2a33" : "#f7f2e4"} fg={ch === "#" ? C.orangeSoft : "#17161b"} />
          </Plane>
        );
      })}
    </World>
  );
};

const Nibble: React.FC = () => {
  const { lt } = useScene();
  const bits = [1, 0, 1, 1];
  const weights = [8, 4, 2, 1];
  const showSum = e(lt, 2.2);
  const showB = e(lt, 3.0, 0.7);
  const strip = e(lt, 3.9, 0.8);
  return (
    <World keys={driftKeys(3.5, 9.5, -1)}>
      <Floaters chars="0123456789ABCDEF" seed={2} count={14} color="#c0bbff" />
      <Plane x={0} y={-200}>
        <div style={{ display: "flex", gap: 22, }}>
          {bits.map((b, i) => {
            const k = e(lt, 0.9 + i * 0.22);
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: smooth(clamp(k * 2)), transform: `translateZ(${(1 - k) * -300}px) rotateX(${(1 - k) * 50}deg)` }}>
                <Cell v={String(lt > 1.3 + i * 0.22 ? b : 0)} size={150} on={lt > 1.3 + i * 0.22 && b === 1} />
                <span style={{ fontFamily: FONT_MONO, fontSize: 34, color: "#8c8793" }}>×{weights[i]}</span>
              </div>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={0} opacity={showSum}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 60, color: C.cream, whiteSpace: "nowrap" }}>8 + 0 + 2 + 1 = <span style={{ color: C.orange }}>11</span></div>
      </Plane>
      <Plane x={0} y={200} z={(1 - showB) * -300} opacity={showB} ry={(1 - showB) * 40}>
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <span style={{ fontFamily: FONT_MONO, fontSize: 54, color: "#9d98a4" }}>11 →</span>
          <Tile ch="B" size={150} />
        </div>
      </Plane>
      <Plane x={0} y={410} opacity={strip}>
        <div style={{ display: "flex", gap: 6 }}>
          {HEX.map((h, i) => (
            <div key={h} style={{ width: 54, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, opacity: i === 11 ? 1 : 0.55 }}>
              <div style={{ width: 54, height: 66, borderRadius: 10, background: i === 11 ? C.orange : "rgba(255,255,255,0.08)", color: i === 11 ? "#17161b" : C.cream, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 38 }}>{h}</div>
              <span style={{ fontFamily: FONT_MONO, fontSize: 22, color: i === 11 ? C.orange : "#77727d" }}>{i}</span>
            </div>
          ))}
        </div>
      </Plane>
    </World>
  );
};

const Byte: React.FC = () => {
  const { lt } = useScene();
  const bits = [1, 1, 1, 1, 1, 0, 1, 1];
  const split = e(lt, 1.6, 0.8);
  const tiles = e(lt, 2.6, 0.7);
  const dec = e(lt, 3.9, 0.7);
  return (
    <World keys={driftKeys(9.5, 15.5, 1)}>
      <Floaters chars="0123456789ABCDEF" seed={3} count={14} color="#c0bbff" />
      <Plane x={0} y={-230}>
        <div style={{ display: "flex", gap: 10 }}>
          {bits.map((b, i) => {
            const k = e(lt, 0.45 + i * 0.1, 0.6);
            const gap = i >= 4 ? split * 36 : -split * 36;
            return (
              <div key={i} style={{ opacity: smooth(clamp(k * 2)), transform: `translate3d(${gap}px, ${(1 - k) * 70}px, ${(1 - k) * -250}px)` }}>
                <Cell v={String(b)} size={86} on={b === 1} color={i < 4 ? C.orange : C.blueLight} />
              </div>
            );
          })}
        </div>
      </Plane>
      <Plane x={0} y={-30} opacity={tiles}>
        <div style={{ display: "flex", gap: 130, alignItems: "center" }}>
          <Tile ch="F" size={150} />
          <Tile ch="B" size={150} color={C.blueLight} />
        </div>
      </Plane>
      <Plane x={0} y={150} opacity={tiles}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 600, fontSize: 38, color: "#9d98a4", whiteSpace: "nowrap" }}>1111 → F    1011 → B</div>
      </Plane>
      <Plane x={0} y={340} opacity={dec} z={(1 - dec) * -250}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26, fontFamily: FONT_MONO, fontWeight: 800 }}>
          <span style={{ fontSize: 110, color: C.cream }}>FB</span>
          <span style={{ fontSize: 56, color: "#9d98a4" }}>=</span>
          <span style={{ fontSize: 110, color: C.orange }}>251</span>
        </div>
      </Plane>
    </World>
  );
};

const Colour: React.FC = () => {
  const { lt } = useScene();
  const cols = [
    { hex: "FB", n: 251, name: "Red", c: "#ff5d4d" },
    { hex: "63", n: 99, name: "Green", c: "#5bd47f" },
    { hex: "3E", n: 62, name: "Blue", c: "#5b8cff" },
  ];
  const mix = e(lt, 3.9, 0.8);
  return (
    <World keys={driftKeys(15.5, 22, -1)}>
      <Floaters chars="0123456789ABCDEF" seed={4} count={14} color="#c0bbff" />
      {cols.map((c, i) => {
        const k = e(lt, 0.7 + i * 0.35, 0.8);
        const barK = e(lt, 1.6 + i * 0.35, 1.0);
        return (
          <Plane key={c.name} x={(i - 1) * 290} y={-80} z={(1 - k) * -500} opacity={smooth(clamp(k * 2))} ry={(1 - k) * (i - 1) * 40}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, width: 250 }}>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 84, color: C.cream }}>{c.hex}</div>
              <div style={{ width: 130, height: 420, borderRadius: 26, background: "rgba(255,255,255,0.07)", position: "relative", overflow: "hidden", border: "1.5px solid rgba(255,255,255,0.12)" }}>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${(c.n / 255) * 100 * barK}%`, background: c.c, borderRadius: 24 }} />
              </div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 56, color: c.c }}>{Math.round(c.n * barK)}</div>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 34, color: "#9d98a4", letterSpacing: "0.04em" }}>{c.name}</div>
            </div>
          </Plane>
        );
      })}
      <Plane x={0} y={340} opacity={mix} z={(1 - mix) * -300}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <div style={{ width: 150, height: 150, borderRadius: 34, background: C.orange, boxShadow: "0 30px 80px rgba(251,99,62,0.4)" }} />
          <span style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 78, color: C.cream }}>#FB633E</span>
        </div>
      </Plane>
    </World>
  );
};

const Payoff: React.FC = () => {
  const { lt } = useScene();
  const strike = e(lt, 1.3, 0.5);
  const short = e(lt, 1.7, 0.7);
  return (
    <World keys={driftKeys(22, 26, 1, 120)}>
      <Floaters chars="0123456789ABCDEF" seed={5} count={14} color="#c0bbff" />
      <Plane x={0} y={-150}>
        <div style={{ position: "relative", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 100, color: "#8c8793", letterSpacing: "0.04em", whiteSpace: "nowrap", opacity: 1 - 0.35 * strike }}>
          11111011
          <div style={{ position: "absolute", left: -10, right: -10, top: "52%", height: 8, background: C.orange, transformOrigin: "left", transform: `scaleX(${strike})`, borderRadius: 4 }} />
        </div>
      </Plane>
      <Plane x={0} y={100} opacity={short} z={(1 - short) * -400}>
        <div style={{ display: "flex", gap: 40 }}>
          <Tile ch="F" size={190} />
          <Tile ch="B" size={190} color={C.blueLight} />
        </div>
      </Plane>
      <Plane x={0} y={360} opacity={e(lt, 2.4)}>
        <div>
          <Chip text="8 bits  =  2 hex digits" color={C.orangeSoft} size={46} />
        </div>
      </Plane>
    </World>
  );
};

export const Video: React.FC = () => (
  <VideoFrame meta={M}>
    <Scene a={0} b={3.5} enter={0}>
      <Hook />
      <Kinetic text={"Why is *orange*\nwritten like this?"} at={0.0} out={3.0} size={100} style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 20 }} accent={C.orangeSoft} />
    </Scene>
    <Scene a={3.5} b={9.5}>
      <Kinetic text={"Four bits make\none *hex digit.*"} at={3.7} out={9.0} size={86} style={{ position: "absolute", left: 0, right: 0, top: SAFE.top - 20 }} />
      <Nibble />
    </Scene>
    <Scene a={9.5} b={15.5}>
      <Kinetic text={"Two digits make\none *byte.*"} at={9.7} out={15.0} size={86} style={{ position: "absolute", left: 0, right: 0, top: SAFE.top - 20 }} />
      <Byte />
    </Scene>
    <Scene a={15.5} b={22}>
      <Kinetic text={"That's how\n*colours* work."} at={15.7} out={21.5} size={86} style={{ position: "absolute", left: 0, right: 0, top: SAFE.top - 20 }} accent={C.orangeSoft} />
      <Colour />
    </Scene>
    <Scene a={22} b={26}>
      <Kinetic text={"Same number.\n*Fewer* characters."} at={22.2} out={25.5} size={86} style={{ position: "absolute", left: 0, right: 0, top: SAFE.top - 20 }} />
      <Payoff />
    </Scene>
    <Scene a={26} b={30} exit={0.01}>
      <EndCard at={26.2} tagline={"Learn something *new* every day."} />
    </Scene>
  </VideoFrame>
);
