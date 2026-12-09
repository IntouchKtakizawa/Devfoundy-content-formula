import React, { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";
import { FPS } from "./theme";
import type { VideoMeta } from "./types";

/** Global film time in seconds. Every animation in the kit is a pure function of this. */
export const TimeCtx = createContext<{ t: number; meta: VideoMeta | null }>({ t: 0, meta: null });
export const TimeProvider: React.FC<{ meta: VideoMeta; children: React.ReactNode }> = ({ meta, children }) => {
  const frame = useCurrentFrame();
  return <TimeCtx.Provider value={{ t: frame / FPS, meta }}>{children}</TimeCtx.Provider>;
};
export const useT = () => useContext(TimeCtx).t;
export const useMeta = () => useContext(TimeCtx).meta!;

/** Seconds of one beat at the film's tempo. beat(n) = time of the n-th beat. */
export const beatLen = (bpm: number) => 60 / bpm;
