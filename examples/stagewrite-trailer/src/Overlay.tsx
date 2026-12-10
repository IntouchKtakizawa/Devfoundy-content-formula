import React from "react";
import { clamp, easeInCubic, easeOutBack, easeOutExpo, inv, smooth, win } from "../../../components/core/math";
import { C } from "../../../components/brand/tokens";
import { BEAT, FONT_DISPLAY, FONT_MONO, FONT_UI, H, line, SITE_URL, SW } from "./config";

/** A word run: plain words in cream, `*accent*` words in StageWrite vermilion italic (the app's hero style). */
type Run = { text: string; accent?: boolean };
const parse = (s: string): Run[] => s.split(/(\*[^*]+\*)/).filter(Boolean).map((p) => (p.startsWith("*") ? { text: p.slice(1, -1), accent: true } : { text: p }));

/** Per-letter kinetic line. Pure function of t. Letters rise out of a 3D tilt with blur; exit drifts up and blurs. */
const Line: React.FC<{ t: number; at: number; out: number; text: string; size: number; weight?: number; stagger?: number; color?: string; italicAll?: boolean; tracking?: number; font?: string; align?: "center" | "left" }> = ({
  t, at, out, text, size, weight = 600, stagger = 0.018, color = SW.stageText, italicAll = false, tracking = -0.025, font = FONT_DISPLAY, align = "center",
}) => {
  if (t < at - 0.05 || t > out + 0.9) return null;
  const runs = parse(text);
  const total = runs.reduce((n, r) => n + r.text.length, 0);
  let i = 0;
  return (
    <div style={{ textAlign: align, whiteSpace: "normal", lineHeight: 1.06 }}>
      {runs.map((r, ri) => (
        <span key={ri} style={{ fontFamily: font, fontSize: size, fontWeight: r.accent ? 500 : weight, fontStyle: r.accent || italicAll ? "italic" : "normal", color: r.accent ? SW.vermilionDark : color, letterSpacing: `${tracking}em`, textShadow: "0 2px 18px rgba(7,6,8,0.65), 0 0 2px rgba(7,6,8,0.4)", fontVariationSettings: font === FONT_DISPLAY ? `"opsz" 144, "SOFT" 30, "WONK" ${r.accent ? 1 : 0}` : undefined }}>
          {r.text.split(/( )/).filter(Boolean).map((word, wi) =>
            word === " " ? (i++, " ") : (
              // Words never break internally: letters are inline-blocks, so without this wrapper the browser may wrap mid-word.
              <span key={wi} style={{ whiteSpace: "nowrap" }}>
                {Array.from(word).map((ch, ci) => {
                  const k = i++;
                  const e = easeOutExpo(clamp((t - at - k * stagger) / 0.85));
                  const x = easeInCubic(clamp((t - out - (total - k) * stagger * 0.35) / 0.45));
                  const y = (1 - e) * 0.5 * size - x * 0.3 * size;
                  const blur = (1 - e) * 10 + x * 8;
                  return (
                    <span key={ci} style={{ display: "inline-block", transform: `translate(0px,${y}px) scale(${1 - (1 - e) * 0.09},${(1 - (1 - e) * 0.09) * Math.cos((((1 - e) * -55 + x * 30) * Math.PI) / 180)})`, transformOrigin: "50% 100%", opacity: smooth(clamp(e * 2)) * (1 - x), filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
                      {ch}
                    </span>
                  );
                })}
              </span>
            ),
          )}
        </span>
      ))}
    </div>
  );
};

/** Small mono feature tag, StageWrite's own eyebrow style ("WRITE · C MAJOR · POP"). */
const Tag: React.FC<{ t: number; a: number; b: number; label: string; detail: string; s: number; pos: React.CSSProperties }> = ({ t, a, b, label, detail, s, pos }) => {
  const o = smooth(inv(a, a + 0.3, t)) * (1 - smooth(inv(b - 0.25, b, t)));
  if (o < 0.003) return null;
  const e = easeOutExpo(inv(a, a + 0.6, t));
  return (
    <div style={{ position: "absolute", ...pos, opacity: o, transform: `translateX(${(1 - e) * -24 * s}px)`, display: "flex", alignItems: "center", gap: 14 * s, fontFamily: FONT_MONO, fontSize: 22 * s, letterSpacing: "0.16em", textTransform: "uppercase", color: SW.muted }}>
      <span style={{ width: 30 * s, height: 2 * s, background: SW.vermilionDark, display: "inline-block" }} />
      <span style={{ color: SW.stageText }}>{label}</span>
      <span style={{ color: SW.muted }}>{detail}</span>
    </div>
  );
};

/** DevFoundy mark (orange tile + four bars, as components/scene/ui.ts drawMark) — bars rotate into place. */
const DevFoundyMark: React.FC<{ t: number; at: number; size: number }> = ({ t, at, size }) => {
  const k = easeOutExpo(inv(at, at + 0.9, t));
  const tile = easeOutBack(inv(at - 0.1, at + 0.45, t), 1.6);
  return (
    <svg width={size} height={size} viewBox="-24 -24 48 48" style={{ display: "block", overflow: "visible" }}>
      <rect x={-24} y={-24} width={48} height={48} fill={C.orange} transform={`scale(${Math.max(0.001, tile)})`} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={-3} y={-18} width={6} height={36} fill="#201f22" transform={`rotate(${(i * 45) * k + (1 - k) * -90}) scale(1 ${0.2 + 0.8 * k})`} opacity={smooth(inv(at + i * 0.06, at + 0.3 + i * 0.06, t))} />
      ))}
    </svg>
  );
};

const Wordmark: React.FC<{ t: number; at: number; size: number }> = ({ t, at, size }) => (
  <Line t={t} at={at} out={1e9} text={"StageWrite *Studio*"} size={size} weight={700} stagger={0.03} tracking={-0.035} />
);

export const Overlay: React.FC<{ t: number; w: number; h: number }> = ({ t, w, h }) => {
  const P = h > w;
  const s = P ? w / 1080 : h / 1080; // type scale
  const box = (top: number, children: React.ReactNode, extra: React.CSSProperties = {}) => (
    <div style={{ position: "absolute", left: P ? 70 * s : 0, right: P ? 70 * s : 0, top: top * h, display: "flex", justifyContent: "center", ...extra }}>{children}</div>
  );
  const L = (p: string) => line(p);
  const lo = P ? 0.74 : 0.78; // lower third
  const vo = (prefix: string, text: string, size: number, top = lo, hold = 0.25) => {
    const l = L(prefix);
    return box(top, <Line t={t} at={l.start - 0.08} out={l.end + hold} text={text} size={size * s} />);
  };
  const fin = H.final;
  const scrimO = smooth(inv(0.5, 1.0, t));
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/* hero line sits over the light UI: a centred horizontal band of shade, keyed to the line's own window */}
      <div style={{ position: "absolute", inset: 0, opacity: win(t, 50.4, 50.9, 52.3, 52.9) * 0.85, background: "radial-gradient(ellipse 70% 22% at 50% 50%, rgba(7,6,8,0.8) 0%, rgba(7,6,8,0.45) 55%, rgba(7,6,8,0) 100%)" }} />
      {/* soft scrim behind lower-third type so it reads over bright UI */}
      <div style={{ position: "absolute", inset: 0, opacity: scrimO * 0.7, background: P ? "linear-gradient(to bottom, rgba(7,6,8,0.75) 0%, rgba(7,6,8,0) 22%, rgba(7,6,8,0) 62%, rgba(7,6,8,0.8) 100%)" : t > 31.9 && t < 41.5 ? "linear-gradient(to bottom, rgba(7,6,8,0.8) 0%, rgba(7,6,8,0) 22%, rgba(7,6,8,0) 80%, rgba(7,6,8,0.6) 100%)" : "linear-gradient(to bottom, rgba(7,6,8,0) 55%, rgba(7,6,8,0.75) 100%)" }} />

      {/* 0–8 — the opening */}
      {vo("Before the first note", "Before the first note.", 46, lo, 0.1)}
      {vo("Before the first chord", "Before the first chord.", 46, lo, 0.1)}
      {vo("Before the world", "Before the world hears anything…", 46, lo, 0.2)}
      {box(P ? 0.4 : 0.38, <Line t={t} at={L("There is an idea").start} out={10.1} text={"There is an *idea*."} size={(P ? 120 : 128) * s} weight={700} stagger={0.04} />)}
      {vo("But ideas", "Ideas were never meant to stay *silent*.", 58, lo, 0.35)}

      {/* 16–25 — rising */}
      {vo("Music isn't", "Music isn't built by limitations.", 60, P ? 0.42 : 0.43, 0.05)}
      {vo("It's built", "It's built by *imagination*.", 78, P ? 0.42 : 0.43, 0.4)}
      {vo("So why", "So why should your tools stand in its way?", 58, lo, 0.35)}

      {/* 25–32 — reveal */}
      {box(P ? 0.24 : 0.2, <div style={{ opacity: smooth(inv(25.0, 25.3, t)) * (1 - smooth(inv(H.reveal - 0.1, H.reveal + 0.1, t))), fontFamily: FONT_MONO, fontSize: 26 * s, letterSpacing: "0.5em", color: SW.muted, textTransform: "uppercase" }}>Introducing</div>)}
      {t > H.reveal - 0.1 && t < 29.6 && box(P ? 0.66 : 0.71, <div style={{ opacity: 1 - smooth(inv(28.9, 29.5, t)) }}><Wordmark t={t} at={H.reveal + 0.05} size={(P ? 112 : 120) * s} /></div>)}
      {t < 31.6 && vo("A new space", "A new space for musical creation.", 40, P ? 0.79 : 0.86, 0.6)}

      {/* 32–45 — features (VO as captions, feature tags show what's on screen) */}
      {vo("Where complexity", "Where complexity becomes *clarity*.", 54, P ? 0.08 : 0.065, 0.3)}
      {vo("Where imagination", "Where imagination becomes *composition*.", 54, P ? 0.08 : 0.065, 0.3)}
      {vo("And where silence", "And where silence becomes something *extraordinary*.", 50, P ? 0.08 : 0.065, 0.2)}
      <Tag t={t} a={32.1} b={34.95} s={s} label="Write" detail="genre · mood · generate · lock" pos={P ? { left: 70 * s, bottom: 120 * s } : { left: 96 * s, bottom: 70 * s }} />
      <Tag t={t} a={35.1} b={36.6} s={s} label="Edit" detail="diagrams · try-instead ideas" pos={P ? { left: 70 * s, bottom: 120 * s } : { left: 96 * s, bottom: 70 * s }} />
      <Tag t={t} a={36.7} b={38.45} s={s} label="Band" detail="16-step drums · instruments · mixer" pos={P ? { left: 70 * s, bottom: 120 * s } : { left: 96 * s, bottom: 70 * s }} />
      <Tag t={t} a={38.6} b={41.4} s={s} label="Play" detail="desktop · phone · offline" pos={P ? { left: 70 * s, bottom: 120 * s } : { left: 96 * s, bottom: 70 * s }} />
      {(["Imagine.", "Compose.", "Create."] as const).map((wd, i) => {
        const a = 41.5 + i * 2 * BEAT;
        return <React.Fragment key={wd}>{box(P ? 0.43 : 0.42, <Line t={t} at={a} out={i === 2 ? 44.9 : a + 0.78} text={wd} size={(P ? 150 : 170) * s} weight={700} stagger={0.025} />)}</React.Fragment>;
      })}

      {/* 45–53 — the drop */}
      {vo("Don't just", "Don't just write music.", 64, P ? 0.14 : lo, 0.4)}
      {vo("Give your ideas", "Give your ideas a *voice*.", 72, P ? 0.14 : lo, 0.3)}
      {box(P ? 0.4 : 0.44, (
        <div style={{ display: "flex", flexDirection: P ? "column" : "row", alignItems: "center", gap: (P ? 6 : 34) * s }}>
          {["Your ideas.", "Your music.", "Your *studio*."].map((p, i) => (
            <Line key={p} t={t} at={50.75 + i * BEAT} out={52.3} text={p} size={(P ? 96 : 84) * s} weight={650} />
          ))}
        </div>
      ))}

      {/* 52.8–60 — closing */}
      {vo("StageWrite Studio.", "StageWrite *Studio*.", 60, P ? 0.7 : 0.74, 0.15)}
      {box(P ? 0.7 : 0.74, <Line t={t} at={L("Make the unheard").start - 0.05} out={fin - 0.5} text={"Make the *unheard*, heard."} size={(P ? 80 : 74) * s} weight={600} stagger={0.03} />)}
      {t > fin - 0.05 && box(P ? 0.64 : 0.665, <Wordmark t={t} at={fin + 0.3} size={(P ? 118 : 104) * s} />)}
      {t > fin + 0.4 && box(P ? 0.73 : 0.775, (
        <div style={{ opacity: smooth(inv(fin + 0.4, fin + 1.0, t)), fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 38 * s, color: SW.muted, fontVariationSettings: '"opsz" 72' }}>Make the unheard, heard.</div>
      ))}
      {t > 57.4 && box(P ? 0.84 : 0.875, (
        <div style={{ display: "flex", alignItems: "center", gap: 22 * s, opacity: smooth(inv(57.5, 57.9, t)), transform: `translateY(${(1 - easeOutExpo(inv(57.5, 58.3, t))) * 18 * s}px)` }}>
          <DevFoundyMark t={t} at={57.55} size={46 * s} />
          <span style={{ fontFamily: FONT_UI, fontWeight: 500, fontSize: 30 * s, color: SW.stageText, letterSpacing: "0.01em" }}>Developed by <b style={{ fontWeight: 700 }}>DevFoundy</b></span>
          <span style={{ width: 1, height: 30 * s, background: "rgba(246,239,224,0.3)", margin: `0 ${6 * s}px` }} />
          <span style={{ fontFamily: FONT_MONO, fontSize: 26 * s, color: SW.muted, opacity: smooth(inv(58.0, 58.5, t)) }}>{SITE_URL}</span>
        </div>
      ), P ? { flexDirection: "column", alignItems: "center" } : {})}
    </div>
  );
};
