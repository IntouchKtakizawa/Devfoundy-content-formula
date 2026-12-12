import React from "react";
import { Composition } from "remotion";
import { DURATION, FPS } from "./config";
import { Main, MainProps } from "./Main";

const defaults: MainProps = { subsamples: 1, overlay: true, audio: false };

/** Two compositions on one component: 1080p for development/preview, 2160p for the delivery master. */
export const Root: React.FC = () => (
  <>
    <Composition id="Manifesto" component={Main} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} defaultProps={defaults} />
    <Composition id="Manifesto4K" component={Main} durationInFrames={DURATION} fps={FPS} width={3840} height={2160} defaultProps={defaults} />
  </>
);
