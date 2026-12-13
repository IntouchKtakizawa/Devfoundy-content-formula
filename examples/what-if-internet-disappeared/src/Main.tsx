import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { Engine } from "../../../components/core/engine";
import { FPS } from "./config";
import { Overlay } from "./Overlay";
import { FilmWorld } from "./world";

export type MainProps = { subsamples: number; overlay: boolean; audio: boolean; variant: "film" | "lab"; quality: "preview" | "final"; only?: string[] };

/** Host: canvas rendered synchronously in a layout effect, one call per frame — deterministic, any frame order. */
export const Main: React.FC<MainProps> = ({ subsamples, overlay, audio, variant, quality, only }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine<FilmWorld> | null>(null);
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("engine"));
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    Engine.create(canvasRef.current!, { width, height, fps: FPS, subsamples }, (r) => new FilmWorld(r, width, height, quality, variant === "lab" ? ["lab"] : only))
      .then((e) => {
        if (dead) return e.dispose();
        engineRef.current = e;
        e.renderFrame(frameRef.current);
        setReady(true);
        continueRender(handle);
      })
      .catch((err) => { console.error(err); throw err; });
    return () => { dead = true; engineRef.current?.dispose(); engineRef.current = null; };
  }, [continueRender, handle, subsamples, width, height, variant, quality, only]);

  useLayoutEffect(() => { if (ready && engineRef.current) engineRef.current.renderFrame(frame); }, [frame, ready]);

  return (
    <AbsoluteFill style={{ background: "#08080b" }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width, height, display: "block" }} />
      {overlay && ready && variant === "film" ? <Overlay t={frame / FPS} w={width} h={height} /> : null}
      {audio ? <Audio src={staticFile("audio/what-if-internet-disappeared_master.wav")} /> : null}
    </AbsoluteFill>
  );
};
