import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { Engine } from "../../../components/core/engine";
import { ensureFonts } from "../../../components/scene/panels";
import { FPS } from "./config";
import { Overlay } from "./Overlay";
import { ManifestoWorld } from "./world";

export type MainProps = { subsamples: number; overlay: boolean; audio: boolean };

/** Host: same pattern as the repo's films — canvas rendered synchronously in a layout effect, one call per frame. */
export const Main: React.FC<MainProps> = ({ subsamples, overlay, audio }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine<ManifestoWorld> | null>(null);
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("engine + fonts"));
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    ensureFonts()
      .then(() => Engine.create(canvasRef.current!, { width, height, fps: FPS, subsamples }, (r) => new ManifestoWorld(r, width, height)))
      .then((e) => {
        if (dead) return e.dispose();
        engineRef.current = e;
        e.renderFrame(frameRef.current);
        setReady(true);
        continueRender(handle);
      })
      .catch((err) => {
        console.error(err);
        throw err;
      });
    return () => {
      dead = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [continueRender, handle, subsamples, width, height]);

  useLayoutEffect(() => {
    if (ready && engineRef.current) engineRef.current.renderFrame(frame);
  }, [frame, ready]);

  return (
    <AbsoluteFill style={{ background: "#0d0c11" }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width, height, display: "block" }} />
      {overlay && ready ? <Overlay t={frame / FPS} w={width} h={height} /> : null}
      {audio ? <Audio src={staticFile("audio/devfoundy-manifesto-60.wav")} /> : null}
    </AbsoluteFill>
  );
};
