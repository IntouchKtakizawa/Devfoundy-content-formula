// Chapter 0 "Cold open: 1997": glass board, ghost boards, match room, score tiles, question mark, verdict.
import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, easeOutExpo, inv, mulberry32, smooth } from "../../../components/core/math";
import { C } from "../../../components/brand/tokens";
import { FONT_SANS, FONT_MONO } from "../../../components/brand/tokens";
import { glowSprite } from "../stage";
import { Fac, V3, ck, num, ramp, sAt, stage, wAt } from "./film-l01-base";
import { BoardView, PAL, arcTube, col, curveTube, glyphCloud, halo, label, plate, setOp, sqX, sqZ, startPos } from "./film-l01-chess";

export function checkerTexture(a: string, b: string, cells = 8, px = 256) {
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d")!; const s = px / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s + 1, s + 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function beam(hex: string, h: number, r: number, op = 0.35) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.6, h, 16, 1, true), new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.position.y = h / 2; return m;
}

/** 2-second cold open: four quick half-moves on a glass board, camera dives and pulls back. */
export const coldOpen: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "void", { floorY: -0.52 });
  const bv = new BoardView(startPos(), { env: ctx.env }); g.add(bv.group);
  const mv: [number, number, number, number, number][] = [[4, 1, 4, 3, 0.1], [4, 6, 4, 4, 0.55], [6, 0, 5, 2, 1.0], [1, 7, 2, 5, 1.45]];
  const idx = mv.map((m) => bv.find(m[0], m[1]));
  const flashes = mv.map((m) => { const h = glowSprite(PAL.ember, 3.4, 0); h.position.set(sqX(m[2]), 0.3, sqZ(m[3])); g.add(h); return h; });
  const sweep = new THREE.PointLight(col(PAL.ember), 55, 24, 1.6); g.add(sweep);
  const big = halo(PAL.ember, 22, 0.1, [0, 0.5, -3]); g.add(big);
  return {
    group: g,
    cam: ck(S.dur, [[0, [-1.4, 0.55, 3.9], [0.4, 0.3, 0.8], 38, 0.2], [0.45, [-3.4, 2.2, 7.4], [0, 0.4, 0.2], 34, 1], [1, [2.5, 7.2, 12.5], [0, 0, 0], 32, 0.4]]),
    update: (t: number, abs: number) => {
      mv.forEach((m, i) => { const u = ramp(t, m[4], m[4] + 0.38); const p = bv.pieces[idx[i]].m.position; p.x = sqX(m[0]) + (sqX(m[2]) - sqX(m[0])) * u; p.z = sqZ(m[1]) + (sqZ(m[3]) - sqZ(m[1])) * u; p.y = Math.sin(u * Math.PI) * 1.0; flashes[i].material.opacity = 0.45 * Math.exp(-Math.max(0, t - (m[4] + 0.38)) * 4.5) * (t > m[4] + 0.36 ? 1 : 0); });
      sweep.position.set(-6 + t * 6, 2.2, 1.5); tick(abs);
    },
  };
};

/** Ghost boards multiply into a haze (mode "multiply") or collapse onto the anchor board (mode "collapse"). */
export const ghosts: Fac = (ctx, S) => {
  const mode = String(S.o.mode ?? "multiply");
  const { g, tick } = stage(ctx, "void", { floorY: -0.52, motes: 60 });
  const bv = new BoardView(startPos(), { env: ctx.env }); g.add(bv.group);
  if (mode === "multiply") { [[4, 1, 4, 3], [4, 6, 4, 4], [6, 0, 5, 2], [1, 7, 2, 5]].forEach((m) => { const i = bv.find(m[0], m[1]); bv.place(i, m[2], m[3]); }); }
  const N = 460; const tex = checkerTexture("#7f8cc8", "#262a52");
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(8, 0.12, 8), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), N);
  mesh.frustumCulled = false; const rnd = mulberry32(9); const P: V3[] = []; const Q: number[] = []; const tint = [col(PAL.ember), col(PAL.ice), col(PAL.periwinkle), col("#ffd9a8")];
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2, rr = 13 + Math.pow(rnd(), 0.6) * 44; P.push([Math.cos(a) * rr, (rnd() - 0.5) * 36 + 4, Math.sin(a) * rr - 6]); Q.push(rnd() * Math.PI); mesh.setColorAt(i, tint[i % 4]);
  }
  g.add(mesh);
  const dm = new THREE.Object3D();
  let glowP: THREE.Mesh | null = null; let ring: THREE.Mesh | null = null; let bm: THREE.Mesh | null = null; let hl: THREE.Sprite | null = null; let gi = -1;
  if (mode === "collapse") {
    gi = bv.find(4, 1); const sx = sqX(4), sz = sqZ(1);
    bm = beam(PAL.ember, 6, 0.28, 0.0); bm.position.set(sx, 3, sz); g.add(bm);
    ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 40), new THREE.MeshBasicMaterial({ color: col(PAL.ember), transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(sx, 0.02, sz); g.add(ring);
    hl = halo(PAL.ember, 3, 0, [sx, 0.7, sz]); g.add(hl); glowP = bv.pieces[gi].m;
  }
  const cam = mode === "multiply"
    ? ck(S.dur, [[0, [0, 7, 12.5], [0, 0, 0], 32, 0.3], [1, [6, 15, 46], [0, 2, -4], 36, 0.3]])
    : ck(S.dur, [[0, [6, 15, 46], [0, 2, -4], 36, 0.3], [0.5, [5, 5.5, 14], [0, 0.4, 0], 32, 0.8], [1, [2.8, 2.6, 8.5], [0.5, 0.5, 1.2], 30, 0.3]]);
  return {
    group: g, cam,
    update: (t: number, abs: number) => {
      const u = clamp(t / S.dur);
      if (mode === "multiply") { mesh.count = Math.max(1, Math.floor(N * Math.pow(smooth(inv(0.05, 0.95, u)), 1.6))); }
      const col1 = mode === "collapse" ? easeOutCubic(inv(0, 0.9, t)) : 0;
      for (let i = 0; i < N; i++) { const p = P[i]; const k = 1 - col1; dm.position.set(p[0] * k, p[1] * k, p[2] * k); dm.rotation.set(0, Q[i] + abs * 0.05, 0.25 * Math.sin(Q[i] * 3)); dm.scale.setScalar(mode === "collapse" ? Math.max(1e-4, 1 - col1 * 0.9) : 1); dm.updateMatrix(); mesh.setMatrixAt(i, dm.matrix); }
      mesh.instanceMatrix.needsUpdate = true; (mesh.material as THREE.MeshBasicMaterial).opacity = 0.5 * (mode === "collapse" ? 1 - smooth(inv(0.6, 1.2, t)) : 1); mesh.visible = (mesh.material as THREE.MeshBasicMaterial).opacity > 0.01;
      if (mode === "collapse" && ring && bm && hl && glowP) {
        const k = ramp(t, 1.1, 1.9); const pulse = 0.65 + 0.35 * Math.sin(t * 6);
        (bm.material as THREE.MeshBasicMaterial).opacity = 0.4 * k * pulse; hl.material.opacity = 0.7 * k; ring.scale.setScalar(1 + 0.3 * Math.sin(t * 5)); (ring.material as THREE.MeshBasicMaterial).opacity = k; glowP.position.y = 0.12 * k + 0.05 * Math.sin(t * 4) * k;
        (bv.wMat as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.25;
      }
      tick(abs);
    },
  };
};

function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, env: THREE.Texture, wWorld: number) {
  return plate(wWorld, (wWorld * h) / w, [w, h], draw, { env });
}
const rrect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

/** The 1997 match room: dark glass monolith (machine) facing a seated figure outline across a board. phase: wide | tiles | q */
export const matchRoom: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "wide");
  const { g, tick } = stage(ctx, "void", { floorY: -0.62 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(11, 0.3, 6), new THREE.MeshStandardMaterial({ color: "#14131b", metalness: 0.7, roughness: 0.2, envMap: ctx.env, envMapIntensity: 1.2 })); table.position.y = -0.3; g.add(table);
  const bv = new BoardView(startPos(), { env: ctx.env }); bv.group.scale.setScalar(0.5); bv.group.position.set(0, 0, 0); g.add(bv.group);
  [[4, 1, 4, 3], [4, 6, 4, 4], [6, 0, 5, 2], [1, 7, 2, 5], [3, 1, 3, 3]].forEach((m) => bv.place(bv.find(m[0], m[1]), m[2], m[3]));
  // monolith
  const mono = new THREE.Group(); mono.position.set(-4.6, 0, 0);
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.2, 1.2), new THREE.MeshStandardMaterial({ color: "#0b0b12", metalness: 0.9, roughness: 0.16, envMap: ctx.env, envMapIntensity: 1.6 })); body.position.y = 2.6; mono.add(body);
  const slitMat = new THREE.MeshBasicMaterial({ color: col(PAL.ember), toneMapped: false }); const slit = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.2, 0.05), slitMat); slit.position.set(0, 2.7, 0.63); mono.add(slit);
  [-1.1, 1.1].forEach((x) => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.04, 5.2, 0.04), new THREE.MeshBasicMaterial({ color: col(PAL.gold), toneMapped: false })); e.position.set(x, 2.6, 0.62); mono.add(e); });
  mono.add(halo(PAL.ember, 9, 0.22, [0, 2.8, 1.2])); g.add(mono);
  const lbM = label("DEEP BLUE", { color: PAL.gold, worldH: 0.42, weight: 800 }); lbM.position.set(-4.6, 5.75, 0.6); g.add(lbM);
  // seated figure (abstract outline: capsule + head + chair)
  const fig = new THREE.Group(); fig.position.set(4.6, 0, 0);
  const dark = new THREE.MeshStandardMaterial({ color: "#0c0c12", metalness: 0.5, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.8 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.5, 6, 16), dark); torso.position.y = 1.9; fig.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 16), dark); head.position.y = 3.35; fig.add(head);
  const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.5, 6, 12), dark); sh.rotation.z = Math.PI / 2; sh.position.y = 2.75; fig.add(sh);
  [-1, 1].forEach((sx) => { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.4, 4, 10), dark); arm.position.set(sx * 0.95, 1.9, 0.5); arm.rotation.x = -0.9; fig.add(arm); });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 1.5), dark); seat.position.y = 0.95; fig.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.6, 0.2), dark); back.position.set(0, 2.2, -0.8); fig.add(back);
  const rimL = new THREE.PointLight(col(PAL.ice), 60, 14, 1.6); rimL.position.set(0, 3.4, -2.6); fig.add(rimL);
  fig.add(halo(PAL.ice, 7, 0.16, [0, 2.6, -1])); fig.rotation.y = -Math.PI / 2 + 0.0; fig.rotation.y = Math.PI / 2 * 0; g.add(fig);
  const lbF = label("KASPAROV", { color: PAL.ice, worldH: 0.42, weight: 800 }); lbF.position.set(4.6, 4.3, 0.2); g.add(lbF);
  // six match tiles along the front edge
  const tiles: { core: THREE.Mesh; mat: THREE.MeshBasicMaterial; num: THREE.Sprite }[] = [];
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 1.15; const shell = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.6), new THREE.MeshPhysicalMaterial({ color: "#cfd8f5", transparent: true, opacity: 0.35, roughness: 0.1, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.4 })); shell.position.set(x, 0.06, 2.55); g.add(shell);
    const mat = new THREE.MeshBasicMaterial({ color: col(PAL.gold), transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); const core = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.46), mat); core.position.set(x, 0.1, 2.55); g.add(core);
    const n = label(String(i + 1), { color: PAL.cream, worldH: 0.3, weight: 800 }); n.position.set(x, 0.55, 2.55); setOp(n, 0); g.add(n); tiles.push({ core, mat, num: n });
  }
  const ten = tiles.length; const tStart = phase === "tiles" ? 0.15 : 9e9;
  const cloud = glyphCloud("?", 900, 4.4, PAL.ember, { seed: 5, scatter: 3.2, size: 0.1 }); cloud.points.position.set(-4.6, 7.6, 0.4); g.add(cloud.points);
  const cams: Record<string, ReturnType<typeof ck>> = {
    wide: ck(S.dur, [[0, [-1.5, 3.4, 19.5], [0, 2.4, 0], 32, 0.3], [1, [2.2, 3.4, 15.2], [0, 2.0, 0], 32, 0.3]]),
    tiles: ck(S.dur, [[0, [-4.2, 1.0, 6.2], [-1.6, 0.2, 2.5], 32, 0.3], [0.55, [-0.8, 1.2, 5.6], [0.4, 0.3, 2.5], 32, 1], [1, [2.8, 1.6, 6.0], [1.4, 0.8, 2.2], 32, 0.3]]),
    q: ck(S.dur, [[0, [-1.2, 3.6, 12.4], [-3.8, 4.4, 0], 32, 0.3], [1, [-2.6, 4.2, 8.6], [-4.4, 5.3, 0], 30, 0.3]]),
  };
  const ts0 = tStart; void ten;
  return {
    group: g, cam: cams[phase] ?? cams.wide,
    update: (t: number, abs: number) => {
      tiles.forEach((tl, i) => { const k = phase === "tiles" ? ramp(t, ts0 + i * 0.3, ts0 + i * 0.3 + 0.35) : 0; tl.mat.opacity = k * 0.95; setOp(tl.num, k); });
      slitMat.color.set(PAL.ember).multiplyScalar(0.8 + 0.4 * Math.sin(abs * 2.2));
      const qs = phase === "q" ? 1 : 0; cloud.points.visible = qs > 0;
      if (qs) cloud.update(easeOutCubic(inv(0.1, sAt(S, 5, 4.2) - 0.0, t)), ramp(t, S.dur - 1.4, S.dur - 0.1), abs);
      tick(abs);
    },
  };
};

/** Score tiles: machine 3.5 vs human 2.5 as gold bars with half-lit tiles. */
export const scoreBars: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "void", { floorY: -0.5 });
  const cols = [{ x: -2.6, score: 3.5, c: PAL.ember, name: "DEEP BLUE", t0: wAt(S, "three and a half", 0, 3, 1.0) }, { x: 2.6, score: 2.5, c: PAL.ice, name: "KASPAROV", t0: wAt(S, "two and a half", 0, 3, 3.3) }];
  const cores: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; frac: number; col: number; k: number }[] = [];
  cols.forEach((cl, ci) => {
    for (let i = 0; i < 4; i++) {
      const full = cl.score - i >= 1; const half = !full && cl.score - i >= 0.5; const shell = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 1.0), new THREE.MeshPhysicalMaterial({ color: "#cfd8f5", transparent: true, opacity: 0.22, roughness: 0.08, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.5, depthWrite: false }));
      shell.position.set(cl.x, 0.5 + i * 0.7, 0); g.add(shell);
      if (full || half) { const mat = new THREE.MeshBasicMaterial({ color: col(half ? PAL.gold : cl.c), transparent: true, opacity: 0.95, toneMapped: false }); const m = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 0.8), mat); m.position.set(cl.x, 0.5 + i * 0.7, 0); g.add(m); cores.push({ mesh: m, mat, frac: half ? 0.5 : 1, col: ci, k: i }); }
    }
    const ln = label(cl.name, { color: cl.c, worldH: 0.36 }); ln.position.set(cl.x, -0.18, 1.3); g.add(ln);
    const big = label(String(cl.score), { color: PAL.cream, worldH: 1.3, weight: 900 }); big.position.set(cl.x, 4.6, 0); g.add(big); (cl as unknown as { big: THREE.Sprite }).big = big;
    g.add(halo(cl.c, 6, 0.18, [cl.x, 1.6, -0.6]));
  });
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.7, 64), new THREE.MeshBasicMaterial({ color: col(PAL.gold), transparent: true, opacity: 0.0, side: THREE.DoubleSide })); floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = -0.4; g.add(floorRing);
  return {
    group: g, cam: ck(S.dur, [[0, [-1.5, 2.4, 15.5], [0, 0.9, 0], 32, 0.3], [0.5, [0.8, 3.0, 14.4], [0, 1.1, 0], 32, 1], [1, [2.2, 3.4, 13.4], [0, 1.2, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      cores.forEach((c) => { const t0 = cols[c.col].t0 + c.k * 0.18; const e = easeOutBack(inv(t0, t0 + 0.5, t), 1.2); c.mesh.scale.set(1, Math.max(1e-3, e * c.frac), 1); c.mesh.position.y = 0.5 + c.k * 0.7 - (1 - c.frac * e) * 0.25; c.mat.opacity = 0.95 * Math.min(1, e * 2); });
      cols.forEach((cl) => { const big = (cl as unknown as { big: THREE.Sprite }).big; setOp(big, ramp(t, cl.t0, cl.t0 + 0.3)); big.scale.multiplyScalar(1); });
      void floorRing; tick(abs);
    },
  };
};

/** 1996 4-2 tile is overtaken by the 1997 result with a shockwave across the board. */
export const prevScore: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "void", { floorY: -0.52 });
  const bv = new BoardView([], { env: ctx.env }); bv.group.position.set(0, 0, -1.5); g.add(bv.group);
  const draw = (a: string, b: string, c1: string, big: string) => (c: CanvasRenderingContext2D) => { c.fillStyle = "#0e0e16"; rrect(c, 0, 0, 1000, 420, 44); c.fill(); c.strokeStyle = c1; c.lineWidth = 6; rrect(c, 8, 8, 984, 404, 38); c.stroke(); c.fillStyle = c1; c.font = `700 56px ${FONT_SANS}`; c.textAlign = "center"; c.fillText(a, 500, 100); c.fillStyle = C.cream; c.font = `900 190px ${FONT_SANS}`; c.fillText(big, 500, 290); c.font = `600 50px ${FONT_SANS}`; c.fillStyle = "rgba(247,242,228,.6)"; c.fillText(b, 500, 372); };
  const old = painted(1000, 420, draw("1996", "Kasparov won the match", PAL.ice, "4 – 2"), ctx.env, 5.2); old.group.position.set(-1.6, 3.2, 0.5); g.add(old.group);
  const nw = painted(1000, 420, draw("1997", "Deep Blue won the rematch", PAL.ember, "3.5 – 2.5"), ctx.env, 5.2); nw.group.position.set(1.0, 3.6, 2.0); g.add(nw.group);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color: col(PAL.ember), transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.03, -1.5); g.add(ring);
  const tn = sAt(S, 4, 1.6);
  return {
    group: g, cam: ck(S.dur, [[0, [-0.5, 3.6, 13.8], [0, 1.9, 0], 32, 0.3], [1, [1.8, 3.9, 12.4], [0.4, 2.2, 0.4], 32, 0.3]]),
    update: (t: number, abs: number) => {
      old.set(ramp(t, 0.2, 0.7) * (1 - 0.65 * ramp(t, tn, tn + 0.5))); old.group.position.x = -1.6 - 1.2 * ramp(t, tn, tn + 1.0); old.group.rotation.y = 0.12 * ramp(t, tn, tn + 1);
      const k = easeOutExpo(inv(tn, tn + 0.6, t)); nw.set(ramp(t, tn - 0.1, tn + 0.3)); nw.group.position.z = 6 - 4 * k; nw.group.scale.setScalar(0.6 + 0.4 * k);
      const rk = inv(tn + 0.2, tn + 1.7, t); ring.scale.setScalar(1 + rk * 12); (ring.material as THREE.MeshBasicMaterial).opacity = rk > 0 ? 0.9 * (1 - rk) : 0;
      tick(abs);
    },
  };
};

/** Thread from one move up to a single number; then the number becomes a verdict card. phase: thread | verdict */
export const threadNumber: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "thread");
  const { g, tick } = stage(ctx, "void", { floorY: -0.52 });
  const bv = new BoardView(startPos(), { env: ctx.env }); g.add(bv.group);
  bv.place(bv.find(4, 1), 4, 3);
  const a = new THREE.Vector3(sqX(4), 0.9, sqZ(3)), b = new THREE.Vector3(1.5, 5.2, -1.5);
  const th = curveTube([a, new THREE.Vector3(sqX(4) + 0.6, 2.6, sqZ(3) - 1.4), b], PAL.gold, 0.035, 1); g.add(th.mesh);
  const num = label("+0.3", { color: PAL.gold, worldH: 1.5, weight: 900 }); num.position.copy(b).add(new THREE.Vector3(0, 0.3, 0)); g.add(num);
  const nh = halo(PAL.gold, 7, 0.4, [b.x, b.y + 0.3, b.z]); g.add(nh);
  const card = painted(1000, 560, (c) => { c.fillStyle = "#101018"; rrect(c, 0, 0, 1000, 560, 44); c.fill(); c.strokeStyle = PAL.gold; c.lineWidth = 5; rrect(c, 8, 8, 984, 544, 38); c.stroke(); c.textAlign = "left"; c.fillStyle = "rgba(247,242,228,.6)"; c.font = `700 40px ${FONT_SANS}`; c.fillText("ENGINE VERDICT  (illustration)", 60, 92); c.fillStyle = PAL.gold; c.font = `900 220px ${FONT_SANS}`; c.fillText("+0.3", 60, 330); c.fillStyle = C.cream; c.font = `600 52px ${FONT_SANS}`; c.fillText("White is slightly better", 60, 410); c.fillStyle = "rgba(247,242,228,.55)"; c.font = `500 40px ${FONT_MONO}`; c.fillText("score in pawns, from White's side", 60, 480); }, ctx.env, 4.6);
  card.group.position.set(2.2, 4.2, -1.0); g.add(card.group);
  const cams = phase === "thread"
    ? ck(S.dur, [[0, [0, 9, 9.5], [0, 1.8, 0], 32, 0.3], [0.6, [-2.8, 6.2, 11.2], [0.6, 2.8, -0.6], 32, 1], [1, [-1.2, 4.6, 12.8], [1.2, 3.8, -1], 32, 0.3]])
    : ck(S.dur, [[0, [-1.2, 4.6, 12.8], [1.2, 3.8, -1], 32, 0.3], [1, [0.4, 7.2, 8.2], [0.6, 0.4, 0.2], 32, 0.3]]);
  return {
    group: g, cam: cams,
    update: (t: number, abs: number) => {
      if (phase === "thread") { th.set(easeOutCubic(inv(0.4, 2.4, t))); const k = ramp(t, 2.1, 2.7); setOp(num, k); nh.material.opacity = 0.4 * k; card.set(0); }
      else { th.set(1); const f = ramp(t, 0.2, 1.1); setOp(num, 1 - f); nh.material.opacity = 0.4 * (1 - f * 0.4); card.set(f); card.group.rotation.y = (1 - f) * 1.4 - 0.15; }
      tick(abs);
    },
  };
};
