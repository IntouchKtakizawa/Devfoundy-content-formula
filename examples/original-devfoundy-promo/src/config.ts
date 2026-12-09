export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION = 1800; // 30 s

/** Scene boundaries in seconds; 120 BPM so every boundary lands on a beat (0.5 s). */
export const T = { s1: 0, s2: 4, s3: 10, s4: 18, s5: 25, end: 30 } as const;
export const BPM = 120;
