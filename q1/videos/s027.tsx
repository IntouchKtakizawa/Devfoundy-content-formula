import React from "react";
import * as THREE from "three";
import { C, FONT_SANS } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, inv, smooth, win } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes, col } from "../kit/stage";
import { dotTexture, labelSprite, track, Kin } from "../kit/props/film-e-common";
import script from "../scripts/s027.json";

const ACCENT = C.orange; // #fb633e
const RED = "#ff2f45";
const sc = script as unknown as Script;
const timing = getTiming(sc);

// nodes A..F (index 0..5) on the ground plane (x, z); screen-up is -z in the top-down view
const NAMES = ["A", "B", "C", "D", "E", "F"];
const POS: [number, number][] = ([[-0.3, 2.3], [-1.7, 0.4], [-1.5, -1.6], [0.1, -3.2], [1.9, -1.9], [1.8, 0.1]] as [number, number][]).map(([x, z]) => [x * 0.8, z * 0.8]);
// edge = [dependent, prerequisite]: "dependent waits on prerequisite"
const EDGES: [number, number][] = [[1, 0], [2, 1], [3, 2], [3, 4], [4, 5]];
const BOW = [0.25, 0.1, -0.12, 0.12, -0.1];
const Y = 0.42;
const v3 = (i: number) => new THREE.Vector3(POS[i][0], Y, POS[i][1]);

const bez = (a: THREE.Vector3, b: THREE.Vector3, bow: number) => {
  const m = a.clone().add(b).multiplyScalar(0.5); const d = b.clone().sub(a); const n = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(bow * d.length());
  return new THREE.QuadraticBezierCurve3(a.clone(), m.add(n), b.clone());
};

/** DFS probe schedule from the prerequisite D: D>E>F, back, D>C>B>A. Times anchored to narration. */
function probeSchedule(T: Timeline) {
  const t0 = T.sentence(5).s + 0.7, t1 = T.sentence(6).s + 0.5;
  const segs: { e: number; rev: boolean; w: number; to: number }[] = [
    { e: 3, rev: false, w: 1, to: 4 }, { e: 4, rev: false, w: 1, to: 5 }, { e: 4, rev: true, w: 0.8, to: 4 }, { e: 3, rev: true, w: 0.7, to: 3 },
    { e: 2, rev: false, w: 1, to: 2 }, { e: 1, rev: false, w: 1, to: 1 }, { e: 0, rev: false, w: 1, to: 0 },
  ];
  const sum = segs.reduce((a, s) => a + s.w, 0); let t = t0;
  return { t0, t1, segs: segs.map((s) => { const a = t; t += ((t1 - t0) * s.w) / sum; return { ...s, a, b: t }; }) };
}
const FIRST_SEEN: number[] = [3, 4, 5, 2, 1, 0]; // node order of first visit; D is seen at t0

function seenTimes(T: Timeline) {
  const P = probeSchedule(T); const out: Record<number, number> = { 3: P.t0 };
  P.segs.forEach((s) => { if (out[s.to] === undefined) out[s.to] = s.b; });
  return out;
}

class Tether {
  readonly group = new THREE.Group(); private beads: THREE.InstancedMesh; private cone: THREE.Mesh; private mat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true });
  private d = new THREE.Object3D(); constructor(private N = 70, private r = 0.05) {
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 8), this.mat, N); this.beads.frustumCulled = false;
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 16), this.mat); this.group.add(this.beads, this.cone);
  }
  update(a: THREE.Vector3, b: THREE.Vector3, u: number, bow: number, wob: number, hex: string, opacity = 1) {
    this.mat.color.set(hex); this.mat.opacity = opacity; this.group.visible = u > 0.01 && opacity > 0.01; if (!this.group.visible) return;
    const head = a.clone().lerp(b, u); const m = a.clone().add(head).multiplyScalar(0.5); const dd = head.clone().sub(a); const n = new THREE.Vector3(-dd.z, 0, dd.x).normalize();
    const ctl = m.clone().add(n.clone().multiplyScalar(bow * dd.length()));
    const curve = new THREE.QuadraticBezierCurve3(a, ctl, head);
    for (let i = 0; i < this.beads.count; i++) {
      const s = i / (this.beads.count - 1); const p = curve.getPoint(s); const w = Math.sin(Math.PI * s) * wob * Math.sin(s * 14);
      p.add(n.clone().multiplyScalar(w)); p.y += Math.abs(w) * 0.2;
      this.d.position.copy(p); this.d.scale.setScalar(1); this.d.updateMatrix(); this.beads.setMatrixAt(i, this.d.matrix);
    }
    this.beads.instanceMatrix.needsUpdate = true;
    const tan = curve.getTangent(1).normalize(); this.cone.position.copy(curve.getPoint(1)); this.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
  }
}

function graph(ctx: ShotCtx, cam: ShotInstance["cam"]): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const s = (i: number) => T.sentence(i);
  g.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 9, 5); g.add(key);
  const rim = new THREE.PointLight(col(ACCENT), 60, 40, 1.5); rim.position.set(-5, 4, -3); g.add(rim);
  // black field with faint dot grid
  const dt = dotTexture("#7f7ac8", 40, 1024, 2.6, "#050409"); dt.repeat.set(10, 10);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ map: dt, emissiveMap: dt, emissive: 0xffffff, emissiveIntensity: 0.07, metalness: 0.7, roughness: 0.35, envMap: ctx.env, envMapIntensity: 0.25 }));
  field.rotation.x = -Math.PI / 2; field.position.y = -0.02; g.add(field);
  const mts = motes(150, [14, 7, 16], "#ff9a78", 27, 0.06); mts.points.position.y = 2.5; g.add(mts.points);

  // orbs
  type Orb = { grp: THREE.Group; core: THREE.MeshStandardMaterial; glow: THREE.Sprite; ring: THREE.Mesh; red: number };
  const orbs: Orb[] = POS.map(([x, z], i) => {
    const grp = new THREE.Group(); grp.position.set(x, Y, z);
    const core = new THREE.MeshStandardMaterial({ color: "#ff8a62", emissive: col(ACCENT), emissiveIntensity: 1.3, roughness: 0.25, metalness: 0.1 });
    grp.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), core));
    grp.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), new THREE.MeshPhysicalMaterial({ color: "#ffd2c2", transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.2, depthWrite: false })));
    const glow = glowSprite(ACCENT, 1.5, 0.38); grp.add(glow);
    const lbl = labelSprite(NAMES[i], 0.5, [200, 200], { size: 150, color: "#ffffff", weight: 900 }); lbl.position.set(0, 0.62, 0.0); grp.add(lbl);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 12, 64), new THREE.MeshBasicMaterial({ color: "#fff1e8", toneMapped: false, transparent: true })); ring.rotation.x = Math.PI / 2; ring.visible = false; grp.add(ring);
    g.add(grp); return { grp, core, glow, ring, red: 0 };
  });

  // static edges: tube with draw-on, arrowhead at the prerequisite end, pulses
  const mats: THREE.MeshBasicMaterial[] = [];
  const edges = EDGES.map(([f, t], k) => {
    const curve = bez(v3(f), v3(t), BOW[k]); const tub = new THREE.TubeGeometry(curve, 60, 0.04, 8);
    const mat = new THREE.MeshBasicMaterial({ color: col(ACCENT), toneMapped: false, transparent: true }); mats.push(mat);
    const mesh = new THREE.Mesh(tub, mat); g.add(mesh);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 16), mat); g.add(cone);
    const pulses = [0, 1].map(() => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), new THREE.MeshBasicMaterial({ color: "#fff1e8", toneMapped: false })); g.add(p); return p; });
    return { curve, mesh, cone, pulses, count: tub.index!.count };
  });

  const tA = new Tether(), tP = new Tether(60, 0.035); g.add(tA.group, tP.group);
  // clock (deadlock) between A and B
  const clock = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: "#ffb4a0", toneMapped: false, transparent: true });
  clock.add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 10, 40), cm)); const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), cm); h1.position.y = 0.09; const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.03), cm); h2.position.x = 0.06;
  clock.add(h1, h2); clock.position.copy(v3(0).add(v3(1)).multiplyScalar(0.5)); clock.position.y = 1.0; clock.rotation.x = -Math.PI / 2.3; clock.visible = false; g.add(clock);
  // probe
  const probe = new THREE.Group(); probe.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })), glowSprite("#fff0e0", 1.8, 0.9));
  const pl = new THREE.PointLight(0xfff0e0, 14, 8, 1.6); probe.add(pl); probe.visible = false; g.add(probe);
  const flash = glowSprite(RED, 4, 0); g.add(flash);

  const P = probeSchedule(T); const seen = seenTimes(T);
  const A = v3(0), B = v3(1), D = v3(3);
  const tReach = P.t1;

  return {
    group: g, cam,
    update: (_l, abs) => {
      mts.update(abs);
      // 1. graph appears (sentence 0)
      const t0 = s(0).s;
      orbs.forEach((o, i) => { const e = easeOutBack(inv(t0 + 0.1 + i * 0.28, t0 + 0.7 + i * 0.28, abs), 1.6); o.grp.scale.setScalar(Math.max(0.001, e)); });
      edges.forEach((e, k) => {
        const p = easeOutCubic(inv(t0 + 0.9 + k * 0.3, t0 + 1.7 + k * 0.3, abs)); e.mesh.geometry.setDrawRange(0, Math.floor((p * e.count) / 48) * 48); e.mesh.visible = p > 0.01; e.cone.visible = p > 0.98;
        const end = e.curve.getPoint(1), tan = e.curve.getTangent(1); e.cone.position.copy(end).addScaledVector(tan, -0.36); e.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.normalize());
        e.pulses.forEach((pp, j) => { const u = (abs * 0.22 + j * 0.5 + k * 0.17) % 1; pp.position.copy(e.curve.getPoint(u)); pp.visible = p > 0.99; });
      });
      // chain highlight (sentence 4) and dimming
      const chain = smooth(inv(s(4).s, s(4).s + 0.6, abs)) * (1 - smooth(inv(T.start(5), T.start(5) + 0.5, abs)));
      edges.forEach((e, k) => { const inChain = k === 1 || k === 2 || k === 0 || k === 2; const isChain = k <= 2; void inChain; mats[k].opacity = isChain ? 1 : 1 - 0.65 * chain; mats[k].color.set(isChain && chain > 0 ? "#ffd6a0" : ACCENT); e.mesh.scale.setScalar(1); });
      // A-B drag (sentence 1), stall (2), refusal (3)
      const rej = s(3).s + 0.9;
      const drag = track(abs, [[0, 0], [s(1).s + 0.3, 0], [s(1).s + 3.4, 0.86], [rej, 0.86], [rej + 0.02, 0.86]]);
      const rt = abs - rej; const snap = rt > 0 ? 0.86 * (1 - easeOutBack(inv(0, 0.55, rt), 2.2)) : 0.86; const u1 = abs < rej ? drag : Math.max(0, snap);
      const wob = rt > 0 ? Math.exp(-5 * rt) * Math.sin(rt * 34) * 0.5 : 0.05 + 0.04 * Math.sin(abs * 3);
      const stalled = abs >= s(2).s && abs < rej; const flashing = abs >= rej - 0.05 && abs < rej + 0.7;
      tA.update(A, B, abs < s(1).s + 0.3 ? 0 : u1, -0.22, wob, flashing ? RED : stalled ? "#ffb4a0" : "#ffffff", stalled ? 0.8 : 1);
      if (abs >= s(1).s + 0.3 && abs < rej + 0.9 && abs < s(4).s - 0.2) void 0; else if (abs >= rej + 0.9) tA.group.visible = false;
      const dim = stalled ? smooth(inv(s(2).s, s(2).s + 0.35, abs)) : 0;
      [0, 1].forEach((i) => { orbs[i].core.emissiveIntensity = 1.3 - 1.0 * dim; (orbs[i].glow.material as THREE.SpriteMaterial).opacity = 0.38 - 0.28 * dim; });
      clock.visible = stalled; (clock.children[0] as THREE.Mesh).scale.setScalar(1 + 0.15 * Math.sin((abs - s(2).s) * 6)); cm.opacity = 0.6 + 0.4 * Math.abs(Math.sin((abs - s(2).s) * 3));
      (flash.material as THREE.SpriteMaterial).opacity = rt > 0 ? 0.9 * Math.exp(-6 * rt) : 0; flash.position.copy(A).lerp(B, 0.8);
      // proposed A->D tether (sentences 4-6) and the rejection at the end of the walk
      const grow = smooth(inv(s(4).s + 0.9, s(4).s + 2.0, abs)); const rj = abs - (tReach + 0.15);
      const u2 = rj > 0 ? Math.max(0, 0.88 * (1 - easeOutBack(inv(0, 0.6, rj), 2.2))) : 0.88 * grow;
      const wob2 = rj > 0 ? Math.exp(-5 * rj) * Math.sin(rj * 34) * 0.55 : 0.04;
      tP.update(A, D, abs < s(4).s + 0.9 ? 0 : u2, 0.16, wob2, rj > -0.05 && rj < 0.7 ? RED : "#ffe6dc", rj > 0.7 ? 0 : 0.85);
      // probe walk
      probe.visible = abs >= P.t0 - 0.15 && abs < tReach + 0.7;
      if (probe.visible) {
        const seg = P.segs.find((q) => abs >= q.a && abs < q.b);
        if (seg) { const u = smooth(inv(seg.a, seg.b, abs)); probe.position.copy(edges[seg.e].curve.getPoint(seg.rev ? 1 - u : u)); probe.position.y += 0.1; }
        else if (abs < P.t0) probe.position.copy(D); else probe.position.copy(A);
        probe.scale.setScalar(abs >= tReach ? Math.max(0.001, 1 - (abs - tReach) / 0.6) : 1);
      }
      // seen rings
      const fadeOut = 1 - smooth(inv(s(6).s + 2.2, s(6).s + 3.0, abs));
      orbs.forEach((o, i) => {
        const ts = seen[i]; const k = ts === undefined ? 0 : easeOutBack(inv(ts, ts + 0.45, abs), 1.7) * fadeOut; o.ring.visible = k > 0.01; o.ring.scale.setScalar(Math.max(0.001, k) * (1 + 0.04 * Math.sin(abs * 4 + i)));
      });
      const hit = abs - tReach; const aRed = hit > 0 ? Math.exp(-2.2 * hit) : 0;
      orbs[0].core.emissiveIntensity = abs >= s(2).s && abs < rej ? 1.3 - dim : 1.3 + 1.6 * aRed; orbs[0].core.color.set(aRed > 0.05 ? RED : "#ff8a62"); orbs[0].core.emissive.set(aRed > 0.05 ? RED : ACCENT);
      // calm ending: a gentle pulse on every orb
      if (abs > T.start(7)) orbs.forEach((o, i) => { o.core.emissiveIntensity = 1.3 + 0.25 * Math.sin(abs * 1.6 + i); });
      void FIRST_SEEN;
    },
  };
}

export const film: FilmDef = {
  id: "s027", date: "2027-01-27", slug: "Some-Arrows-Are-Illegal", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 104, root: 40, mode: "dorian", seed: 2702, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const d = (a: number, b: number) => T.end(b) - T.start(a);
    const w = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
    const mk = (cam: ShotInstance["cam"]) => (c: ShotCtx) => graph(c, cam);
    return [
      { id: "birth", start: 0, end: T.start(1), build: mk([{ t: 0, p: w(0.5, 15, 6.4), l: [0.1, 0, 0.7], fov: 32 }, { t: d(0, 0), p: w(-0.3, 14, 5.8), l: [0.1, 0, 0.7], fov: 32, v: 0.5 }]) },
      { id: "drag", start: T.start(1), end: T.start(2), trans: "pulse", build: mk([{ t: 0, p: w(-0.5, 8.6, 6.2), l: [-0.8, 0, 1.7], fov: 32 }, { t: d(1, 1), p: w(-1.0, 7.8, 5.6), l: [-0.8, 0, 1.4], fov: 32, v: 0.4 }]) },
      { id: "reject", start: T.start(2), end: T.start(4), trans: "dip", build: mk([{ t: 0, p: w(-1.0, 7.8, 5.6), l: [-0.8, 0, 1.4], fov: 32 }, { t: d(2, 2) + 0.4, p: w(-5.0, 2.8, 5.6), l: [-0.8, 0.2, 1.0], fov: 32, v: 0.4 }, { t: d(2, 3), p: w(-5.4, 2.2, 5.0), l: [-0.8, 0.3, 1.0], fov: 32, v: 0.2 }]) },
      { id: "chain", start: T.start(4), end: T.start(5), trans: "whip", build: mk([{ t: 0, p: w(4.8, 11, 7.8), l: [0.1, 0, 0.7], fov: 32 }, { t: d(4, 4), p: w(3.6, 12, 8.6), l: [0.1, 0, 0.7], fov: 32, v: 0.4 }]) },
      { id: "probe", start: T.start(5), end: T.start(6), trans: "pulse", build: mk([{ t: 0, p: w(-3.2, 12, 7.5), l: [0.1, 0, 0.7], fov: 32 }, { t: d(5, 5), p: w(2.4, 12.2, 7.7), l: [0.1, 0, 0.7], fov: 32, v: 0.4 }]) },
      { id: "snap", start: T.start(6), end: T.start(7), trans: "flash", build: mk([{ t: 0, p: w(3.8, 5.6, 6.6), l: [-0.3, 0.2, 0.9], fov: 32 }, { t: d(6, 6), p: w(-0.6, 6.4, 8.0), l: [-0.2, 0.2, 0.7], fov: 32, v: 0.4 }]) },
      { id: "calm", start: T.start(7), end: T.total, trans: "dip", build: mk([{ t: 0, p: w(0.8, 8.6, 9.4), l: [0.1, 0, 0.7], fov: 32 }, { t: T.total - T.start(7), p: w(0, 14.5, 8.6), l: [0.1, 0, 0.7], fov: 32, v: 0 }]) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const k = (a: number, b: number, text: string, hi?: string, sub?: string, size?: number) => <Kin t={t} a={a} b={b} text={text} hi={hi} sub={sub} fmt={fmt} accent={ACCENT} size={size} />;
    const s = (i: number) => T.sentence(i); const P = probeSchedule(T); const seen = seenTimes(T);
    const order = [3, 4, 5, 2, 1, 0]; const showSeen = t >= P.t0 - 0.2 && t < T.sentence(6).s + 3.4;
    const chipK = win(t, P.t0 - 0.2, P.t0 + 0.2, T.sentence(6).s + 2.9, T.sentence(6).s + 3.4);
    return <>
      {k(s(0).s + 0.7, s(0).e + 0.1, "Illegal arrows", "Illegal", undefined, 100)}
      {k(T.find("wait", 0).s - 0.1, s(1).e + 0.15, "A waits on B", "waits", "B already waits on A", 100)}
      {k(T.find("deadlocks").s - 0.5, s(2).e + 0.5, "Deadlock", undefined, undefined, 128)}
      {k(T.find("refuses").s - 0.1, s(3).e + 0.1, "Refused", undefined, "before it is drawn", 128)}
      {k(T.find("question").s - 0.1, s(4).e + 0.1, "One question", "question", undefined, 100)}
      {k(T.find("depth").s - 0.15, s(5).e + 0.1, "Depth first", "Depth", undefined, 110)}
      {k(T.find("rejected").s - 0.2, s(6).e + 0.1, "Rejected", undefined, undefined, 128)}
      {k(T.find("careful").s - 0.3, T.total - 1.9, "A careful walk", "careful", undefined, 100)}
      {showSeen ? <div style={{ position: "absolute", left: 0, right: 0, top: fmt.portrait ? 260 : 150, display: "flex", justifyContent: "center", alignItems: "center", gap: 14, opacity: chipK, fontFamily: FONT_SANS }}>
        <span style={{ color: ACCENT, fontWeight: 800, fontSize: 30, letterSpacing: 4, marginRight: 6 }}>SEEN</span>
        {order.map((n) => { const ts = seen[n]; const on = ts !== undefined && t >= ts; const pop = on ? easeOutBack(inv(ts, ts + 0.3, t), 1.8) : 0; return <span key={n} style={{ width: 62, height: 62, borderRadius: 16, border: `3px solid ${on ? ACCENT : "rgba(247,242,228,.18)"}`, background: on ? "rgba(251,99,62,.16)" : "transparent", color: C.cream, fontWeight: 900, fontSize: 38, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${0.6 + 0.4 * pop})`, opacity: on ? 1 : 0.3 }}>{NAMES[n]}</span>; })}
      </div> : null}
    </>;
  },
};
