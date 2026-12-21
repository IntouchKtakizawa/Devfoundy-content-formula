import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../components/core/common";
import { clamp, easeOutCubic, inv, mulberry32, smooth, win } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes, col } from "../kit/stage";
import { F, additive, canvasTex, darkFloor, kin, labelPlane, shaftTex } from "../kit/props/film-f-common";
import script from "../scripts/s028.json";

const PINK = "#f398aa";
const GREEN = "#6fe3a0";
const RED = "#ff2e4f";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const T = new Timeline(timing);

// ---- narration anchors ----
const tRoll = F(T, "rolled out").s;
const tSeven = F(T, "seven").s;
const tMissed = F(T, "missed").s;
const tFlag = F(T, "flag").s;
const tWoke = F(T, "woke").s;
const tOrders = F(T, "orders").s;
const t45 = F(T, "forty-five minutes").s;
const t400 = F(T, "four hundred million", 1).s;
const tScr = F(T, "scramble").s;
const tScript = F(T, "script").s;
const tEvery = F(T, "every server").s;
const tSwitch = F(T, "switch").s;
const S7 = T.sentence(7).s;
const S6 = T.sentence(6).s;
const S5 = T.sentence(5).s;
const ordersEnd = S7 + 0.4;

const N = 8, GAP = 0.64, ROW_Y0 = 0.08;
const xOf = (i: number) => (i - 3.5) * GAP;
const IDLE = col("#8aa0c8").multiplyScalar(0.3);
const IDLE8 = col(PINK).multiplyScalar(0.6);
const DARK8 = col("#2a1218");
const cGreen = col(GREEN), cRed = col(RED), cPink = col(PINK);

/** state colour of server i at absolute time */
function serverColor(i: number, abs: number, out: THREE.Color) {
  const sweep1 = inv(tRoll + 0.15, tRoll + 3.0, abs) * 9;
  const sweep2 = inv(tScript - 0.1, tScript + 1.3, abs) * 9;
  if (i < 7) out.copy(IDLE).lerp(cGreen, smooth(clamp(sweep1 - i)));
  else {
    out.copy(IDLE8).lerp(DARK8, smooth(inv(tRoll + 1.5, tRoll + 3.2, abs)));
    const red = smooth(inv(tFlag - 0.15, tFlag + 0.35, abs));
    const flick = abs > tFlag && abs < S7 ? 0.65 + 0.35 * Math.sin(abs * 38) * Math.sin(abs * 7.3) : 1;
    out.lerp(cRed.clone().multiplyScalar(flick), red);
  }
  out.lerp(cGreen, smooth(clamp(sweep2 - i)));
  return out;
}

function orderRate(abs: number) { return smooth(inv(tOrders - 0.1, tOrders + 2.6, abs)) * (1 - smooth(inv(ordersEnd, ordersEnd + 1.2, abs))); }

type Opts = { withSwitch?: boolean };

function rack(ctx: ShotCtx, opts: Opts = {}) {
  const g = new THREE.Group();
  g.add(new THREE.AmbientLight(0x9aa6c8, 0.55));
  const key = new THREE.DirectionalLight(0xdfe6ff, 2.0); key.position.set(3, 7, 8); g.add(key);
  const rim = new THREE.PointLight(col(PINK), 70, 30, 1.6); rim.position.set(-5, 3, -2.5); g.add(rim);
  const fill = new THREE.PointLight(0x7a8cff, 40, 30, 1.6); fill.position.set(6, 2.2, 4); g.add(fill);
  const alarm = new THREE.PointLight(col(PINK), 0, 22, 1.5); alarm.position.set(0, 3.2, 3.5); g.add(alarm);
  const redGlow = new THREE.PointLight(col(RED), 0, 12, 1.8); redGlow.position.set(xOf(7), 1.2, 1.6); g.add(redGlow);

  g.add(darkFloor(ctx.env, 0, 90, "#0a0a10", 0.16, 0.92));
  // neon floor strips + overhead bars
  const neonMat = new THREE.MeshBasicMaterial({ color: col(PINK).multiplyScalar(2.2), toneMapped: false });
  for (const z of [2.2, -1.5, -4.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(60, 0.02, 0.07), neonMat); b.position.set(0, 0.012, z); g.add(b); }
  const barMat = new THREE.MeshBasicMaterial({ color: col("#cfd8ff").multiplyScalar(0.7), toneMapped: false });
  for (const z of [1.0, -1.8, -4.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(30, 0.05, 0.16), barMat); b.position.set(0, 3.5, z); g.add(b); }
  // back wall of cabinets with random LEDs
  const rnd = mulberry32(28);
  const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 3.0, 0.9), new THREE.MeshStandardMaterial({ color: "#14151c", metalness: 0.8, roughness: 0.4, envMap: ctx.env, envMapIntensity: 0.8 }), 26);
  const led = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ toneMapped: false }), 26 * 22);
  const d = new THREE.Object3D(); let li = 0;
  for (let i = 0; i < 26; i++) {
    const x = (i - 12.5) * 1.0; d.position.set(x, 1.5, -5.4); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); wall.setMatrixAt(i, d.matrix);
    for (let k = 0; k < 22; k++) { d.position.set(x + (rnd() - 0.5) * 0.7, 0.3 + rnd() * 2.5, -4.93); d.updateMatrix(); led.setMatrixAt(li, d.matrix); led.setColorAt(li, (rnd() > 0.5 ? col(PINK) : col("#7a8cff")).multiplyScalar(0.4 + rnd() * 1.6)); li++; }
  }
  g.add(wall, led);

  // servers
  const glass = new THREE.MeshPhysicalMaterial({ color: "#10131c", metalness: 0.2, roughness: 0.06, transparent: true, opacity: 0.32, envMap: ctx.env, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false });
  const frameMat = new THREE.MeshStandardMaterial({ color: "#aab2c8", metalness: 1, roughness: 0.22, envMap: ctx.env, envMapIntensity: 1.6 });
  const W = 0.5, H = 2.0, D = 0.72;
  const bays = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.065, 0.02), new THREE.MeshBasicMaterial({ toneMapped: false }), N * 11);
  const sprites: THREE.Sprite[] = [];
  const glassGeo = new RoundedBoxGeometry(W, H, D, 3, 0.05);
  const post = new THREE.BoxGeometry(0.025, H, 0.025); const plate = new THREE.BoxGeometry(W + 0.02, 0.04, D + 0.02);
  const labels: THREE.Mesh[] = [];
  for (let i = 0; i < N; i++) {
    const cab = new THREE.Mesh(glassGeo, glass); cab.position.set(xOf(i), ROW_Y0 + H / 2, 0); cab.renderOrder = 2; g.add(cab);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(post, frameMat); p.position.set(xOf(i) + sx * (W / 2), ROW_Y0 + H / 2, sz * (D / 2)); g.add(p); }
    for (const yy of [0, H]) { const p = new THREE.Mesh(plate, frameMat); p.position.set(xOf(i), ROW_Y0 + yy, 0); g.add(p); }
    const sp = glowSprite("#ffffff", 2.4, 0.55); sp.position.set(xOf(i), ROW_Y0 + H / 2, -0.5); g.add(sp); sprites.push(sp);
    const lab = labelPlane(String(i + 1).padStart(2, "0"), 0.34, 0.14, { color: i === 7 ? PINK : "#aeb6d4", font: FONT_MONO, px: 128, opacity: 0.9 }); lab.position.set(xOf(i), 0.015, D / 2 + 0.28); lab.rotation.x = -Math.PI / 2; g.add(lab);
    labels.push(lab);
  }
  g.add(bays);
  const pools: THREE.Sprite[] = [];
  for (let i = 0; i < N; i++) { const pl = glowSprite('#ffffff', 2.2, 0.4); pl.scale.set(1.5, 1.5, 1); pl.position.set(xOf(i), 0.05, 0.9); g.add(pl); pools.push(pl); }

  // sweep bar (new version) + second sweep (script)
  const shaft = shaftTex("#ffffff");
  const bar1 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.1), additive(shaft, "#9fe9c0", 0.9)); bar1.rotation.z = Math.PI; bar1.position.set(0, ROW_Y0 + 1.55, 0.5); g.add(bar1);
  const bar2 = bar1.clone(); bar2.material = additive(shaft, "#b8ffd8", 0.9); g.add(bar2);

  // flag + old code panel by the eighth server
  const flagPanel = canvasTex(512, 640, (c) => {
    c.fillStyle = "#0e0c12"; c.fillRect(0, 0, 512, 640);
    c.strokeStyle = PINK; c.lineWidth = 6; c.strokeRect(6, 6, 500, 628);
    c.font = `800 54px ${FONT_MONO}`; c.fillStyle = "#e9e3d6"; c.textAlign = "left"; c.fillText("old code", 36, 92);
    for (let k = 0; k < 9; k++) { c.fillStyle = k % 3 === 0 ? PINK : "#4a4658"; c.fillRect(36 + (k % 2) * 30, 140 + k * 36, 200 + ((k * 73) % 220), 14); }
    c.fillStyle = "#e9e3d6"; c.font = `800 46px ${FONT_MONO}`; c.fillText("flag", 36, 528);
    c.fillStyle = "#2a2733"; c.beginPath(); c.roundRect(200, 490, 150, 56, 28); c.fill();
  });
  const flagMat = new THREE.MeshBasicMaterial({ map: flagPanel, transparent: true, toneMapped: false, depthWrite: false });
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.125), flagMat); fp.position.set(xOf(7) + 0.78, 1.25, 0.5); fp.rotation.y = -0.35; g.add(fp);
  const knob = new THREE.Mesh(new THREE.CircleGeometry(0.036, 24), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); fp.add(knob);
  const flagHalo = glowSprite(RED, 1.6, 0); flagHalo.position.copy(fp.position); flagHalo.position.z += 0.1; g.add(flagHalo);

  // orders stream
  const NO = 220;
  const ordMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const ord = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.03), ordMat, NO); ord.frustumCulled = false;
  const seeds = Array.from({ length: NO }, () => [rnd(), rnd(), rnd(), rnd(), rnd()]);
  g.add(ord);

  // alarm beacon & kill-switch prop
  let kill: THREE.Group | null = null; let killCap: THREE.Mesh | null = null; let killMat: THREE.MeshStandardMaterial | null = null; let killGlow: THREE.Sprite | null = null;
  const checks: THREE.Mesh[] = [];
  if (opts.withSwitch) {
    kill = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.5, 48), new THREE.MeshStandardMaterial({ color: "#1a1b22", metalness: 0.95, roughness: 0.25, envMap: ctx.env, envMapIntensity: 1.4 })); base.position.y = 0.25; kill.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 16, 64), new THREE.MeshBasicMaterial({ color: col(PINK).multiplyScalar(2), toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.52; kill.add(ring);
    killMat = new THREE.MeshStandardMaterial({ color: "#d81b3c", emissive: col("#ff2e4f"), emissiveIntensity: 0.5, metalness: 0.2, roughness: 0.25, envMap: ctx.env, envMapIntensity: 1.2 });
    killCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.4, 48), killMat); killCap.position.y = 0.78; kill.add(killCap);
    killGlow = glowSprite(PINK, 4.5, 0); killGlow.position.y = 0.9; kill.add(killGlow);
    kill.position.set(0, 0, 6.2); g.add(kill);
    const chk = canvasTex(128, 128, (c) => { c.strokeStyle = "#7dffb6"; c.lineWidth = 18; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(24, 70); c.lineTo(52, 98); c.lineTo(104, 32); c.stroke(); });
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: chk, transparent: true, toneMapped: false, depthWrite: false })); m.position.set(xOf(i), 2.45, 0); g.add(m); checks.push(m); }
  }

  const m = motes(150, [14, 6, 10], PINK, 28, 0.05); m.points.position.set(0, 1.8, 0); g.add(m.points);
  const tmp = new THREE.Color(); const dm = new THREE.Object3D(); const ac = new THREE.Color();

  const update = (_l: number, abs: number) => {
    const sweep1 = inv(tRoll + 0.15, tRoll + 3.0, abs) * 9;
    const sweep2 = inv(tScript - 0.1, tScript + 1.3, abs) * 9;
    for (let i = 0; i < N; i++) {
      serverColor(i, abs, tmp);
      const dead = i === 7 && abs > tRoll + 1.5 && abs < tFlag - 0.1;
      for (let k = 0; k < 11; k++) {
        const blink = dead ? 0.15 : 0.62 + 0.38 * Math.sin(abs * (2.2 + k * 0.37) + i * 1.9 + k);
        dm.position.set(xOf(i), ROW_Y0 + 0.2 + k * 0.158, D / 2 + 0.004); dm.updateMatrix(); bays.setMatrixAt(i * 11 + k, dm.matrix);
        ac.copy(tmp).multiplyScalar(1.7 * blink); bays.setColorAt(i * 11 + k, ac);
      }
      const sm = sprites[i].material as THREE.SpriteMaterial; sm.color.copy(tmp); const pm2 = pools[i].material as THREE.SpriteMaterial; pm2.color.copy(tmp); pm2.opacity = dead ? 0.05 : 0.35; sm.opacity = (dead ? 0.05 : 0.45) * (i === 7 && abs > tFlag ? 1.2 : 1);
    }
    bays.instanceMatrix.needsUpdate = true; if (bays.instanceColor) bays.instanceColor.needsUpdate = true;
    // sweeps
    const x1 = (sweep1 - 3.5) * GAP; bar1.visible = sweep1 > 0.01 && sweep1 < 8.9; bar1.position.x = x1; (bar1.material as THREE.MeshBasicMaterial).opacity = 0.9 * Math.min(1, sweep1 * 2) * (1 - smooth(inv(7, 8.8, sweep1)) * 0.8);
    const x2 = (sweep2 - 3.5) * GAP; bar2.visible = sweep2 > 0.01 && sweep2 < 8.9; bar2.position.x = x2; (bar2.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - smooth(inv(7.5, 8.9, sweep2)));
    // flag panel
    const fk = smooth(inv(tFlag - 0.6, tFlag, abs)) * (1 - smooth(inv(ordersEnd - 0.3, ordersEnd + 0.6, abs)));
    fp.visible = fk > 0.01; flagMat.opacity = fk; fp.position.y = 1.25 + Math.sin(abs * 1.2) * 0.04;
    const on = smooth(inv(tFlag, tFlag + 0.25, abs)) * (abs < S7 ? 1 : 0);
    knob.visible = fp.visible; knob.position.set((-0.5 + (200 + 28 + on * 94) / 512) * 0.9, (0.5 - 518 / 640) * 1.125, 0.01);
    (knob.material as THREE.MeshBasicMaterial).color.set(on > 0.5 ? RED : "#8a8798");
    const fh = flagHalo.material as THREE.SpriteMaterial; fh.opacity = fk * on * (0.4 + 0.3 * Math.sin(abs * 30));
    redGlow.intensity = 45 * on * (abs < S7 ? 0.7 + 0.3 * Math.sin(abs * 31) : 0) * (0.5 + 0.5 * Math.min(1, fk * 2));
    // alarm
    const al = smooth(inv(S6 - 0.2, S6 + 0.5, abs)) * (1 - smooth(inv(S7 - 0.2, S7 + 0.5, abs)));
    alarm.intensity = 95 * al * (0.5 + 0.5 * Math.sin(abs * 8));
    // orders
    const rate = orderRate(abs);
    for (let j = 0; j < NO; j++) {
      const s = seeds[j]; const life = 2.2; const age = ((abs * (0.7 + s[3] * 0.6) + s[4] * life) % life);
      if (rate < s[2]) { dm.scale.setScalar(0.0001); dm.position.set(0, -9, 0); }
      else {
        const lane = Math.floor(s[0] * 6) - 2.5;
        const x = xOf(7) + lane * 0.1 + (s[1] - 0.5) * 0.25 * age + Math.sin(age * 5 + j) * 0.04;
        const vz = 1.4 + s[1] * 3.0, vy = 0.2 + s[0] * 2.2;
        const y = Math.max(0.02, 1.5 + vy * age - 2.1 * age * age);
        dm.position.set(x, y, 0.6 + vz * age); dm.scale.setScalar(Math.max(0.05, (1 - age / life) * (0.6 + s[3] * 0.7)));
      }
      dm.rotation.set(0, 0, (s[0] - 0.5) * 0.6); dm.updateMatrix(); ord.setMatrixAt(j, dm.matrix);
      ord.setColorAt(j, (s[2] > 0.5 ? col(GREEN) : col(PINK)).multiplyScalar(0.85));
    }
    dm.rotation.set(0, 0, 0); dm.scale.setScalar(1);
    ord.instanceMatrix.needsUpdate = true; if (ord.instanceColor) ord.instanceColor.needsUpdate = true;
    // kill switch + checks
    if (kill && killMat && killGlow && killCap) {
      const kk = smooth(inv(tSwitch - 0.15, tSwitch + 0.6, abs));
      killMat.emissiveIntensity = 0.5 + 2.2 * kk * (0.75 + 0.25 * Math.sin(abs * 3));
      (killGlow.material as THREE.SpriteMaterial).opacity = 0.65 * kk;
      kill.position.y = Math.sin(abs * 0.9) * 0.03;
      killCap.position.y = 0.78 - 0.04 * Math.max(0, Math.sin(abs * 3)) * kk;
      checks.forEach((c, i) => { const a = F(T, "every server").s + i * 0.2; const k = smooth(inv(a, a + 0.3, abs)); c.visible = k > 0.01; c.scale.setScalar(0.5 + 0.5 * k + (k < 1 ? 0.2 : 0)); c.position.y = 2.45 + Math.sin(abs * 1.5 + i) * 0.04; });
    }
    m.update(abs);
    for (const lab of labels) (lab.material as THREE.MeshBasicMaterial).opacity = 0.9;
  };
  return { group: g, update };
}

/** The wall of switches (shot 5): many identical toggles, one eventually found. */
function switchWall(ctx: ShotCtx, D: number): ShotInstance {
  const g = new THREE.Group();
  g.add(new THREE.AmbientLight(0x8890b8, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(-3, 5, 8); g.add(key);
  const al = new THREE.PointLight(col(PINK), 0, 20, 1.5); al.position.set(0, 1, 4); g.add(al);
  g.add(darkFloor(ctx.env, -3.6, 60, "#0a0a10"));
  const plateM = new THREE.MeshStandardMaterial({ color: "#1b1c25", metalness: 0.9, roughness: 0.35, envMap: ctx.env, envMapIntensity: 1.1 });
  const plate = new THREE.Mesh(new RoundedBoxGeometry(6.2, 8.2, 0.3, 3, 0.08), plateM); plate.position.set(0, 0.6, -0.2); g.add(plate);
  const cols = 8, rows = 11; const n = cols * rows;
  const tg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), new THREE.MeshStandardMaterial({ color: "#c9cfdf", metalness: 1, roughness: 0.2, envMap: ctx.env }), n);
  const lamp = new THREE.InstancedMesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
  const rnd = mulberry32(2828); const di = new THREE.Object3D();
  const target = 7 * 1 + 3 * cols; // the one to find (index)
  const pos = (i: number) => [(((i % cols) - (cols - 1) / 2) * 0.66), 0.6 + (Math.floor(i / cols) - (rows - 1) / 2) * 0.66] as const;
  for (let i = 0; i < n; i++) { const [x, y] = pos(i); di.position.set(x, y, 0.08); di.rotation.set(-0.45 + (rnd() - 0.5) * 0.25, 0, 0); di.updateMatrix(); tg.setMatrixAt(i, di.matrix); }
  g.add(tg);
  const tc = pos(target); const ringG = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 12, 48), new THREE.MeshBasicMaterial({ color: col(PINK).multiplyScalar(2.2), toneMapped: false })); ringG.position.set(tc[0], tc[1], 0.14); g.add(ringG);
  const halo = glowSprite(PINK, 2.0, 0); halo.position.set(tc[0], tc[1], 0.4); g.add(halo);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 0.32), additive(shaftTex("#ffffff"), PINK, 0.0)); scan.position.set(0, 0, 0.2); scan.rotation.z = Math.PI / 2 * 0; g.add(scan);
  const m = motes(90, [10, 8, 6], PINK, 5, 0.05); m.points.position.set(0, 0.6, 2); g.add(m.points);
  const found = D * 0.72;
  const P = [
    { t: 0, p: [-1.0, 3.6, 17], l: [-0.2, 1.4, 0], fov: 34 },
    { t: D * 0.35, p: [1.2, 0.2, 14], l: [0.9, -0.3, 0], fov: 34, v: 0.8 },
    { t: found, p: [1.8, 0.0, 10.5], l: [1.6, -0.3, 0], fov: 34, v: 0.4 },
    { t: D, p: [2.2, 0.0, 7.2], l: [2.2, -0.45, 0], fov: 34, v: 0 },
  ] as const;
  return {
    group: g, cam: P.map((k) => ({ ...k, p: [...k.p], l: [...k.l] })) as ShotInstance["cam"],
    update: (l: number, abs: number) => {
      const alm = 0.5 + 0.5 * Math.sin(abs * 8); al.intensity = 25 * alm;
      for (let i = 0; i < n; i++) {
        const [x, y] = pos(i);
        // searching glow: a wandering pulse visits random switches
        const slot = Math.floor(l * 3.2); const hit = ((slot * 37 + 11) % n); const near = i === hit ? 1 - ((l * 3.2) % 1) : 0;
        const c = i === target ? col(PINK).multiplyScalar(0.25 + 1.8 * smooth(inv(found - 0.2, found + 0.4, l))) : col("#7a8cff").multiplyScalar(0.12 + near * 1.6);
        di.position.set(x, y + 0.115, 0.17); di.rotation.set(0, 0, 0); di.updateMatrix(); lamp.setMatrixAt(i, di.matrix); lamp.setColorAt(i, c);
      }
      lamp.instanceMatrix.needsUpdate = true; if (lamp.instanceColor) lamp.instanceColor.needsUpdate = true;
      const f = smooth(inv(found - 0.2, found + 0.5, l));
      ringG.visible = f > 0.01; ringG.scale.setScalar(1.4 - 0.4 * f + Math.sin(abs * 6) * 0.05); (ringG.material as THREE.MeshBasicMaterial).opacity = f;
      (halo.material as THREE.SpriteMaterial).opacity = 0.8 * f;
      const sk = (scan.material as THREE.MeshBasicMaterial); sk.opacity = 0.35 * (1 - f); scan.position.y = 0.6 + Math.sin(l * 1.7) * 3.4;
      m.update(abs);
    },
  };
}

const rackShot = (cam: (D: number) => ShotInstance["cam"], opts: Opts = {}, extra?: (g: THREE.Group, ctx: ShotCtx) => void) => (D: number) => (ctx: ShotCtx): ShotInstance => {
  const r = rack(ctx, opts); extra?.(r.group, ctx);
  return { group: r.group, cam: cam(D), update: r.update };
};

const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const film: FilmDef = {
  id: "s028", date: "2027-01-28", slug: "Forty-Five-Minutes-Of-Old-Code", title: sc.title, format: "short", accent: PINK, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  grade: { bloom: 0.55 },
  shots: (TT): ShotDef[] => {
    const b = (a: number, e: number) => e - a;
    const s1 = [0, TT.start(2)], s2 = [TT.start(2), TT.start(3)], s3 = [TT.start(3), TT.start(4)], s4 = [TT.start(4), TT.start(6)], s5 = [TT.start(6), TT.start(7)], s6 = [TT.start(7), TT.total];
    return [
      { id: "aisle", start: s1[0], end: s1[1], build: rackShot((D) => [
        { t: 0, p: v(-6.5, 0.7, 4.4), l: v(-0.6, 0.5, 0), fov: 38, v: 0.9 },
        { t: D * 0.5, p: v(-1.8, 1.0, 8.8), l: v(0, -0.1, 0), fov: 35, v: 0.6 },
        { t: D, p: v(0, 1.5, 13.8), l: v(0, -0.35, 0), fov: 34, v: 0 },
      ])(b(...(s1 as [number, number]))) },
      { id: "seven", start: s2[0], end: s2[1], trans: "pulse", build: rackShot((D) => [
        { t: 0, p: v(0.6, 1.5, 14.8), l: v(0, -0.35, 0), fov: 34, v: 0.3 },
        { t: D, p: v(-0.4, 1.3, 12.2), l: v(0.3, -0.2, 0), fov: 34, v: 0 },
      ])(b(...(s2 as [number, number]))) },
      { id: "eighth", start: s3[0], end: s3[1], trans: "whip", build: rackShot((D) => [
        { t: 0, p: v(5.8, 1.3, 5.2), l: v(2.4, 0.9, 0), fov: 34, v: 0.8 },
        { t: D * 0.45, p: v(3.7, 1.15, 4.1), l: v(2.45, 0.85, 0), fov: 32, v: 0.5 },
        { t: D, p: v(3.35, 1.2, 3.3), l: v(2.6, 0.75, 0), fov: 31, v: 0 },
      ])(b(...(s3 as [number, number]))) },
      { id: "orders", start: s4[0], end: s4[1], trans: "flash", build: rackShot((D) => [
        { t: 0, p: v(3.0, 0.7, 3.4), l: v(2.2, 1.0, 0.6), fov: 38, v: 0.6 },
        { t: D * 0.4, p: v(2.4, 1.6, 6.6), l: v(1.6, 0.6, 1.2), fov: 36, v: 0.6 },
        { t: D, p: v(0.6, 2.4, 11.5), l: v(0.5, 0.2, 1.6), fov: 36, v: 0 },
      ])(b(...(s4 as [number, number]))) },
      { id: "scramble", start: s5[0], end: s5[1], trans: "cut", build: ((D: number) => (ctx: ShotCtx) => switchWall(ctx, D))(b(...(s5 as [number, number]))) },
      { id: "calm", start: s6[0], end: s6[1], trans: "dip", build: rackShot((D) => [
        { t: 0, p: v(-0.4, 1.9, 12.5), l: v(0.1, 0.2, 2), fov: 36, v: 0.4 },
        { t: D * 0.55, p: v(0.3, 2.0, 14.5), l: v(0, 0.1, 1.2), fov: 35, v: 0.2 },
        { t: D, p: v(0.2, 1.9, 15.2), l: v(0, 0.1, 1.2), fov: 35, v: 0 },
      ], { withSwitch: true })(b(...(s6 as [number, number]))) },
    ];
  },
  overlay: ({ t }) => {
    const top = 250;
    const big = (key: string, a: number, b: number, text: React.ReactNode, color = "#f7f2e4", size = 150, tp = top) => kin(key, t, a, b, text, { top: tp, size, color });
    const s = (i: number) => T.sentence(i);
    const oneOld = F(T, "one old server");
    // stopwatch (sentence 5)
    const swK = win(t, t45 - 0.1, t45 + 0.4, S6 - 0.2, S6 + 0.4);
    const sw = swK > 0.01 ? (() => {
      const p = inv(t45 - 0.1, S6 - 0.6, t); const ang = p * 360;
      return <div key="sw" style={{ position: "absolute", right: 70, top: 120, width: 220, height: 220, opacity: swK, transform: `scale(${0.85 + 0.15 * swK})` }}>
        <svg viewBox="0 0 100 100" width="220" height="220">
          <circle cx="50" cy="50" r="46" fill="rgba(13,12,17,.72)" stroke={PINK} strokeWidth="3" />
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1="50" y1="9" x2="50" y2={i % 3 === 0 ? 17 : 13} stroke="#f7f2e4" strokeWidth="2" transform={`rotate(${i * 30} 50 50)`} />)}
          <path d={`M50 50 L50 8 A42 42 0 ${ang > 180 ? 1 : 0} 1 ${50 + 42 * Math.sin(ang * Math.PI / 180)} ${50 - 42 * Math.cos(ang * Math.PI / 180)} Z`} fill={PINK} opacity="0.28" />
          <line x1="50" y1="50" x2="50" y2="12" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" transform={`rotate(${ang} 50 50)`} />
          <circle cx="50" cy="50" r="3.5" fill="#fff" />
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: -46, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 38, color: "#f7f2e4" }}>{String(Math.round(p * 45)).padStart(2, "0")} min</div>
      </div>;
    })() : null;
    // loss counter
    const ck = win(t, t400 - 0.3, t400 + 0.3, S6 - 0.1, S6 + 0.4);
    const val = Math.round(400000000 * smooth(inv(t400 - 0.2, t400 + 2.0, t)));
    const counter = ck > 0.01 ? <div key="cnt" style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: 92, color: "#ff5c78", opacity: ck, textShadow: "0 0 40px rgba(255,46,79,.7), 0 6px 30px rgba(0,0,0,.7)" }}>${val.toLocaleString("en-US")}{val >= 400000000 ? "+" : ""}<div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 44, letterSpacing: 6, color: "#f7f2e4", marginTop: 8 }}>LOST</div></div> : null;
    const sevenK = win(t, tSeven - 0.1, tSeven + 0.3, tMissed - 0.1, tMissed + 0.2);
    return <>
      {big("h1", oneOld.s - 0.1, s(0).e, <>1 old server<span style={{ color: PINK }}>.</span></>, "#f7f2e4", 138)}
      {big("h2", F(T, "four hundred million").s - 0.1, s(0).e + 0.4, <span style={{ color: "#ff5c78" }}>$400M</span>, "#f7f2e4", 200, 440)}
      {kin("aug", t, F(T, "august first").s - 0.1, s(1).e, <>1 AUG 2012</>, { top: 240, size: 92, color: PINK, font: FONT_MONO, spacing: 4 })}
      {kin("new", t, F(T, "new software").s - 0.05, s(1).e + 0.2, <>New software</>, { top: 360, size: 130 })}
      {sevenK > 0.01 ? <div key="78" style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 210, color: GREEN, opacity: sevenK, letterSpacing: -6 }}>7<span style={{ color: "#f7f2e4", opacity: 0.5 }}> / </span>8</div> : null}
      {kin("miss", t, tMissed - 0.05, s(2).e + 0.1, <>missed</>, { top: 250, size: 180, color: PINK })}
      {kin("old", t, F(T, "old code").s - 0.1, tFlag - 0.05, <>Old code</>, { top: 230, size: 150, color: PINK })}
      {kin("flag", t, tFlag - 0.05, tWoke - 0.1, <>one flag</>, { top: 230, size: 150, color: "#ff5c78" })}
      {kin("woke", t, tWoke - 0.05, s(3).e + 0.25, <>woke it up</>, { top: 230, size: 150, color: "#f7f2e4" })}
      {kin("far", t, F(T, "far faster").s - 0.05, s(4).e + 0.2, <>far too fast</>, { top: 250, size: 150, color: "#f7f2e4" })}
      {sw}{counter}
      {kin("scr", t, tScr - 0.1, s(6).e, <>scramble</>, { top: 230, size: 190, color: PINK })}
      {kin("script", t, tScript - 0.1, tEvery - 0.15, <>Script <span style={{ color: PINK }}>&gt;</span> hand</>, { top: 230, size: 140 })}
      {kin("check", t, tEvery - 0.1, tSwitch - 0.25, <>Every server matches</>, { top: 170, size: 104, color: "#8dffc0" })}
      {kin("kill", t, tSwitch - 0.2, s(7).e + 0.1, <>Kill switch</>, { top: 230, size: 150, color: PINK })}
      {kin("proc", t, s(8).s + 0.1, s(8).e - 0.1, <>Small gaps<br /><span style={{ color: PINK }}>cost more</span></>, { top: 200, size: 128 })}
    </>;
  },
};
