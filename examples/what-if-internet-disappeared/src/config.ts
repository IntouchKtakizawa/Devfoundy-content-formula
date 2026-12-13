import tl from "./timeline.json";

export const FPS = tl.fps;
export const DURATION_S = tl.duration;
export const DURATION = Math.round(FPS * DURATION_S);
export type SceneInfo = { id: string; title: string; a: number; b: number; vo: number; voDur: number };
export const SCENES = tl.scenes as SceneInfo[];
export const TITLE = tl.title as { a: number; b: number };
export const OUTRO = tl.outro as { a: number; b: number };
export const WORDS = tl.words as unknown as Record<string, [string, number, number][]>;
export const sceneInfo = (id: string) => SCENES.find((s) => s.id === id)!;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/**
 * GLOBAL time (seconds) at which the narrator STARTS saying `word` (nth occurrence, default first) in scene `sc` ("s1".."s9").
 * Key your visual beats to the real narration with this; a re-take then only needs build_timeline.py re-run.
 * Throws if the word is absent so a typo can never silently desync a shot.
 */
export const cue = (sc: string, word: string, nth = 0): number => {
  const ws = WORDS[sc].filter((w) => norm(w[0]) === norm(word));
  if (ws.length <= nth) throw new Error(`cue: "${word}" #${nth} not found in ${sc}`);
  return ws[nth][1];
};
/** time the word ENDS */
export const cueEnd = (sc: string, word: string, nth = 0): number => {
  const ws = WORDS[sc].filter((w) => norm(w[0]) === norm(word));
  if (ws.length <= nth) throw new Error(`cueEnd: "${word}" #${nth} not found in ${sc}`);
  return ws[nth][2];
};
/** 0..1 "is the narrator speaking right now" envelope for mouths of on-screen narration-less ambience — not used for the narrator (off-screen). */
export const speaking = (sc: string, t: number) => WORDS[sc].some((w) => t >= w[1] - 0.02 && t <= w[2] + 0.05);

/** global fade from/to black (first frames, and the end of scene 1 → title card is handled by scene grade) */
export const globalFade = (t: number) => Math.min(1, Math.max(0, t / 0.6)) * Math.min(1, Math.max(0, (DURATION_S - t) / 0.5));
