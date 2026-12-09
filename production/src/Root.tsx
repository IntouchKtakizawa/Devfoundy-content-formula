import React from "react";
import { Composition } from "remotion";
import type { VideoMeta } from "./kit/types";
import { W, H, FPS } from "./kit/theme";

export type Entry = { meta: VideoMeta; Video: React.FC };

/** Build a Root for a given list of films (per-run entry files pass only the films being rendered). */
export const makeRoot = (videos: Entry[]): React.FC => () => (
  <>
    {videos.map(({ meta, Video }) => (
      <Composition key={meta.id} id={meta.id} component={Video} width={W} height={H} fps={FPS} durationInFrames={Math.round(meta.duration * FPS)} />
    ))}
  </>
);
