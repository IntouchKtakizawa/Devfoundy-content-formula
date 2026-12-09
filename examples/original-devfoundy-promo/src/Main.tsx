import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender } from "remotion";
import { FPS, HEIGHT, WIDTH } from "./config";
import { Engine } from "../../../components/core/engine";
import { World } from "./world";
import { Overlay } from "./Overlay";

/** audio: mount the score. Off by default so stills/previews work before the WAV is generated (`npm run music:original`). */
export type MainProps = { subsamples: number; overlay: boolean; audio: boolean };

export const Main: React.FC<MainProps> = ({ subsamples, overlay, audio }) => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine<World> | null>(null);
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("DevFoundy engine init"));
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    Engine.create(canvasRef.current!, { width: WIDTH, height: HEIGHT, fps: FPS, subsamples }, (r) => new World(r))
      .then((e) => {
        if (dead) {
          e.dispose();
          return;
        }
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
  }, [continueRender, handle, subsamples]);

  useLayoutEffect(() => {
    if (ready && engineRef.current) engineRef.current.renderFrame(frame);
  }, [frame, ready]);

  return (
    <AbsoluteFill style={{ background: "#0d0c11" }}>
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} style={{ width: WIDTH, height: HEIGHT, display: "block" }} />
      {overlay ? <Overlay /> : null}
      {audio ? <Audio src={staticFile("audio/devfoundy-theme.wav")} /> : null}
    </AbsoluteFill>
  );
};
