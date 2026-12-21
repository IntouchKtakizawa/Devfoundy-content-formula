import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender } from "remotion";
import { Engine } from "../../components/core/engine";
import { C, FONT_SANS } from "../../components/brand/tokens";
import { inv, smooth } from "../../components/core/math";
import { FilmWorld } from "./FilmWorld";
import { Captions } from "./Captions";
import { FORMATS, FilmDef, Timeline } from "./types";

export type HostProps = { subsamples: number; overlay: boolean; audio: boolean };

/** End card (DOM): DevFoundy wordmark, last ~1.6 s. */
const EndCard: React.FC<{ t: number; total: number; w: number; h: number; portrait: boolean }> = ({ t, total, w, h, portrait }) => {
  const a = smooth(inv(total - 1.7, total - 1.2, t));
  if (a <= 0) return null;
  const fs = portrait ? 96 : 84;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: a, background: `rgba(13,12,17,${0.78 * a})`, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: fs, color: C.cream, letterSpacing: -fs * 0.035 }}>DevFoundy<span style={{ color: C.orange }}>.</span></div>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: fs * 0.26, letterSpacing: fs * 0.04, color: "rgba(247,242,228,.65)", textTransform: "uppercase" }}>Learn the technology. Build the future.</div>
    </div>
  );
};

export const makeHost = (film: FilmDef): React.FC<HostProps> => {
  const f = FORMATS[film.format];
  const T = new Timeline(film.timing);
  const Host: React.FC<HostProps> = ({ subsamples, overlay, audio }) => {
    const frame = useCurrentFrame();
    const t = frame / f.fps;
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<Engine<FilmWorld> | null>(null);
    const { delayRender, continueRender } = useDelayRender();
    const [handle] = useState(() => delayRender("engine init"));
    const frameRef = useRef(frame);
    frameRef.current = frame;
    const [ready, setReady] = useState(false);

    useEffect(() => {
      let dead = false;
      Engine.create(canvasRef.current!, { width: f.w, height: f.h, fps: f.fps, subsamples }, (r) => new FilmWorld(r, film))
        .then((e) => {
          if (dead) return e.dispose();
          engineRef.current = e;
          e.renderFrame(frameRef.current);
          setReady(true);
          continueRender(handle);
        })
        .catch((err) => { console.error(err); throw err; });
      return () => { dead = true; engineRef.current?.dispose(); engineRef.current = null; };
    }, [continueRender, handle, subsamples]);

    useLayoutEffect(() => { if (ready && engineRef.current) engineRef.current.renderFrame(frame); }, [frame, ready]);

    const fmt = { id: film.format, w: f.w, h: f.h, fps: f.fps, aspect: f.w / f.h, portrait: f.h > f.w } as const;
    return (
      <AbsoluteFill style={{ background: "#0d0c11" }}>
        <canvas ref={canvasRef} width={f.w} height={f.h} style={{ width: f.w, height: f.h, display: "block" }} />
        {overlay ? (
          <AbsoluteFill>
            {film.overlay?.({ t, T, fmt, accent: film.accent })}
            {film.captions === false ? null : <Captions t={t} timing={film.timing} fmt={fmt} accent={film.accent} y={film.captions?.y} size={film.captions?.size} />}
            <EndCard t={t} total={film.timing.total} w={f.w} h={f.h} portrait={fmt.portrait} />
          </AbsoluteFill>
        ) : null}
        {audio ? <Audio src={staticFile(`audio/${film.id}.wav`)} /> : null}
      </AbsoluteFill>
    );
  };
  return Host;
};
