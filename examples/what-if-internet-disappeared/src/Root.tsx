import React from "react";
import { Composition } from "remotion";
import { DURATION, FPS } from "./config";
import { Main, MainProps } from "./Main";

const defaults: MainProps = { subsamples: 1, overlay: true, audio: false, variant: "film", quality: "preview" };

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Main} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} defaultProps={{ ...defaults, quality: "final" }} />
    <Composition id="FilmPreview" component={Main} durationInFrames={DURATION} fps={FPS} width={960} height={540} defaultProps={defaults} />
    <Composition id="Lab" component={Main} durationInFrames={40 * FPS} fps={FPS} width={960} height={540} defaultProps={{ ...defaults, variant: "lab" }} />
  </>
);
