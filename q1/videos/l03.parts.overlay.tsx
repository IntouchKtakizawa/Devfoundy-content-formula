import React from "react";
import { ACADEMY_URL, C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { easeOutCubic, inv, win } from "../../components/core/math";
import type { OverlayCtx } from "../kit/types";
import { F0, F1, F2, G0, LR, NEURON, TARGET, W0, W1, W2, X, fmt, step } from "../kit/props/film-l03-math";
import script from "../scripts/l03.json";

const CHAPTERS = (script as unknown as { chapters: { title: string; firstSentence: number }[] }).chapters;
const PURPLE = "#ae9de9", LAV = "#c0bbff", ORANGE = C.orange, GREEN = "#7ee2a8";
const SHADOW = "0 6px 30px rgba(0,0,0,.6)";

type Line = { at: [string, number?]; text: string; color?: string };
type Group = { from: [string, number?] | number; to: number; title: string; lines: Line[] };

const L = (a: string, text: string, color?: string, n = 0): Line => ({ at: [a, n], text, color });
const N = NEURON;
const S2 = step(W1);
const GROUPS: Group[] = [
  { from: ["inputs three"], to: 14, title: "one neuron, by hand", lines: [
    L("one and a half", `${fmt(N.x[0])} \u00d7 ${fmt(N.w[0])} = ${fmt(N.p[0])}`, LAV), L("negative two", `${fmt(N.x[1])} \u00d7 (${fmt(N.w[1])}) = ${fmt(N.p[1])}`, ORANGE),
    L("add those", `${fmt(N.p[0])} + (${fmt(N.p[1])}) + ${fmt(N.b)} = ${fmt(N.sum)}`, C.cream), L("passes", `relu(${fmt(N.sum)}) = ${fmt(N.out)}`, GREEN)] },
  { from: ["feed in"], to: 21, title: "forward pass", lines: [
    L("multiplies by", `${fmt(X)} \u00d7 ${fmt(W0[0])} = ${fmt(F0.z)}`, LAV), L("one is positive", `relu(${fmt(F0.z)}) = ${fmt(F0.h)}`, GREEN),
    L("multiplies that", `${fmt(F0.h)} \u00d7 ${fmt(W0[1])} = ${fmt(F0.o)}`, C.cream), L("we wanted", `target = ${fmt(TARGET)}`, ORANGE)] },
  { from: ["squared difference"], to: 23, title: "loss", lines: [
    L("squared difference", "loss = (answer \u2212 target)\u00b2", LAV), L("the gap is", `(${fmt(F0.o)} \u2212 ${fmt(TARGET)})\u00b2 = ${fmt(F0.loss)}`, ORANGE)] },
  { from: ["learning rate"], to: 31, title: "one step", lines: [
    L("opposite way", "new weight = weight \u2212 step", LAV), L("five hundredths", `step = ${fmt(LR, 2)} \u00d7 slope`, ORANGE)] },
  { from: ["start at"], to: 37, title: "blame, passed backwards", lines: [
    L("two times", `slope of loss = 2 \u00d7 (${fmt(F0.o)} \u2212 ${fmt(TARGET)}) = ${fmt(G0.dO)}`, ORANGE), L("negative four times one", `slope of w\u2082 = ${fmt(G0.dO)} \u00d7 ${fmt(F0.h)} = ${fmt(G0.g2)}`, LAV),
    L("times the last weight", `slope of w\u2081 = ${fmt(G0.dO)} \u00d7 ${fmt(W0[1])} \u00d7 1 \u00d7 ${fmt(X)} = ${fmt(G0.g1)}`, C.cream)] },
  { from: ["so we move"], to: 39, title: "nudge the weights", lines: [
    L("so we move", `w\u2081 = ${fmt(W0[0])} \u2212 ${fmt(LR, 2)} \u00d7 (${fmt(G0.g1)}) = ${fmt(W1[0])}`, LAV), L("one point two", `w\u2082 = ${fmt(W0[1])} \u2212 ${fmt(LR, 2)} \u00d7 (${fmt(G0.g2)}) = ${fmt(W1[1])}`, GREEN)] },
  { from: ["run the network"], to: 41, title: "forward again", lines: [
    L("run the network", `${fmt(X)} \u00d7 ${fmt(W1[0])} = ${fmt(F1.h)}`, LAV), L("one point eight", `${fmt(F1.h)} \u00d7 ${fmt(W1[1])} = ${fmt(F1.o)}`, C.cream),
    L("the error is now", `(${fmt(F1.o)} \u2212 ${fmt(TARGET)})\u00b2 = ${fmt(F1.loss)}`, ORANGE)] },
  { from: ["once more"], to: 42, title: "second step", lines: [
    L("once more", `w\u2081 = ${fmt(S2[0])}   w\u2082 = ${fmt(S2[1])}`, LAV), L("two point nine eight", `output = ${fmt(F2.o, 2)}   target = ${fmt(TARGET)}`, GREEN)] },
];
void W2;

/** time windows [a,b] in which the arithmetic ledger (right column) is on screen */
export const ledgerWindows = (T: { sentence: (i: number) => { s: number; e: number }; find: (p: string, n?: number) => { s: number } }) =>
  GROUPS.map((g) => [(typeof g.from === "number" ? T.sentence(g.from).s : T.find(g.from[0], g.from[1] ?? 0).s) - 0.3, T.sentence(g.to).e + 0.2] as [number, number]);

const TERMS: { at: [string, number]; title: string; sub: string; color: string }[] = [
  { at: ["a number called", 0], title: "WEIGHT", sub: "a number on every connection", color: PURPLE },
  { at: ["called the bias", 0], title: "BIAS", sub: "shifts the answer up or down", color: ORANGE },
  { at: ["activation", 0], title: "ACTIVATION", sub: "keep positives, zero the negatives", color: GREEN },
  { at: ["a layer", 0], title: "LAYER", sub: "neurons side by side", color: LAV },
  { at: ["loss function", 0], title: "LOSS FUNCTION", sub: "a score for how wrong", color: ORANGE },
  { at: ["called the gradient", 0], title: "GRADIENT", sub: "the slope under your feet", color: PURPLE },
  { at: ["learning rate", 0], title: "LEARNING RATE", sub: "how big a step", color: ORANGE },
  { at: ["backpropagation", 0], title: "BACKPROPAGATION", sub: "blame, passed backwards", color: ORANGE },
  { at: ["chain rule", 0], title: "CHAIN RULE", sub: "multiply the slopes along the path", color: LAV },
  { at: ["overfitting", 0], title: "OVERFITTING", sub: "memorising instead of learning", color: ORANGE },
  { at: ["hold back", 0], title: "TEST SET", sub: "examples it never trained on", color: GREEN },
];

const URL = ACADEMY_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");

export const Overlay: React.FC<OverlayCtx> = ({ t, T, fmt: f }) => {
  const w = f.w, h = f.h; const out: React.ReactNode[] = [];
  const sS = (i: number) => T.sentence(i).s, sE = (i: number) => T.sentence(i).e;
  const at = (a: [string, number?] | number) => (typeof a === "number" ? sS(a) : T.find(a[0], a[1] ?? 0).s);

  /* title in the cold open (after the 2-second image-only opening) */
  const kt = win(t, 3.1, 3.7, 5.4, 6.0);
  if (kt > 0) out.push(
    <div key="title" style={{ position: "absolute", left: 0, right: 0, top: h * 0.1, textAlign: "center", opacity: kt, transform: `translateY(${(1 - easeOutCubic(kt)) * 24}px)` }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 24, letterSpacing: 8, color: ORANGE, textTransform: "uppercase" }}>DevFoundy · Artificial Intelligence</div>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 92, letterSpacing: -3, color: C.cream, textShadow: SHADOW, marginTop: 8 }}>How a Neural Network Learns<span style={{ color: ORANGE }}>,</span> by Hand<span style={{ color: ORANGE }}>.</span></div>
    </div>
  );

  /* chapter title cards */
  CHAPTERS.forEach((ch, i) => {
    if (i === 0) return;
    const s = sS(ch.firstSentence); const k = win(t, s - 0.05, s + 0.5, s + 2.7, s + 3.3); if (k <= 0) return;
    out.push(
      <div key={`ch${i}`} style={{ position: "absolute", left: w * 0.05, top: h * 0.08, opacity: k, transform: `translateX(${(1 - easeOutCubic(k)) * -40}px)` }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 24, letterSpacing: 6, color: ORANGE, textTransform: "uppercase" }}>Part {String(i).padStart(2, "0")} / {String(CHAPTERS.length - 1).padStart(2, "0")}</div>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 78, letterSpacing: -2.5, color: C.cream, lineHeight: 1.02, textShadow: SHADOW, marginTop: 6 }}>{ch.title}<span style={{ color: ORANGE }}>.</span></div>
        <div style={{ height: 4, width: 240 * easeOutCubic(k), background: PURPLE, marginTop: 14, borderRadius: 2 }} />
      </div>
    );
  });

  /* key terms, top right */
  TERMS.forEach((tm, i) => {
    const s = T.find(tm.at[0], tm.at[1]).s; const k = win(t, s - 0.15, s + 0.4, s + 3.3, s + 3.9); if (k <= 0) return;
    out.push(
      <div key={`tm${i}`} style={{ position: "absolute", right: w * 0.05, top: h * 0.085, textAlign: "right", opacity: k, transform: `translateY(${(1 - easeOutCubic(k)) * -20}px) scale(${0.96 + 0.04 * k})`, transformOrigin: "right top" }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 64, letterSpacing: 2, color: tm.color, textShadow: SHADOW }}>{tm.title}</div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 26, color: C.cream, opacity: 0.85, marginTop: 2 }}>{tm.sub}</div>
        <div style={{ height: 3, width: 180 * easeOutCubic(k), background: tm.color, marginTop: 10, marginLeft: "auto", borderRadius: 2 }} />
      </div>
    );
  });

  /* arithmetic ledger, right side */
  GROUPS.forEach((g, gi) => {
    const a = at(g.from), b = sE(g.to) + 0.2; const k = win(t, a - 0.3, a + 0.3, b - 0.5, b); if (k <= 0) return;
    out.push(
      <div key={`g${gi}`} style={{ position: "absolute", right: w * 0.04, top: h * 0.3, width: w * 0.3, opacity: k, background: "rgba(13,12,17,.66)", borderLeft: `4px solid ${ORANGE}`, borderRadius: 10, padding: "16px 22px 18px", boxShadow: "0 10px 40px rgba(0,0,0,.45)" }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 4, color: ORANGE, textTransform: "uppercase", marginBottom: 10 }}>{g.title}</div>
        {g.lines.map((ln, li) => { const s = T.find(ln.at[0], ln.at[1] ?? 0).s; const p = easeOutCubic(inv(s - 0.1, s + 0.45, t)); if (p <= 0) return null; return <div key={li} style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 31, lineHeight: 1.5, color: ln.color ?? C.cream, opacity: p, transform: `translateX(${(1 - p) * 24}px)`, whiteSpace: "nowrap" }}>{ln.text}</div>; })}
      </div>
    );
  });

  /* closing line over the landscape */
  const sm = T.find("not magic", 0).s; const km = win(t, sm - 0.3, sm + 0.5, sm + 4.6, sm + 5.2);
  if (km > 0) out.push(
    <div key="magic" style={{ position: "absolute", left: 0, right: 0, top: h * 0.12, textAlign: "center", opacity: km, transform: `translateY(${(1 - easeOutCubic(km)) * 24}px)` }}>
      <div style={{ fontFamily: FONT_SERIF_FALLBACK, fontWeight: 800, fontSize: 80, letterSpacing: -2, color: C.cream, textShadow: SHADOW }}>Learning is not magic<span style={{ color: ORANGE }}>.</span></div>
      <div style={{ fontFamily: FONT_MONO, fontSize: 30, color: LAV, marginTop: 10 }}>measure the error · nudge the numbers · repeat</div>
    </div>
  );

  /* Academy mention (script sentence 52) */
  const a52 = sS(52), kw = win(t, a52 + 0.1, a52 + 0.9, sS(53) - 0.2, sS(53) + 0.3);
  if (kw > 0) out.push(
    <div key="academy" style={{ position: "absolute", left: 0, right: 0, top: h * 0.26, textAlign: "center", opacity: kw, transform: `translateY(${(1 - easeOutCubic(kw)) * 40}px)`, padding: "40px 0 46px", background: "radial-gradient(ellipse at center, rgba(6,5,12,.88) 0%, rgba(6,5,12,.78) 55%, rgba(6,5,12,0) 100%)" }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 150, letterSpacing: -5, color: C.cream, textShadow: SHADOW }}>DevFoundy<span style={{ color: ORANGE }}>.</span> <span style={{ color: PURPLE }}>Academy</span></div>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 40, color: C.cream, opacity: 0.85, marginTop: 8 }}>Dozens of free courses on software and technology</div>
      <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 46, color: ORANGE, marginTop: 26, letterSpacing: 1 }}>{URL}</div>
    </div>
  );
  return <>{out}</>;
};
const FONT_SERIF_FALLBACK = FONT_SANS;
