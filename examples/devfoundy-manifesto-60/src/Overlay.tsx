import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF } from "../../../components/brand/tokens";
import { easeOutCubic, easeOutExpo, inv, smooth } from "../../../components/core/math";
import { Line, TAGS, TL, chapterAt } from "./config";

/**
 * Manifesto overlay. Pure 2D: opacity, 2D translate, clip-path and letter-spacing only. No 3D transforms, no
 * CSS blur, no will-change (those drop layers over WebGL in headless Chrome). Everything is a function of `t`.
 * The stage is a fixed 1920x1080 box scaled with CSS zoom so 4K output keeps the 1080p composition.
 */

const W = 1920, H = 1080;
const lines = TL.lines as Line[];

const vis = (l: Line, t: number, fi = 0.8, fo = 0.8) => smooth(inv(l.in, l.in + fi, t)) * (1 - smooth(inv(l.out - fo, l.out, t)));

const Scrim: React.FC<{ o: number; y?: string; h?: number; w?: number; x?: string }> = ({ o, y = "50%", h = 460, w = 1700, x = "50%" }) =>
  o <= 0.003 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        transform: "translate(-50%,-50%)",
        background: "radial-gradient(ellipse at center, rgba(13,12,17,0.62) 0%, rgba(13,12,17,0.34) 45%, rgba(13,12,17,0) 72%)",
        opacity: o,
      }}
    />
  );

const shadow = "0 2px 30px rgba(13,12,17,0.75)";

// ─────────────────────────────────────────────────────────────── styles

/** chapter 1: letter-spacing converges from wide air to a settled line */
const Tracked: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  const o = vis(l, t, 1.4, 1.1);
  const k = easeOutCubic(inv(l.in, l.in + 3.2, t));
  const ls = 0.55 - 0.49 * k;
  return (
    <>
      <Scrim o={o} y="80%" h={340} />
      <div
        style={{
          position: "absolute",
          left: 0,
          width: W,
          top: 800,
          textAlign: "center",
          fontFamily: FONT_SANS,
          fontWeight: 300,
          fontSize: 62,
          letterSpacing: `${ls}em`,
          color: C.cream,
          opacity: o,
          textShadow: shadow,
          whiteSpace: "nowrap",
        }}
      >
        {l.text}
      </div>
    </>
  );
};

/** chapter 2: serif italic, revealed by a soft left-to-right wipe */
const Wipe: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  const o = vis(l, t, 0.5, 0.9);
  const p = easeOutCubic(inv(l.in, l.in + 1.5, t));
  const edge = p * 112 - 6;
  const mask = `linear-gradient(90deg, #000 ${Math.max(0, edge - 12)}%, transparent ${edge}%)`;
  return (
    <>
      <Scrim o={o} y="79%" h={320} />
      <div style={{ position: "absolute", left: 0, width: W, top: 774, textAlign: "center", opacity: o }}>
        <div
          style={{
            display: "inline-block",
            fontFamily: FONT_SERIF,
            fontStyle: "italic",
            fontWeight: 400,
            fontSize: 88,
            color: C.cream,
            textShadow: shadow,
            WebkitMaskImage: mask,
            maskImage: mask,
            whiteSpace: "nowrap",
          }}
        >
          {l.text}
        </div>
        <div style={{ margin: "18px auto 0", height: 2, width: 260 * p, background: C.orange, opacity: 0.9 }} />
      </div>
    </>
  );
};

/** chapter 3 prelude: each word rises out of a mask */
const Rise: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  const words = l.text.split(" ");
  const o = 1 - smooth(inv(l.out - 0.7, l.out, t));
  return (
    <>
      <Scrim o={vis(l, t, 0.4, 0.7)} x="26%" y="80%" w={1300} h={300} />
      <div style={{ position: "absolute", left: 120, top: 800, display: "flex", flexWrap: "nowrap", gap: 22, opacity: o }}>
        {words.map((w, i) => {
          const k = easeOutExpo(inv(l.in + i * 0.1, l.in + i * 0.1 + 0.9, t));
          return (
            <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: 14, lineHeight: 1.15 }}>
              <span
                style={{
                  display: "inline-block",
                  transform: `translateY(${(1 - k) * 110}%)`,
                  fontFamily: FONT_SANS,
                  fontWeight: 700,
                  fontSize: 74,
                  letterSpacing: "-0.02em",
                  color: C.cream,
                  textShadow: shadow,
                }}
              >
                {w}
              </span>
            </span>
          );
        })}
      </div>
    </>
  );
};

const GROUPS = (g?: string) => lines.filter((l) => l.style === "slam" && g && l.group === g);

/** a single beat-locked word that slams in; FAIL splits into red/blue. Lines in a group show a small progress ticker. */
const Slam: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  const age = t - l.in;
  const dur = l.out - l.in;
  const o = 1 - smooth(inv(l.out - 0.14, l.out, t));
  const k = easeOutExpo(inv(0, 0.2, age));
  const scale = 1.24 - 0.24 * k;
  const fail = l.text.startsWith("FAIL");
  const split = fail ? Math.exp(-age * 5) * 18 : Math.exp(-age * 9) * 4;
  const col = l.text.startsWith("REBUILD") || l.text.startsWith("BUILD") ? C.orange : C.cream;
  const sz = l.size ?? (l.text.length > 8 ? 196 : 250);
  const grp = GROUPS(l.group);
  const idx = grp.findIndex((g) => g.id === l.id);
  void dur;
  return (
    <>
      <Scrim o={o * 0.85} y="50%" h={sz * 2.2} w={1800} />
      <div style={{ position: "absolute", left: 0, width: W, top: 540 - sz * 0.55, textAlign: "center", opacity: o * smooth(inv(0, 0.04, age)) }}>
        <div style={{ position: "relative", display: "inline-block", transform: `scale(${scale})`, fontFamily: FONT_SANS, fontWeight: 800, fontSize: sz, letterSpacing: "-0.035em", lineHeight: 1, color: col, whiteSpace: "nowrap" }}>
          {split > 0.3 ? (
            <>
              <span style={{ position: "absolute", left: -split, top: 0, color: "#ff2d55", opacity: 0.75, mixBlendMode: "screen" }}>{l.text}</span>
              <span style={{ position: "absolute", left: split, top: 0, color: "#3b6dff", opacity: 0.75, mixBlendMode: "screen" }}>{l.text}</span>
            </>
          ) : null}
          <span style={{ position: "relative", textShadow: shadow }}>{l.text}</span>
        </div>
      </div>
      {grp.length > 1 ? (
        <div style={{ position: "absolute", left: 0, width: W, top: 800, display: "flex", justifyContent: "center", gap: 46, fontFamily: FONT_MONO, fontSize: 19, letterSpacing: "0.24em", opacity: o }}>
          {grp.map((w, i) => (
            <span key={w.id} style={{ color: i === idx ? C.orange : C.cream, opacity: i <= idx ? (i === idx ? 1 : 0.55) : 0.2 }}>
              {String(i + 1).padStart(2, "0")} {w.text.replace(".", "")}
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
};

const STACK = lines.filter((l) => l.style === "stack");

/** chapter 4: statements accumulate bottom-left with a mono counter */
const Stack: React.FC<{ t: number }> = ({ t }) => {
  const live = STACK.filter((l) => t >= l.in && t < l.out);
  if (!live.length) return null;
  const fade = 1 - smooth(inv(STACK[STACK.length - 1].out - 1, STACK[STACK.length - 1].out, t));
  const n = live.length;
  return (
    <>
      <Scrim o={0.9 * fade} x="22%" y="84%" w={1200} h={420} />
      <div style={{ position: "absolute", left: 110, top: 1080 - 110 - n * 82 - 40, opacity: fade }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: "0.26em", color: C.orange, marginBottom: 16, opacity: smooth(inv(live[0].in, live[0].in + 0.6, t)) }}>
          {String(n).padStart(2, "0")} / {String(STACK.length).padStart(2, "0")}
        </div>
        {live.map((l, i) => {
          const k = easeOutExpo(inv(l.in, l.in + 1.0, t));
          const newest = i === live.length - 1;
          return (
            <div
              key={l.id}
              style={{
                fontFamily: FONT_SANS,
                fontWeight: newest ? 700 : 500,
                fontSize: 58,
                letterSpacing: "-0.015em",
                height: 82,
                color: C.cream,
                opacity: k * (newest ? 1 : 0.52),
                transform: `translateY(${(1 - k) * 36}px)`,
                textShadow: shadow,
                whiteSpace: "nowrap",
              }}
            >
              {l.text}
            </div>
          );
        })}
      </div>
    </>
  );
};

/** chapter 5: a slow per-character resolve at the lower third */
const Drift: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  const o = 1 - smooth(inv(l.out - 0.9, l.out, t));
  const chars = Array.from(l.text);
  const strong = l.text.startsWith("We are here");
  return (
    <>
      <Scrim o={vis(l, t, 0.6, 0.9)} y="82%" h={300} />
      <div style={{ position: "absolute", left: 0, width: W, top: 800, textAlign: "center", opacity: o, whiteSpace: "pre" }}>
        {chars.map((ch, i) => {
          const s = l.in + i * 0.038;
          const k = smooth(inv(s, s + 0.7, t));
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                opacity: k,
                transform: `translateY(${(1 - k) * 14}px)`,
                fontFamily: strong ? FONT_SANS : FONT_SERIF,
                fontStyle: strong ? "normal" : "italic",
                fontWeight: strong ? 700 : 400,
                fontSize: strong ? 74 : 70,
                color: strong ? C.cream : C.cream,
                textShadow: shadow,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
    </>
  );
};

/** the last line: wide-set, per-word, one orange rule */
const Closing: React.FC<{ l: Line; t: number }> = ({ l, t }) => {
  const words = l.text.split(" ");
  const fade = 1 - smooth(inv(l.out - 0.5, l.out, t));
  const rule = easeOutCubic(inv(l.in + 0.9, l.in + 2.0, t));
  return (
    <>
      <Scrim o={smooth(inv(l.in, l.in + 1, t)) * fade * 0.8} y="80%" h={420} />
      <div style={{ position: "absolute", left: 0, width: W, top: 842, textAlign: "center", opacity: fade }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 54, letterSpacing: "-0.02em", color: C.cream, textShadow: shadow, opacity: smooth(inv(l.in - 1.6, l.in - 0.6, t)), marginBottom: 14 }}>DevFoundy</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 28 }}>
          {words.map((w, i) => {
            const k = smooth(inv(l.in + i * 0.28, l.in + i * 0.28 + 0.7, t));
            return (
              <span key={i} style={{ opacity: k, transform: `translateY(${(1 - k) * 12}px)`, fontFamily: FONT_SANS, fontWeight: 300, fontSize: 38, letterSpacing: "0.16em", textTransform: "uppercase", color: i === words.length - 1 ? C.orange : C.cream, textShadow: shadow }}>
                {w}
              </span>
            );
          })}
        </div>
        <div style={{ margin: "18px auto 0", height: 2, width: 420 * rule, background: C.orange, opacity: 0.85 }} />
        <div style={{ marginTop: 26, fontFamily: FONT_MONO, fontSize: 24, letterSpacing: "0.32em", textTransform: "uppercase", color: C.cream, opacity: 0.9 * smooth(inv(l.in + 1.5, l.in + 2.1, t)), textShadow: shadow }}>Start building today</div>
      </div>
    </>
  );
};

/** small chapter tag, top-left, mono */
const Tag: React.FC<{ t: number }> = ({ t }) => {
  const i = chapterAt(t);
  const ch = TAGS[i];
  const a = ch.a + 0.5, b = Math.min(ch.b - 0.2, ch.a + 3.6);
  const o = smooth(inv(a, a + 0.7, t)) * (1 - smooth(inv(b - 0.8, b, t)));
  if (o <= 0.003) return null;
  return (
    <div style={{ position: "absolute", left: 96, top: 84, opacity: o, fontFamily: FONT_MONO, fontSize: 18, letterSpacing: "0.3em", color: C.cream, textTransform: "uppercase" }}>
      <span style={{ color: C.orange }}>{ch.n}</span>
      <span style={{ display: "inline-block", width: 44, height: 1, background: C.cream, opacity: 0.5, margin: "0 16px 5px" }} />
      {ch.label}
    </div>
  );
};

export const Overlay: React.FC<{ t: number; w: number; h: number }> = ({ t, w }) => {
  const q = w / W;
  const active = lines.filter((l) => l.style !== "world" && l.style !== "stack" && t >= l.in - 0.01 && t < l.out + 0.05);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zoom: q, overflow: "hidden", pointerEvents: "none" }}>
      <Tag t={t} />
      {active.map((l) => {
        switch (l.style) {
          case "tracked":
            return <Tracked key={l.id} l={l} t={t} />;
          case "wipe":
            return <Wipe key={l.id} l={l} t={t} />;
          case "rise":
            return <Rise key={l.id} l={l} t={t} />;
          case "drift":
            return <Drift key={l.id} l={l} t={t} />;
          case "slam":
            return <Slam key={l.id} l={l} t={t} />;
          case "closing":
            return <Closing key={l.id} l={l} t={t} />;
          default:
            return null;
        }
      })}
      <Stack t={t} />
    </div>
  );
};

void easeOutCubic;
