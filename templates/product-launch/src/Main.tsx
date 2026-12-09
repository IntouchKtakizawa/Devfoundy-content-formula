import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender } from "remotion";
import { Engine } from "../../../components/core/engine";
import { launch } from "../launch.config";
import { Overlay } from "./Overlay";
import { LaunchWorld } from "./world";

export type MainProps = { subsamples: number; overlay: boolean };

/** Same host pattern as the original film: the canvas is rendered synchronously in a layout effect, one call per frame. */
export const Main: React.FC<MainProps> = ({ subsamples, overlay }) => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine<LaunchWorld> | null>(null);
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("engine init"));
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    Engine.create(canvasRef.current!, { width: launch.width, height: launch.height, fps: launch.fps, subsamples }, (r) => new LaunchWorld(r))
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
  }, [continueRender, handle, subsamples]);

  useLayoutEffect(() => {
    if (ready && engineRef.current) engineRef.current.renderFrame(frame);
  }, [frame, ready]);

  return (
    <AbsoluteFill style={{ background: "#0d0c11" }}>
      <canvas ref={canvasRef} width={launch.width} height={launch.height} style={{ width: launch.width, height: launch.height, display: "block" }} />
      {overlay ? <Overlay /> : null}
      {launch.audio ? <Audio src={staticFile(launch.audio)} /> : null}
    </AbsoluteFill>
  );
};
