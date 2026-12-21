import React from "react";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { easeOutBack, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { kin, orb } from "../kit/props/film-b-common";
import { VERM, buildStage } from "../kit/props/film-b-keywheel";
import script from "../scripts/s009.json";

const sc = script as unknown as Script;
const timing = getTiming(sc);
const CEN: [number, number, number] = [0, 1.95, 0];
const TOP: [number, number, number] = [0, 3.1, 0.4];

const stage = (T: Timeline, from: number, cam: (L: (x: number) => number) => ShotInstance["cam"]) => (ctx: ShotCtx): ShotInstance => {
  const s = buildStage(ctx, T);
  return { group: s.group, cam: cam((x) => x - from), update: (_t, abs) => s.update(abs) };
};

export const film: FilmDef = {
  id: "s009", date: "2027-01-09", slug: "How-An-App-Finds-The-Key-Of-A-Song", title: sc.title, format: "short", accent: C.orange, script: sc, timing,
  music: () => ({ bpm: 100, root: 40, mode: "minor", seed: 909, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const s = (i: number) => T.start(i); const wins = T.find("wins").e; const plain = T.find("plain").s;
    return [
      { id: "wake", start: 0, end: s(2), build: stage(T, 0, (L) => [
        orb(CEN, 15.5 * 1.12, 0.55, 0.22, { t: 0, frac: 0.4 }), orb(CEN, 13.5 * 1.12, 0.15, 0.1, { t: L(s(1)), frac: 0.45, v: 0.4 }), orb(CEN, 12.8 * 1.12, -0.05, 0.06, { t: L(s(2)), frac: 0.45, v: 0.2 }),
      ]) },
      { id: "sweep", start: s(2), end: s(4), trans: "dip", build: stage(T, s(2), (L) => [
        orb(CEN, 12.6 * 1.12, -0.7, 0.28, { t: 0, frac: 0.4 }), orb(CEN, 12.2 * 1.12, -0.1, 0.14, { t: L(s(3)), frac: 0.45, v: 0.6 }), orb(CEN, 12.0 * 1.12, 0.55, 0.08, { t: L(s(4)), frac: 0.45, v: 0.3 }),
      ]) },
      { id: "count", start: s(4), end: s(5), trans: "whip", build: stage(T, s(4), (L) => [
        orb(CEN, 11.6 * 1.12, 0.3, 0.1, { t: 0, frac: 0.4 }), orb(CEN, 10.6 * 1.12, -0.3, 0.06, { t: L(s(5)), frac: 0.45, v: 0.3 }),
      ]) },
      { id: "bonus", start: s(5), end: s(6), trans: "pulse", build: stage(T, s(5), (L) => [
        orb(CEN, 11.4 * 1.12, -0.1, 0.05, { t: 0, frac: 0.4 }), orb(CEN, 10.4 * 1.12, 0.18, 0.08, { t: L(s(6)), frac: 0.45, v: 0.3 }),
      ]) },
      { id: "winner", start: s(6), end: s(8), trans: "cut", build: stage(T, s(6), (L) => [
        orb(CEN, 11.0 * 1.12, 0.2, 0.08, { t: 0, frac: 0.4 }), orb(TOP, 9.0, 0.05, 0.04, { t: L(wins) - 0.05, frac: 0.42, v: 0.1 }), orb(TOP, 9.2, 0.0, 0.04, { t: L(wins) + 0.5, frac: 0.42, v: 0.3 }),
        orb([0.2, 2.0, 0.2], 12.2 * 1.12, -0.18, 0.1, { t: L(plain) + 0.9, frac: 0.45, v: 0.4 }), orb([0.2, 2.0, 0.2], 12.8 * 1.12, 0.15, 0.1, { t: L(s(8)), frac: 0.45, v: 0.2 }),
      ]) },
      { id: "settle", start: s(8), end: T.total, trans: "dip", build: stage(T, s(8), (L) => [
        orb([0.2, 2.0, 0.2], 13.5 * 1.12, 0.25, 0.12, { t: 0, frac: 0.4 }), orb([0.2, 2.0, 0.2], 14.5 * 1.12, -0.1, 0.18, { t: L(s(9)), frac: 0.43, v: 0.3 }), orb([0.2, 2.0, 0.2], 14.0 * 1.12, -0.02, 0.1, { t: L(T.total), frac: 0.43, v: 0 }),
      ]) },
    ];
  },
  overlay: ({ t, T }) => {
    const s = (i: number) => T.sentence(i); const o = { accent: C.orange };
    const show = t >= T.find("chord").s - 0.1 && t < T.sentence(5).e + 0.3;
    const chips = ["C", "Am", "F", "G"]; const hl = (i: number) => (t > T.sentence(5).s && ((i === 0 && t < T.find("ends").s) || (i === 3 && t >= T.find("ends").s)));
    const pl = smooth(inv(s(1).s + 0.2, s(1).s + 0.8, t)) * (1 - smooth(inv(s(1).e, s(1).e + 0.35, t)));
    return (
      <>
        {kin(t, "What *key?*", s(0).s + 0.2, s(0).e, { ...o, key: "a", size: 170 })}
        {pl > 0.01 && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", opacity: pl, transform: `translateY(${(1 - pl) * 30}px) rotate(-1deg)` }}>
            <div style={{ background: C.cream, borderRadius: 18, padding: "26px 46px", boxShadow: "0 14px 50px rgba(0,0,0,.55), 0 0 0 4px rgba(217,67,30,.5)", textAlign: "center" }}>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 84, color: "#2a160b", letterSpacing: -2 }}>StageWrite <span style={{ color: VERM }}>Studio</span></div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 34, color: "#6b4a38", letterSpacing: 3 }}>FROM <span style={{ color: C.orange }}>DEVFOUNDY</span></div>
            </div>
          </div>
        )}
        {kin(t, "Every home note.\n*Major* + *minor*", s(2).s + 0.5, s(2).e - 0.2, { ...o, key: "c", size: 96, top: 140 })}
        {kin(t, "*24* candidates", T.find("twentyfour").s - 0.1, s(3).e + 0.1, { ...o, key: "d", size: 118, top: 140 })}
        {kin(t, "Count the *chord notes*\nin each scale", s(4).s + 0.1, s(4).e - 0.2, { ...o, key: "e", size: 84, top: 140 })}
        {kin(t, "*Bonus* for the\nhome note", s(5).s + 0.1, s(5).e, { ...o, key: "f", size: 100, top: 140 })}
        {kin(t, "*Highest* wins", s(6).s - 0.1, s(6).e + 0.9, { ...o, key: "g", size: 130, top: 140 })}
        {kin(t, "No *AI.*\nPlain *rules.*", T.sentence(7).s + 0.9, s(7).e + 0.1, { ...o, key: "h", size: 104, top: 140 })}
        {kin(t, "Honest *counting*", s(8).s + 0.2, s(8).e + 0.1, { ...o, key: "i", size: 110, top: 140 })}
        {kin(t, "All the *magic*", s(9).s + 0.3, s(9).e - 0.3, { ...o, key: "j", size: 120, top: 140 })}
        {show && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", justifyContent: "center", alignItems: "center", gap: 14, opacity: smooth(inv(T.find("chord").s - 0.1, T.find("chord").s + 0.3, t)) * (1 - smooth(inv(s(5).e, s(5).e + 0.3, t))) }}>
            <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 26, color: "rgba(247,242,228,.6)", letterSpacing: 3, marginRight: 8 }}>EXAMPLE</span>
            {chips.map((c, i) => (
              <span key={i} style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 52, color: hl(i) ? "#2a160b" : C.cream, background: hl(i) ? C.orange : "rgba(20,8,4,.75)", border: "3px solid rgba(217,67,30,.75)", borderRadius: 16, padding: "4px 22px", transform: `scale(${hl(i) ? 1 + 0.08 * easeOutBack(1) : 1})` }}>{c}</span>
            ))}
          </div>
        )}
        {t >= T.find("chord").s && t < T.sentence(5).e && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 1170, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 700, fontSize: 24, color: "rgba(247,242,228,.5)", letterSpacing: 2 }}>SIMPLIFIED ILLUSTRATION</div>
        )}
      </>
    );
  },
};
