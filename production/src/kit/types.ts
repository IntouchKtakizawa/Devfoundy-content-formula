export type VideoMeta = {
  id: string; // "d03"
  day: number;
  date: string; // "2026-12-03"
  slug: string; // "Why-Hexadecimal"  -> file 2026-12-03_Why-Hexadecimal.mp4
  title: string; // on-screen/working title
  category: string;
  style: string;
  duration: number; // seconds
  bpm: number; // scene boundaries should sit on beats of this tempo
  root: number; // MIDI root note of the score (e.g. 45 = A2)
  mode: "minor" | "major" | "dorian" | "lydian" | "phrygian";
  accent: string; // hex accent colour for this film's backdrop / diagrams
  hits: number[]; // seconds: impact + riser (scene changes, reveals)
  ticks: number[]; // seconds: small UI pops (text beats, counters)
  energy?: [number, number][]; // optional [t, 0..1] keyframes for music intensity
  seed: number;
};
