import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { Engine } from "../../../components/core/engine";
import { FPS } from "./config";
import { Overlay } from "./Overlay";
import { TrailerWorld } from "./world";

export type MainProps = { subsamples: number; overlay: boolean; audio: boolean };

const FONTS: [string, string, FontFaceDescriptors][] = [
  ["Fraunces", "fonts/Fraunces.ttf", { weight: "100 900", style: "normal" }],
  ["Fraunces", "fonts/Fraunces-Italic.ttf", { weight: "100 900", style: "italic" }],
  ["Instrument Sans", "fonts/InstrumentSans.ttf", { weight: "400 700" }],
  ["DM Mono", "fonts/DMMono-Medium.ttf", { weight: "400 600" }],
];
let fontsReady: Promise<void> | null = null;
function loadFonts() {
  fontsReady ??= Promise.all(
    FONTS.map(async ([fam, file, desc]) => {
      const f = new FontFace(fam, `url(${staticFile(file)})`, desc);
      await f.load();
      document.fonts.add(f);
    }),
  ).then(() => undefined);
  return fontsReady;
}

/** Host: same pattern as the repo's films — canvas rendered synchronously in a layout effect, one call per frame. */
export const Main: React.FC<MainProps> = ({ subsamples, overlay, audio }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine<TrailerWorld> | null>(null);
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("engine + fonts"));
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    loadFonts()
      .then(() => Engine.create(canvasRef.current!, { width, height, fps: FPS, subsamples }, (r) => new TrailerWorld(r, width, height)))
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
    <AbsoluteFill style={{ background: "#070608" }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width, height, display: "block" }} />
      {overlay && ready ? <Overlay t={frame / FPS} w={width} h={height} /> : null}
      {audio ? <Audio src={staticFile("audio/stagewrite-trailer.wav")} /> : null}
    </AbsoluteFill>
  );
};
