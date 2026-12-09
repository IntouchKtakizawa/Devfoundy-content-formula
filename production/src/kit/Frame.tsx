import React from "react";
import { Audio, staticFile } from "remotion";
import { Backdrop, Flash, Vignette } from "./Backdrop";
import { TimeProvider, useT } from "./time";
import { Mark } from "./Mark";
import { FONT_MONO, C, smooth, clamp } from "./theme";
import type { VideoMeta } from "./types";

const Brand: React.FC<{ until: number }> = ({ until }) => {
  const t = useT();
  const o = smooth(clamp((t - 1.2) / 0.8)) * (1 - smooth(clamp((t - until) / 0.4))) * 0.55;
  if (o < 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1492, display: "flex", justifyContent: "center", alignItems: "center", gap: 14, opacity: o, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 24, letterSpacing: "0.22em", color: C.cream, textTransform: "uppercase" }}>
      <Mark size={26} />
      DevFoundy
    </div>
  );
};

/** Root wrapper for every film: backdrop, score, impact flash, vignette, quiet brand line. Children are <Scene>s. */
export const VideoFrame: React.FC<{ meta: VideoMeta; children: React.ReactNode; light?: boolean; brandUntil?: number; grid?: boolean }> = ({ meta, children, light, brandUntil, grid = true }) => (
  <TimeProvider meta={meta}>
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: C.night }}>
      <Backdrop light={light} grid={grid} />
      {children}
      <Flash />
      <Vignette />
      <Brand until={brandUntil ?? meta.duration - 5.5} />
      <Audio src={staticFile(`audio/${meta.id}.wav`)} />
    </div>
  </TimeProvider>
);
