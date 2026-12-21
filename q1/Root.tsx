import React from "react";
import { Composition } from "remotion";
import { makeHost, HostProps } from "./kit/FilmHost";
import { FORMATS } from "./kit/types";
import { FILMS } from "./generated/registry";

export const Root: React.FC = () => (
  <>
    {FILMS.map((film) => {
      const f = FORMATS[film.format];
      return (
        <Composition
          key={film.id}
          id={film.id}
          component={makeHost(film) as React.FC<any>}
          width={f.w}
          height={f.h}
          fps={f.fps}
          durationInFrames={Math.ceil(film.timing.total * f.fps)}
          defaultProps={{ subsamples: 8, overlay: true, audio: false } satisfies HostProps}
        />
      );
    })}
  </>
);
