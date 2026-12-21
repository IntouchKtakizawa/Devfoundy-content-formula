import * as THREE from "three";
import { FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";
import { inv, lerp, mulberry32, smooth } from "../../../components/core/math";
import { backdrop, canvasTex, label } from "./film-b-common";
import { glowSprite, motes } from "../stage";
import type { ShotCtx, Timeline } from "../types";

export const VERM = "#d9431e";
const BRASS = "#b58b4c";
const MAJ = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
const MIN = ["Am", "Em", "Bm", "F#m", "C#m", "G#m", "Ebm", "Bbm", "Fm", "Cm", "Gm", "Dm"];
const MAJ_PC = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
const MIN_PC = [9, 4, 11, 6, 1, 8, 3, 10, 5, 0, 7, 2];
export const PROG = [0, 9, 5, 7]; // example progression C - Am - F - G (roots)
const CHORD_TONES = [[0, 4, 7], [9, 0, 4], [5, 9, 0], [7, 11, 2]].flat();
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11], MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

export type Cand = { name: string; tonic: number; minor: boolean; score: number; bonus: "start" | "end" | "both" | null };
export const CANDS: Cand[] = [...MAJ_PC.map((p, i) => [MAJ[i], p, false] as const), ...MIN_PC.map((p, i) => [MIN[i], p, true] as const)].map(([name, tonic, minor]) => {
  const sc = (minor ? MINOR_SCALE : MAJOR_SCALE).map((x) => (x + tonic) % 12);
  const score = CHORD_TONES.filter((n) => sc.includes(n)).length;
  const s = PROG[0] === tonic, e = PROG[PROG.length - 1] === tonic;
  return { name, tonic, minor, score, bonus: s && e ? "both" : s ? "start" : e ? "end" : null };
});
export const WINNER = CANDS.reduce((b, c, i) => ((c.score + (c.bonus ? 1 : 0)) > (CANDS[b].score + (CANDS[b].bonus ? 1 : 0)) ? i : b), 0);

function sector(inner: number, outer: number, ang: number, depth: number) {
  const s = new THREE.Shape(); s.absarc(0, 0, outer, -ang / 2, ang / 2, false); s.absarc(0, 0, inner, ang / 2, -ang / 2, true); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2, curveSegments: 10 });
}

export function buildStage(ctx: ShotCtx, T: Timeline) {
  const key = {
    wake: T.find("stagewrite").s - 0.1, every: T.find("every").s, majorE: T.find("major").e, minorS: T.find("minor").s, minorE: T.find("minor").e,
    all24: T.find("twentyfour").s, count0: T.sentence(4).s + 0.2, count1: T.sentence(4).e - 0.5,
    starts: T.find("starts").s, ends: T.find("ends").s, highest: T.find("highest").s, wins: T.find("wins").e,
    plain: T.find("plain").s, codeE: T.find("code").e, s8: T.sentence(8).s,
  };
  const g = new THREE.Group();
  g.add(backdrop([[0, "#0b0504"], [0.5, "#1c0e08"], [0.52, "#120a06"], [1, "#050202"]]));
  g.add(new THREE.AmbientLight(0xffd9b0, 0.35));
  const kl = new THREE.DirectionalLight(0xfff0dc, 1.8); kl.position.set(3, 8, 9); g.add(kl);
  const rim = new THREE.PointLight(new THREE.Color(VERM), 60, 40, 1.4); rim.position.set(-6, 4, -3); g.add(rim);
  const fill = new THREE.PointLight(0xffc990, 28, 30, 1.5); fill.position.set(5, 2, 6); g.add(fill);
  // stage floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: "#241109", roughness: 0.22, metalness: 0.4, envMap: ctx.env, envMapIntensity: 0.8 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  // curtains
  const cur = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 12, 0.5), new THREE.MeshStandardMaterial({ color: "#3a0f0b", roughness: 0.8, metalness: 0.0 }), 22); const m4 = new THREE.Matrix4(); const r = mulberry32(5);
  for (let i = 0; i < 22; i++) { m4.makeScale(1, 0.9 + r() * 0.25, 1); m4.setPosition(-10 + i * 0.95, 6, -7 - Math.sin(i * 0.9) * 0.35); cur.setMatrixAt(i, m4); }
  g.add(cur);
  // footlights
  const foot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.7), toneMapped: false }), 16);
  for (let i = 0; i < 16; i++) { m4.makeTranslation(-5.6 + i * 0.75, 0.06, 4.5); foot.setMatrixAt(i, m4); } g.add(foot);
  // spot cones
  const spots: THREE.Mesh[] = [];
  [[-2.5, 0.2], [2.5, -0.2], [0, 0]].forEach(([x, rz], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(2.4, 10, 28, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc080"), transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); c.position.set(x * 1.4, 7, -1.5); c.rotation.z = rz * 0.3 + (x > 0 ? -0.16 : x < 0 ? 0.16 : 0); g.add(c); spots.push(c); void i; });
  const mo = motes(220, [16, 10, 12], "#ffc890", 9, 0.05); mo.points.position.set(0, 3, 0); g.add(mo.points);

  // ---- wheel ----
  const wheel = new THREE.Group(); wheel.position.set(0, 1.95, 0); g.add(wheel);
  const brass = (rough = 0.3) => new THREE.MeshPhysicalMaterial({ color: BRASS, roughness: rough, metalness: 1, clearcoat: 0.4, clearcoatRoughness: 0.3, envMap: ctx.env, envMapIntensity: 1.4, emissive: new THREE.Color(VERM), emissiveIntensity: 0 });
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.05, 16, 96), brass(0.25)); wheel.add(rimT);
  const back = new THREE.Mesh(new THREE.CircleGeometry(1.56, 64), new THREE.MeshStandardMaterial({ color: "#1a0d08", roughness: 0.6, metalness: 0.3, envMap: ctx.env, envMapIntensity: 0.4 })); back.position.z = -0.05; wheel.add(back);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.14, 48), brass(0.2)); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  const hubL = label("24 KEYS", 0.12, { color: "#2a160b", font: FONT_MONO, weight: 800 }); hubL.position.z = 0.09; wheel.add(hubL);
  const geoO = sector(1.0, 1.5, (Math.PI * 2 / 12) * 0.9, 0.14); geoO.translate(-1.25, 0, -0.07);
  const geoI = sector(0.52, 0.96, (Math.PI * 2 / 12) * 0.9, 0.14); geoI.translate(-0.74, 0, -0.07);
  type Slot = { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; badge: THREE.Mesh; base: THREE.Vector3; th: number; rm: number };
  const slots: Slot[] = [];
  CANDS.forEach((c, i) => {
    const outer = i < 12; const j = outer ? i : i - 12; const th = Math.PI / 2 - j * ((Math.PI * 2) / 12); const rm = outer ? 1.25 : 0.74;
    const mat = brass(0.32); const mesh = new THREE.Mesh(outer ? geoO : geoI, mat);
    const base = new THREE.Vector3(Math.cos(th) * rm, Math.sin(th) * rm, 0); mesh.position.copy(base); mesh.rotation.z = th; wheel.add(mesh);
    const lb = label(c.name, outer ? 0.19 : 0.16, { color: "#2a160b", weight: 900, font: FONT_SANS }); lb.position.set(outer ? -0.1 : -0.09, 0, 0.1); lb.rotation.z = -th; mesh.add(lb);
    const br = rm + (outer ? 0.2 : 0.17);
    const badge = label(String(c.score), outer ? 0.15 : 0.13, { color: "#fff3df", bg: "rgba(20,8,4,.92)", weight: 900, radius: 30, glow: "#ffb070" }); badge.position.set(Math.cos(th) * br, Math.sin(th) * br, 0.3); badge.visible = false;
    wheel.add(badge); slots.push({ mesh, mat, badge, base, th, rm });
  });
  const sweepGeo = (a: number, b: number) => new THREE.RingGeometry(a, b, 24, 1, 0, 0.5);
  const sweepO = new THREE.Mesh(sweepGeo(1.0, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.2, 0.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); sweepO.position.z = 0.12; wheel.add(sweepO);
  const sweepI = new THREE.Mesh(sweepGeo(0.52, 0.96), sweepO.material.clone()); sweepI.position.z = 0.12; wheel.add(sweepI);
  const halo = glowSprite(VERM, 7, 0); halo.position.set(0, 0, -0.6); wheel.add(halo);
  const flash = glowSprite("#ffd9a0", 6, 0); flash.position.set(0, 3.15 - 1.95, 0.6); wheel.add(flash);
  // legs
  const stand = new THREE.Group(); [-0.9, 0.9].forEach((x) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.0, 10), brass(0.3)); l.position.set(x, 0.95, -0.1); l.rotation.z = x > 0 ? 0.28 : -0.28; stand.add(l); }); const foot2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.08, 40), brass(0.35)); foot2.position.y = 0.04; stand.add(foot2); g.add(stand);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.55, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; g.add(shadow);

  // ---- code panel ----
  const CPW = 480, CPH = 740; const cTex = canvasTex(CPW, CPH, () => undefined); const cc = (cTex.image as HTMLCanvasElement).getContext("2d")!;
  const cMat = new THREE.MeshBasicMaterial({ map: cTex, transparent: true, toneMapped: false, depthWrite: false });
  const code = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.08), cMat); code.position.set(1.4, 1.95, 0.1); g.add(code);
  const cLab = label("20 LINES - ILLUSTRATION", 0.075, { color: "rgba(255,230,200,.7)", font: FONT_MONO, weight: 700 }); cLab.position.set(1.4, 0.8, 0.12); g.add(cLab);
  const cr = mulberry32(21); const lineSpec = Array.from({ length: 20 }, (_, i) => ({ w: 0.25 + cr() * 0.6, ind: [0, 1, 1, 2, 0][Math.floor(cr() * 5)], i }));

  const touch = (i: number, abs: number) => {
    // sweep passes: outer slots over [every, majorE], inner over [minorS-0.8, minorE], replay at s8
    const o = i < 12; const j = o ? i : i - 12; const f = j / 12;
    const a0 = o ? lerp(key.every, key.majorE, f) : lerp(key.minorS - 0.9, key.minorE, f);
    const b0 = o ? lerp(key.s8, key.s8 + 0.9, f) : lerp(key.s8 + 0.9, key.s8 + 1.8, f);
    return [smooth(inv(a0, a0 + 0.25, abs)), Math.exp(-Math.pow((abs - a0 - 0.1) * 3, 2)), Math.exp(-Math.pow((abs - b0 - 0.1) * 4, 2))] as const;
  };
  const update = (abs: number) => {
    const wake = smooth(inv(key.wake, key.wake + 1.4, abs)); const all = smooth(inv(key.all24, key.all24 + 0.6, abs));
    const step = (key.count1 - key.count0) / 24; const hi = smooth(inv(key.highest, key.highest + 0.7, abs)); const thump = abs >= key.wins ? 1 : 0;
    const tt = smooth(inv(key.wins, key.wins + 0.35, abs)); const th = Math.exp(-Math.pow((abs - key.wins - 0.05) * 6, 2));
    CANDS.forEach((c, i) => {
      const s = slots[i]; const [seen, spark, replay] = touch(i, abs);
      let h = 0.12 * wake + 0.18 * all + 0.2 * seen * (1 - all) * 0.6;
      const tk = key.count0 + i * step; const cnt = smooth(inv(tk, tk + 0.3, abs)); const tgt = Math.pow(c.score / 12, 3) * 0.95 + 0.05;
      h = Math.max(h, 0.3 * all + (tgt - 0.3 * all) * cnt * 1.0);
      let pulse = spark * 1.1 + Math.exp(-Math.pow((abs - tk - 0.12) * 5, 2)) * 0.9;
      if (c.bonus) { const bt = c.bonus === "end" ? key.ends : key.starts; const bt2 = c.bonus === "both" ? key.ends : bt; const bp = (t0: number) => smooth(inv(t0, t0 + 0.25, abs)); h += 0.35 * Math.max(bp(bt), c.bonus === "both" ? bp(bt2) : 0); pulse += Math.exp(-Math.pow((abs - bt - 0.15) * 3, 2)) * 1.1; }
      const win = i === WINNER;
      h = lerp(h, win ? 1.55 : 0.1, hi);
      if (win) { h += 0.0; pulse += th * 1.6; }
      h += replay * 0.8 * (1 - hi * 0 );
      const e = Math.max(0, h) * 1.4 + pulse * 0.8;
      s.mat.emissiveIntensity = e; s.mat.emissive.set(win && hi > 0.5 ? "#ff8a3a" : VERM);
      s.badge.visible = cnt > 0.4 && hi < 0.5 && !(i >= 12 && false); if (s.badge.visible) { s.badge.scale.setScalar(0.8 + 0.3 * Math.exp(-Math.pow((abs - tk - 0.25) * 4, 2))); (s.badge.material as THREE.MeshBasicMaterial).opacity = smooth(inv(tk + 0.1, tk + 0.4, abs)) * (1 - hi); }
      // winner rises forward
      const rise = win ? tt * 0.55 + smooth(inv(key.highest, key.highest + 0.7, abs)) * 0.3 : 0;
      s.mesh.position.set(s.base.x, s.base.y, rise); s.mesh.scale.setScalar(win ? 1 + 0.12 * tt : 1);
    });
    const sw = (m: THREE.Mesh, t0: number, t1: number, rev: number) => { const p = inv(t0, t1, abs); (m.material as THREE.MeshBasicMaterial).opacity = p > 0 && p < 1 ? 0.55 : 0; m.rotation.z = Math.PI / 2 + 0.25 - p * Math.PI * 2 - 0.5; void rev; };
    sw(sweepO, key.every, key.majorE, 0); sw(sweepI, key.minorS - 0.9, key.minorE, 0);
    if (abs >= key.s8) { const p = inv(key.s8, key.s8 + 0.9, abs); const q = inv(key.s8 + 0.9, key.s8 + 1.8, abs); (sweepO.material as THREE.MeshBasicMaterial).opacity = p > 0 && p < 1 ? 0.55 : 0; (sweepI.material as THREE.MeshBasicMaterial).opacity = q > 0 && q < 1 ? 0.55 : 0; sweepO.rotation.z = Math.PI / 2 + 0.25 - p * Math.PI * 2 - 0.5; sweepI.rotation.z = Math.PI / 2 + 0.25 - q * Math.PI * 2 - 0.5; }
    // body glow
    rimT.material.emissiveIntensity = 0.5 * wake + 0.4 * th; hub.material.emissiveIntensity = 0.3 * wake;
    halo.material.opacity = 0.3 * wake + 0.35 * th; flash.material.opacity = 0.9 * th * thump;
    // shift left + code panel
    const sh = smooth(inv(key.plain - 0.3, key.plain + 0.8, abs)); wheel.position.x = -1.0 * sh; wheel.scale.setScalar(1 - 0.2 * sh + 0.03 * th);
    stand.position.x = -1.0 * sh; stand.scale.setScalar(1 - 0.2 * sh); shadow.position.x = -1.0 * sh;
    const cp = smooth(inv(key.plain - 0.2, key.plain + 0.6, abs)); code.visible = cLab.visible = cp > 0.01; cMat.opacity = cp; (cLab.material as THREE.MeshBasicMaterial).opacity = cp;
    cc.clearRect(0, 0, CPW, CPH); cc.fillStyle = "rgba(28,13,8,0.94)"; cc.beginPath(); cc.roundRect(0, 0, CPW, CPH, 30); cc.fill(); cc.strokeStyle = "rgba(217,67,30,.7)"; cc.lineWidth = 4; cc.stroke();
    lineSpec.forEach((l, i) => { const a = smooth(inv(lerp(key.plain, key.codeE, i / 20), lerp(key.plain, key.codeE, i / 20) + 0.25, abs)); cc.globalAlpha = a; cc.fillStyle = "rgba(255,220,180,.35)"; cc.font = `700 20px ${FONT_MONO}`; cc.fillText(String(i + 1).padStart(2, " "), 22, 62 + i * 31); cc.fillStyle = i % 5 === 3 ? "#ff8a52" : "rgba(247,236,216,.9)"; cc.beginPath(); cc.roundRect(62 + l.ind * 28, 46 + i * 31, 330 * l.w * a, 14, 7); cc.fill(); });
    cc.globalAlpha = 1; cTex.needsUpdate = true;
    spots.forEach((s, i) => { (s.material as THREE.MeshBasicMaterial).opacity = 0.03 + 0.03 * wake + 0.01 * Math.sin(abs * 0.5 + i); }); mo.update(abs);
  };
  return { group: g, update, key, wheel, slots };
}
