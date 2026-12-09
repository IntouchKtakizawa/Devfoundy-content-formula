import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C } from "../../../components/brand/tokens";
import { smooth, inv } from "../../../components/core/math";
import { Kinetic, Scrim, UrlPill } from "../../../components/overlay";
import { launch } from "../launch.config";
import { T } from "./timeline";

const MID: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: 405, textAlign: "center" };

export const Overlay: React.FC = () => {
  const t = useCurrentFrame() / launch.fps;
  const s1 = 1 - smooth(inv(3.35, 3.75, t));
  const wordStep = (launch.featureSeconds - 1.5) / launch.words.length; // words share the middle of the feature section
  const f = T.featEnd; // finale start
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* hook line (same placement/timing as the original film) */}
      <Scrim o={s1 * smooth(inv(1.9, 2.6, t)) * 0.7} y="82%" w={1400} h={300} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 835, display: "flex", justifyContent: "center", opacity: s1, transform: `scale(${1 + (1 - s1) * 0.06})` }}>
        <Kinetic t={t} at={2.05} out={3.35} outDur={0.45} segs={[{ text: launch.hook.before }, { text: launch.hook.accent, kind: "serif", color: C.orange }]} size={86} stagger={0.018} spacing={-0.05} />
      </div>

      {/* one big word per beat */}
      <Scrim o={smooth(inv(T.hookEnd + 0.9, T.hookEnd + 1.4, t)) * (1 - smooth(inv(f - 0.6, f - 0.1, t))) * 0.65} w={1300} h={420} y="52%" />
      <div style={{ position: "absolute", inset: 0, top: -10 }}>
        {launch.words.map((w, i) => {
          const at = T.hookEnd + 1.0 + i * wordStep;
          return <Kinetic key={w.text} t={t} at={at} out={at + wordStep - 0.15} segs={[{ text: w.text, kind: w.kind, color: C[w.color] }]} size={w.kind === "serif" ? 270 : 250} style={MID} outDur={0.45} />;
        })}
      </div>

      {/* finale */}
      {t > f + 1.9 ? (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", alignItems: "baseline" }}>
            <Kinetic t={t} at={f + 2.0} segs={[{ text: launch.finale.wordmark }, { text: ".", color: C.orange }]} size={176} stagger={0.03} spacing={-0.075} />
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 835, display: "flex", justifyContent: "center" }}>
            <Kinetic t={t} at={f + 3.0} segs={[{ text: launch.finale.tagline[0], kind: "serif", color: C.cream }, { text: launch.finale.tagline[1], kind: "serif", color: C.blueLight }]} size={60} stagger={0.016} spacing={-0.02} dur={0.8} />
          </div>
          <UrlPill t={t} at={f + 3.5} url={launch.finale.url} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
