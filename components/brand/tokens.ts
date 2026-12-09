/**
 * DevFoundy brand tokens. Verified source: lifted (during the original promo build) from the Academy's
 * academy/assets/css/tokens.css and the studio palette. Treat this file as the one place colours/fonts live.
 */
export const C = {
  paper: "#faf8f1",
  surface: "#fffdf6",
  panel: "#eeece3",
  ink: "#212023",
  inkSoft: "#3a383d",
  muted: "#5c585b",
  line: "#cbc7bc",
  blue: "#3339a9",
  blueLight: "#c0bbff",
  band: "#292e93",
  orange: "#fb633e",
  orangeSoft: "#ffb482",
  night: "#0d0c11",
  night2: "#1a191e",
  nightLine: "#524e57",
  cream: "#f7f2e4",
} as const;

export const SCHOOL = {
  ai: "#ae9de9",
  programming: "#c7db7b",
  cs: "#8fb7ef",
  creative: "#f398aa",
  professional: "#f2c36b",
  education: "#7fd1b9",
} as const;
export type SchoolId = keyof typeof SCHOOL;

export const FONT_SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
export const FONT_SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
export const FONT_MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export const ACADEMY_URL = "https://devfoundyacadamy.is-cool.dev/"; // spelling is intentional, exactly as supplied by the brand owner
