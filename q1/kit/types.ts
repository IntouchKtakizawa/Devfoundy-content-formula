import type * as THREE from "three";
import type { CamKey } from "../../components/core/camera";
import type { ReactNode } from "react";

export type FormatId = "short" | "long";
export const FORMATS: Record<FormatId, { w: number; h: number; fps: number; label: string }> = {
  short: { w: 1080, h: 1920, fps: 60, label: "9:16" },
  long: { w: 1920, h: 1080, fps: 60, label: "16:9" },
};

/** One spoken word with absolute time (seconds from video start, narration lead-in already included). */
export type Word = { w: string; s: number; e: number; sent: number };
export type Sentence = { text: string; s: number; e: number; first: number; last: number };
export type Timing = {
  id: string;
  /** "aligned" = measured from the final narration audio; "estimated" = from script length (pre-narration drafts) */
  source: "aligned" | "estimated";
  lead: number; // silence before narration starts
  speechEnd: number; // end of last word (absolute)
  total: number; // composition length in seconds (speech + tail)
  words: Word[];
  sentences: Sentence[];
};

export type Script = {
  id: string;
  title: string;
  /** Narration, one sentence (or short paragraph) per entry. Joined with a space for TTS. */
  sentences: string[];
  /** long-form only: section breaks (indices into sentences) so narration is generated in chunks */
  sections?: number[];
};

/** Authoring helper over a Timing: anchor visuals to the narration instead of hard-coded seconds. */
export class Timeline {
  constructor(readonly timing: Timing) {}
  get total() { return this.timing.total; }
  sentence(i: number) { const s = this.timing.sentences[Math.min(i, this.timing.sentences.length - 1)]; return { s: s.s, e: s.e }; }
  word(i: number) { const w = this.timing.words[Math.min(i, this.timing.words.length - 1)]; return { s: w.s, e: w.e }; }
  /** first word (case-insensitive, punctuation-stripped) matching `needle`, optionally the nth occurrence */
  find(needle: string, nth = 0) {
    const n = needle.toLowerCase().replace(/[^a-z0-9' ]/g, "").split(/\s+/).filter(Boolean);
    const ws = this.timing.words.map((w) => w.w.toLowerCase().replace(/[^a-z0-9']/g, ""));
    let hit = 0;
    for (let i = 0; i + n.length <= ws.length; i++) {
      if (n.every((x, k) => ws[i + k] === x)) {
        if (hit++ === nth) return { s: this.timing.words[i].s, e: this.timing.words[i + n.length - 1].e, index: i };
      }
    }
    throw new Error(`Timeline.find: "${needle}" #${nth} not in narration of ${this.timing.id}`);
  }
  /** seconds from start of sentence i to start of sentence j (for shot boundaries) */
  start(i: number) { return i <= 0 ? 0 : this.sentence(i).s - 0.12; }
  end(i: number) { return i >= this.timing.sentences.length - 1 ? this.timing.total : this.sentence(i + 1).s - 0.12; }
}

export type FormatInfo = { id: FormatId; w: number; h: number; fps: number; aspect: number; portrait: boolean };

export type ShotCtx = {
  renderer: THREE.WebGLRenderer;
  env: THREE.Texture;
  fmt: FormatInfo;
  T: Timeline;
  accent: string;
};

export type ShotInstance = {
  group: THREE.Object3D;
  /** camera keys in SHOT-LOCAL seconds (0 = shot start) */
  cam: CamKey[];
  /** called per motion-blur sub-sample with local time and absolute time; must be a pure function of time */
  update?: (local: number, abs: number) => void;
  dispose?: () => void;
};

export type Transition = "cut" | "flash" | "dip" | "whip" | "pulse";

export type ShotDef = {
  id: string;
  start: number;
  end: number;
  /** transition INTO this shot (applied around `start`) */
  trans?: Transition;
  build: (ctx: ShotCtx) => ShotInstance;
};

export type OverlayCtx = { t: number; T: Timeline; fmt: FormatInfo; accent: string };

export type MusicMeta = { bpm: number; root: number; mode: "minor" | "major" | "dorian" | "lydian" | "phrygian"; seed: number; hits: number[]; ticks: number[]; energy?: [number, number][] };

export type FilmDef = {
  id: string; // e.g. s001 or l01
  date: string; // YYYY-MM-DD publication date
  slug: string; // Title-Case-With-Dashes for the filename
  title: string;
  format: FormatId;
  accent: string; // hex
  script: Script;
  timing: Timing;
  /** absolute-time shots; use T helpers. First shot must start at 0, last must end at >= timing.total */
  shots: (T: Timeline) => ShotDef[];
  /** extra DOM kinetic typography / UI, pure function of ctx.t */
  overlay?: (c: OverlayCtx) => ReactNode;
  /** hide automatic karaoke captions (rare) */
  captions?: false | { y?: number; size?: number };
  music: (T: Timeline) => MusicMeta;
  grade?: { exposure?: number; vignette?: number; bloom?: number; grain?: number };
};
