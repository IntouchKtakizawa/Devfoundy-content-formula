export { C, SCHOOL, FONT_SANS, FONT_SERIF, FONT_MONO, ACADEMY_URL } from "../../../components/brand/tokens";
export { clamp, lerp, inv, smooth, smoother, easeOutCubic, easeOutQuart, easeOutExpo, easeInCubic, easeInQuart, easeInOutCubic, easeInOutQuart, easeOutBack, win, mulberry32, wobble, hashString } from "../../../components/core/math";

export const W = 1080;
export const H = 1920;
export const FPS = 30;
/** Safe area for text/important UI so Reels/Shorts chrome never covers it (top ~250, bottom ~380, right rail ~120). */
export const SAFE = { left: 96, right: 984, top: 270, bottom: 1500, cx: 540, cy: 885 } as const;
