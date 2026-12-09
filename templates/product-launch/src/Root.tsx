import React from "react";
import { Composition } from "remotion";
import { launch } from "../launch.config";
import { Main, MainProps } from "./Main";
import { DURATION } from "./timeline";

export const Root: React.FC = () => (
  <Composition
    id="ProductLaunch"
    component={Main}
    durationInFrames={DURATION}
    fps={launch.fps}
    width={launch.width}
    height={launch.height}
    defaultProps={{ subsamples: 1, overlay: true } satisfies MainProps}
  />
);
