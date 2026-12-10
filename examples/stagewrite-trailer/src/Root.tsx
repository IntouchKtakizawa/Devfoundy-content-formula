import React from "react";
import { Composition } from "remotion";
import { DURATION, FPS } from "./config";
import { Main, MainProps } from "./Main";

const defaults: MainProps = { subsamples: 1, overlay: true, audio: false };
export const Root: React.FC = () => (
  <>
    <Composition id="StageWriteTrailer" component={Main} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} defaultProps={defaults} />
    <Composition id="StageWriteTrailerVertical" component={Main} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} defaultProps={defaults} />
  </>
);
