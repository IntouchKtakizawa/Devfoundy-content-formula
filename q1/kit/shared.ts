import type * as THREE from "three";
/** Textures that outlive shots (environment map, glow sprite). disposeTree never frees these. */
export const SHARED = new Set<THREE.Texture>();
