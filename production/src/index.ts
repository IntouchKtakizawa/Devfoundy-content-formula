// Studio entry (all films). Render/still scripts use per-run entries from scripts/_entry.mjs instead.
import { registerRoot } from "remotion";
import { makeRoot } from "./Root";
import { VIDEOS } from "./registry";
registerRoot(makeRoot(VIDEOS));
