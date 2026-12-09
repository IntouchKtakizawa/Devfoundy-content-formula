import React from "react";
import { C, FONT_MONO, ACADEMY_URL, clamp, easeOutExpo, easeOutBack, smooth } from "./theme";
import { useT } from "./time";
import { Mark, Wordmark } from "./Mark";
import { Kinetic } from "./Text";

/** Closing 3-6 s: mark assembles, wordmark, one line of tagline/CTA, optional academy URL pill. Place inside a <Scene>. */
export const EndCard: React.FC<{ at: number; tagline?: string; cta?: string; url?: boolean }> = ({ at, tagline = "Learn something new every day.", cta, url }) => {
  const t = useT();
  const m = easeOutBack(clamp((t - at) / 0.9), 1.1);
  const spin = (1 - easeOutExpo(clamp((t - at) / 1.1))) * -120;
  const w = easeOutExpo(clamp((t - at - 0.35) / 0.8));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", transform: `scale(${m})`, opacity: smooth(clamp((t - at) / 0.3)) }}>
        <Mark size={210} spin={spin} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 900, display: "flex", justifyContent: "center", opacity: smooth(clamp(w * 1.5)), transform: `translateY(${(1 - w) * 30}px)` }}>
        <Wordmark size={138} />
      </div>
      <Kinetic text={tagline} at={at + 0.8} size={54} weight={600} accent={C.blueLight} color="#d8d3de" style={{ position: "absolute", left: 0, right: 0, top: 1090 }} stagger={0.05} />
      {cta && <Kinetic text={cta} at={at + 1.5} size={44} weight={700} accent={C.orangeSoft} color={C.cream} style={{ position: "absolute", left: 0, right: 0, top: 1190 }} stagger={0.05} />}
      {url && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1290, display: "flex", justifyContent: "center", opacity: smooth(clamp((t - at - 1.8) / 0.6)) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 30px", border: "1.5px solid rgba(247,242,228,0.55)", borderRadius: 999, background: "rgba(13,12,17,0.55)", fontFamily: FONT_MONO, fontSize: 28, color: C.cream }}>
            <span style={{ width: 13, height: 13, background: C.orange, display: "inline-block" }} />
            {ACADEMY_URL.replace(/^https:\/\//, "").replace(/\/$/, "")}
          </div>
        </div>
      )}
    </div>
  );
};
