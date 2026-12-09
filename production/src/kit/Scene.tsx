import React, { createContext, useContext } from "react";
import { W, H, clamp, easeOutExpo, easeInCubic, smooth } from "./theme";
import { useT } from "./time";

const SceneCtx = createContext({ a: 0, b: 1, lt: 0, p: 0, dur: 1 });
/** Local scene time `lt` (s since scene start), progress `p` (0..1), duration `dur`. */
export const useScene = () => useContext(SceneCtx);

/**
 * A scene occupies [a,b] seconds. It enters by pushing forward out of depth (rotateX + blur) and exits by flying toward
 * the camera. `enter`/`exit` seconds are the transition lengths; set `enter={0}` for the first scene.
 */
export const Scene: React.FC<{ a: number; b: number; enter?: number; exit?: number; children: React.ReactNode; style?: React.CSSProperties; flat?: boolean }> = ({ a, b, enter = 0.55, exit = 0.4, children, style, flat }) => {
  const t = useT();
  if (t < a - 0.01 || t > b + exit * 0.05) return null;
  const e = enter > 0 ? easeOutExpo(clamp((t - a) / enter)) : 1;
  const x = easeInCubic(clamp((t - (b - exit)) / exit));
  const o = smooth(clamp(e * 1.8)) * (1 - smooth(clamp(x * 1.1)));
  const z = (1 - e) * -420 + x * 380;
  const rx = (1 - e) * 10 - x * 6;
  const blur = (1 - e) * 10 + x * 12;
  return (
    <SceneCtx.Provider value={{ a, b, lt: t - a, p: clamp((t - a) / (b - a)), dur: b - a }}>
      <div style={{ position: "absolute", inset: 0, perspective: 1600, perspectiveOrigin: "50% 45%", opacity: o, ...style }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: flat ? "flat" : "preserve-3d", transform: `translate3d(0,0,${z}px) rotateX(${rx}deg)`, filter: blur > 0.5 ? `blur(${blur}px)` : undefined }}>{children}</div>
      </div>
    </SceneCtx.Provider>
  );
};

export { W, H };
