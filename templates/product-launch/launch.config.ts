import { ACADEMY_URL } from "../../components/brand/tokens";

/**
 * Everything you normally change for a new launch film. Edit this file, not the engine.
 * Timeline (derived in src/timeline.ts):  hook 0-4 s  ->  features 4 .. 4+featureSeconds  ->  finale (last 5 s)
 */
export const launch = {
  fps: 60,
  width: 1920,
  height: 1080,
  /** seconds spent flying past the floating panels (also sets total length: 4 + featureSeconds + 5) */
  featureSeconds: 6,
  hook: { before: "Ideas deserve to become ", accent: "reality." },
  /** one kinetic word per beat of the feature section; colour keys refer to brand tokens */
  words: [
    { text: "Build.", kind: "sans", color: "cream" },
    { text: "Learn.", kind: "serif", color: "blueLight" },
    { text: "Innovate.", kind: "sans", color: "orange" },
  ] as { text: string; kind: "sans" | "serif"; color: "cream" | "blueLight" | "orange" | "orangeSoft" }[],
  /** floating UI windows, alternating right/left of the flight path, nearest first (max 9 recommended) */
  panels: [
    { kind: "editor", file: "scoring.js", code: "export function score(answers) {\n  let total = 0;\n  for (const a of answers) {\n    if (a.correct) total += a.weight;\n  }\n  return total;\n}" },
    { kind: "tokens" },
    { kind: "terminal" },
    { kind: "components" },
    { kind: "graph" },
    { kind: "editor", file: "catalog.ts", code: "export interface Course {\n  id: string;\n  title: string;\n  status: \"published\" | \"draft\";\n}\n\nconst live = catalog.filter(\n  (c) => c.status === \"published\"\n);" },
  ] as ({ kind: "editor"; file: string; code: string } | { kind: "tokens" | "terminal" | "components" | "graph" })[],
  finale: {
    wordmark: "DevFoundy",
    tagline: ["Building ideas. ", "Creating opportunities."] as [string, string],
    url: ACADEMY_URL,
  },
  /** optional score in this template's public/ folder, e.g. "audio/theme.wav" (see docs/ASSET_LIBRARY.md) */
  audio: undefined as string | undefined,
};
export type LaunchConfig = typeof launch;
