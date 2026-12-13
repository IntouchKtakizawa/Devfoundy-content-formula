import React from "react";
import { C, FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";
import { clamp, easeOutExpo, inv, smooth } from "../../../components/core/math";
import { OUTRO, TITLE } from "./config";
import { CUES } from "./subtitles";

const W = 1920, H = 1080;
const outline = "0 0 3px rgba(0,0,0,0.95), 0 1px 4px rgba(0,0,0,0.8), 0 0 12px rgba(0,0,0,0.55)";

/** The DevFoundy mark (official 48-unit geometry): orange tile, four dark bars at 0/45/90/135°. */
export const Mark: React.FC<{ size: number; spin?: number; draw?: number }> = ({ size, spin = 0, draw = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ display: "block" }}>
    <rect width="48" height="48" fill={C.orange} opacity={clamp(draw * 3)} />
    <g fill="#201f22" transform={`translate(24 24) rotate(${spin})`}>
      {[0, 45, 90, 135].map((r, i) => {
        const k = smooth(clamp(draw * 1.6 - i * 0.18));
        return <rect key={r} x={-3} y={-18 * k} width={6} height={36 * k} transform={`rotate(${r})`} />;
      })}
    </g>
  </svg>
);

const Subtitle: React.FC<{ t: number }> = ({ t }) => {
  const c = CUES.find((q) => t >= q.a && t < q.b);
  if (!c) return null;
  const fade = smooth(clamp((t - c.a) / 0.12)) * smooth(clamp((c.b - t) / 0.12));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 74, textAlign: "center", opacity: fade, fontFamily: FONT_SANS, fontSize: 38, fontWeight: 500, color: "#fff", textShadow: outline, letterSpacing: "0.01em" }}>
      {c.words.map((w, i) => {
        const on = t >= w.s - 0.02;
        return (
          <span key={i} style={{ fontWeight: w.em ? 700 : 500, color: w.em ? "#fff7ec" : "#fff", opacity: on ? 1 : 0.62, marginRight: i === c.words.length - 1 ? 0 : 11 }}>{w.w}</span>
        );
      })}
    </div>
  );
};

/** Title reveal on black: mark draws in, "DEVFOUNDY ORIGINALS", then the episode title. ~4.2 s. */
const TitleCard: React.FC<{ t: number }> = ({ t }) => {
  if (t < TITLE.a - 0.4 || t > TITLE.b + 0.5) return null;
  const u = t - TITLE.a;
  const bg = smooth(inv(TITLE.a - 0.4, TITLE.a, t)) * (1 - smooth(inv(TITLE.b - 0.1, TITLE.b + 0.5, t)));
  const mark = smooth(inv(0.2, 1.1, u));
  const brand = smooth(inv(0.75, 1.35, u));
  const words = "WHAT IF THE INTERNET DISAPPEARED?".split(" ");
  return (
    <div style={{ position: "absolute", inset: 0, background: `rgba(6,6,9,${bg})`, opacity: bg > 0.001 ? 1 : 0 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", flexDirection: "column", alignItems: "center", gap: 26, opacity: smooth(inv(0, 0.3, u)) }}>
        <div style={{ opacity: mark, transform: `scale(${0.88 + 0.12 * easeOutExpo(inv(0.2, 1.4, u))})` }}><Mark size={92} spin={(1 - easeOutExpo(inv(0.2, 1.6, u))) * 45} draw={inv(0.2, 1.1, u)} /></div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 24, letterSpacing: "0.5em", color: C.cream, opacity: brand * 0.92, paddingLeft: "0.5em" }}>DEVFOUNDY ORIGINALS</div>
        <div style={{ height: 1.5, width: 360 * easeOutExpo(inv(1.1, 2.1, u)), background: C.orange, marginTop: 10 }} />
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 26px", maxWidth: 1500, marginTop: 14, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 88, letterSpacing: "0.03em", color: C.cream, lineHeight: 1.12, textAlign: "center" }}>
          {words.map((wd, i) => {
            const k = easeOutExpo(inv(1.4 + i * 0.16, 1.9 + i * 0.16, u));
            return <span key={i} style={{ display: "inline-block", opacity: k, transform: `translateY(${(1 - k) * 22}px)`, color: wd.startsWith("INTERNET") ? C.orange : C.cream }}>{wd}</span>;
          })}
        </div>
      </div>
    </div>
  );
};

/** Closing: STAY CURIOUS. / A DEVFOUNDY ORIGINAL. on black with the mark. */
const Outro: React.FC<{ t: number }> = ({ t }) => {
  if (t < OUTRO.a - 0.01) return null;
  const u = t - OUTRO.a;
  const fade = 1 - smooth(inv(OUTRO.b - 0.9, OUTRO.b, t));
  return (
    <div style={{ position: "absolute", inset: 0, background: "#060609", opacity: smooth(inv(0, 0.4, u)) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", flexDirection: "column", alignItems: "center", gap: 30, opacity: fade }}>
        <div style={{ opacity: smooth(inv(0.5, 1.4, u)) }}><Mark size={76} draw={inv(0.5, 1.5, u)} /></div>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 74, letterSpacing: "0.12em", color: C.cream, opacity: smooth(inv(1.2, 2.0, u)), transform: `translateY(${(1 - easeOutExpo(inv(1.2, 2.2, u))) * 14}px)` }}>STAY CURIOUS.</div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 24, letterSpacing: "0.5em", color: C.orangeSoft, opacity: smooth(inv(2.0, 2.8, u)) * 0.95, paddingLeft: "0.5em" }}>A DEVFOUNDY ORIGINAL.</div>
      </div>
    </div>
  );
};

/** quiet series bug, lower-right, once the story is underway */
const Bug: React.FC<{ t: number }> = ({ t }) => {
  const o = 0.4 * smooth(inv(TITLE.b + 1, TITLE.b + 2.5, t)) * (1 - smooth(inv(OUTRO.a - 3, OUTRO.a - 2, t)));
  if (o < 0.004) return null;
  return (
    <div style={{ position: "absolute", right: 64, top: 52, opacity: o, display: "flex", alignItems: "center", gap: 12, fontFamily: FONT_MONO, fontSize: 14, letterSpacing: "0.34em", color: C.cream, textShadow: outline }}>
      <span style={{ display: "inline-block", width: 9, height: 9, background: C.orange }} />DEVFOUNDY ORIGINALS
    </div>
  );
};

export const Overlay: React.FC<{ t: number; w: number; h: number }> = ({ t, w }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zoom: w / W, overflow: "hidden", pointerEvents: "none" }}>
    <Bug t={t} />
    <Subtitle t={t} />
    <TitleCard t={t} />
    <Outro t={t} />
  </div>
);
