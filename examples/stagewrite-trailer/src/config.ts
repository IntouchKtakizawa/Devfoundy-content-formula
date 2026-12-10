import cues from "./cues.json";

/** One source of truth for timing: cues.json is written by scripts/mix.py, so picture and sound share the same table. */
export const CUES = cues as {
  bpm: number;
  duration: number;
  lines: { text: string; start: number; end: number }[];
  hits: Record<"idea" | "rise" | "reveal" | "drive" | "drop" | "final", number>;
  whoosh: number[];
};
export const FPS = 60;
export const DURATION_S = CUES.duration;
export const DURATION = Math.round(DURATION_S * FPS);
export const BEAT = 60 / CUES.bpm; // 0.5 s
export const H = CUES.hits;
export const line = (prefix: string) => {
  const l = CUES.lines.find((x) => x.text.startsWith(prefix));
  if (!l) throw new Error("missing VO line " + prefix);
  return l;
};

/** StageWrite 2 "Manuscript & Stage" identity, read from the app's src/index.css (origin/main). */
export const SW = {
  vermilion: "#d9431e",
  vermilionDark: "#ff5b36",
  amber: "#ffa25a",
  paper: "#f6f1e5",
  paperDeep: "#ece4d3",
  ink: "#1c1814",
  stage: "#0b0908",
  stageText: "#f6efe0",
  muted: "#a89c88",
  tonic: "#45c9ad",
  sub: "#f2bd4b",
  dom: "#ff5d7a",
  borrowed: "#a593ff",
} as const;
export const FONT_DISPLAY = '"Fraunces", Georgia, serif';
export const FONT_UI = '"Instrument Sans", "Helvetica Neue", sans-serif';
export const FONT_MONO = '"DM Mono", ui-monospace, Menlo, monospace';

/** The DevFoundy website, where the trailer is embedded (devfoundy-brand-ref README). */
export const SITE_URL = "devfoundy.github.io/DevFoundy";
