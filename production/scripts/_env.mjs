// Shared render environment. Remotion's downloaded chrome-headless-shell (v158) never loads the root on this machine;
// system Google Chrome works. Override with CHROME_PATH.
import path from "node:path";
export const root = path.resolve(import.meta.dirname, "../..");
export const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const GL = "angle";
