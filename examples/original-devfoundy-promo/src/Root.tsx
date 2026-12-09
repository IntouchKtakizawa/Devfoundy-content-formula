import React from "react";
import { Composition } from "remotion";
import { DURATION, FPS, HEIGHT, WIDTH } from "./config";
import { Main, MainProps } from "./Main";

export const Root: React.FC = () => (
  <Composition
    id="DevFoundyLaunch"
    component={Main}
    durationInFrames={DURATION}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{ subsamples: 1, overlay: true, audio: false } satisfies MainProps}
  />
);
