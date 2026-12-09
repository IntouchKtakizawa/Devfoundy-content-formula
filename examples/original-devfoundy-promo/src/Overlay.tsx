import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ACADEMY_URL, C } from "../../../components/brand/tokens";
import { Chapter, Kinetic, Scrim, UrlPill } from "../../../components/overlay";
import { clamp, easeOutQuart, inv, smooth } from "../../../components/core/math";
import { FPS } from "./config";

const C_MID4: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: 462, textAlign: "center" };
const C_MID: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: 405, textAlign: "center" };

export const Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  // ── S1
  const s1 = 1 - smooth(inv(3.35, 3.75, t));
  // ── S2 words
  const w = (at: number, out: number) => ({ at, out });
  // ── S3 list
  const listOut = 17.45;
  const listLine = (at: number, text: string, i: number) => {
    const dim = i < 3 ? smooth(inv(at + 0.9, at + 1.5, t)) * 0 : 0;
    void dim;
    return null;
  };
  void listLine;
  const items: [number, string][] = [
    [14.0, "Technology and programming."],
    [15.0, "Education and learning design."],
    [16.0, "Accessible learning."],
  ];
  const count = Math.round(54 * easeOutQuart(clamp((t - 12.45) / 0.9)));
  const s3o = smooth(inv(12.3, 12.9, t)) * (1 - smooth(inv(listOut - 0.1, listOut + 0.5, t)));

  // ── S5
  const logoLine = t > 27.3;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* ───── S1 · opening line */}
      <Scrim o={s1 * smooth(inv(1.9, 2.6, t)) * 0.7} y="82%" w={1400} h={300} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 835, display: "flex", justifyContent: "center", opacity: s1, transform: `scale(${1 + (1 - s1) * 0.06})` }}>
        <Kinetic t={t} at={2.05} out={3.35} outDur={0.45} segs={[{ text: "Ideas deserve to become " }, { text: "reality.", kind: "serif", color: C.orange }]} size={86} stagger={0.018} spacing={-0.05} />
      </div>

      {/* ───── S2 · Build. Learn. Innovate. */}
      <Chapter t={t} a={4.5} b={9.7} n="02" label="Build" />
      <Scrim o={smooth(inv(4.9, 5.4, t)) * (1 - smooth(inv(9.4, 9.9, t))) * 0.65} w={1300} h={420} y="52%" />
      <div style={{ position: "absolute", inset: 0, top: -10 }}>
        <Kinetic t={t} {...w(5.0, 6.35)} segs={[{ text: "Build." }]} size={250} style={C_MID} outDur={0.45} />
        <Kinetic t={t} {...w(6.5, 7.85)} segs={[{ text: "Learn.", kind: "serif", color: C.blueLight }]} size={270} style={C_MID} outDur={0.45} />
        <Kinetic t={t} {...w(8.0, 9.45)} segs={[{ text: "Innovate.", color: C.orange }]} size={250} style={C_MID} outDur={0.5} />
      </div>

      {/* ───── S3 · the Academy */}
      <Chapter t={t} a={10.4} b={17.5} n="03" label="DevFoundy Academy" />
      <Scrim o={s3o * 0.8} x="22%" y="78%" w={1100} h={560} />
      {s3o > 0.002 ? (
        <div style={{ position: "absolute", left: 112, bottom: 96, opacity: 1 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 26, marginBottom: 34 }}>
            <Kinetic t={t} at={12.5} out={listOut} segs={[{ text: String(count) }]} size={230} spacing={-0.07} style={{ lineHeight: 0.9 }} />
            <Kinetic t={t} at={12.7} out={listOut} segs={[{ text: "published courses.", kind: "serif", color: C.blueLight }]} size={78} spacing={-0.03} />
          </div>
          {items.map(([at, text], i) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 14 }}>
              <Kinetic t={t} at={at} out={listOut} segs={[{ text: `0${i + 1}`, kind: "mono", color: C.orange }]} size={26} dur={0.7} />
              <Kinetic t={t} at={at + 0.05} out={listOut} segs={[{ text }]} size={58} spacing={-0.04} weight={700} />
            </div>
          ))}
        </div>
      ) : null}

      {/* ───── S4 · the vision */}
      <Chapter t={t} a={18.5} b={25.0} n="04" label="Vision" />
      <Scrim o={smooth(inv(18.9, 19.4, t)) * (1 - smooth(inv(24.4, 24.9, t))) * 0.7} w={1700} h={440} y="50%" />
      <div style={{ position: "absolute", inset: 0 }}>
        <Kinetic t={t} at={19.0} out={21.4} segs={[{ text: "Technology with " }, { text: "purpose.", kind: "serif", color: C.blueLight }]} size={134} spacing={-0.055} style={C_MID4} outDur={0.5} />
        <Kinetic t={t} at={22.0} out={24.45} segs={[{ text: "Education without " }, { text: "barriers.", kind: "serif", color: C.orangeSoft }]} size={134} spacing={-0.055} style={C_MID4} outDur={0.5} />
      </div>

      {/* ───── S5 · finale */}
      {logoLine ? (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", alignItems: "baseline" }}>
            <Kinetic t={t} at={27.5} segs={[{ text: "DevFoundy" }, { text: ".", color: C.orange }]} size={176} stagger={0.03} spacing={-0.075} />
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 835, display: "flex", justifyContent: "center" }}>
            <Kinetic t={t} at={28.5} segs={[{ text: "Building ideas. ", kind: "serif", color: C.cream }, { text: "Creating opportunities.", kind: "serif", color: C.blueLight }]} size={60} stagger={0.016} spacing={-0.02} dur={0.8} />
          </div>
          <UrlPill t={t} at={29.0} url={ACADEMY_URL} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
