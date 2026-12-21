import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";
import { easeOutBack, inv, mulberry32, smooth } from "../../../components/core/math";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { backdrop, canvasTex, label } from "./film-b-common";
import { glowSprite, motes } from "../stage";
import type { ShotCtx, Timeline } from "../types";

export const TEAL = "#7fd1b9";
const INK = "#1d2b28";

type PLine = { text: string; start: number; cps: number; rows: number; stamp?: boolean };

/** The 1960s lab: teletype with paper, glass "mirror" pane, mainframe cabinets. Every pose is a pure function of absolute time. */
export function buildLab(ctx: ShotCtx, T: Timeline) {
  const g = new THREE.Group();
  const key = {
    eliza: T.find("eliza").s, doctor: T.find("doctor").s, asks: T.find("asks").s,
    swapped: T.find("swapped").s, my: T.find("my").s, your: T.find("your", 2).s,
    nothing: T.find("nothing").s, felt: T.find("felt").s, effect: T.find("effect").s,
    s7: T.sentence(7).s, s6: T.sentence(6).s, s4e: T.sentence(4).e, s9: T.sentence(9).s,
  };
  const lines: PLine[] = [
    { text: "MIT  1966", start: T.sentence(0).s + 0.5, cps: 13, rows: 1 },
    { text: "ELIZA", start: key.eliza - 0.05, cps: 1, rows: 3, stamp: true },
    { text: "SCRIPT: DOCTOR", start: key.doctor - 0.1, cps: 15, rows: 2 },
    { text: "> I AM SAD ABOUT MY MOTHER.", start: T.sentence(3).s + 0.2, cps: 15, rows: 1 },
    { text: "TELL ME MORE ABOUT YOUR FAMILY.", start: key.asks + 0.95, cps: 17, rows: 2 },
    { text: "> MY MOTHER MADE ME SAD.", start: key.s6 + 0.1, cps: 15, rows: 1 },
    { text: "YOUR MOTHER MADE YOU SAD?", start: key.s7 + 0.95, cps: 16, rows: 2 },
  ];
  const mirrorLines: { text: string; start: number; cps: number }[] = [
    { text: "TELL ME MORE ABOUT YOUR FAMILY.", start: key.asks, cps: 17 },
    { text: "YOUR MOTHER MADE YOU SAD?", start: key.s7 + 0.05, cps: 16 },
  ];

  g.add(backdrop([[0, "#040a0a"], [0.48, "#0d1b1a"], [0.52, "#070f0e"], [1, "#020505"]]));
  g.add(new THREE.AmbientLight(0x88aaa4, 0.28));
  const k = new THREE.DirectionalLight(0xd8fff4, 1.5); k.position.set(2, 7, 9); g.add(k);
  const rimL = new THREE.PointLight(new THREE.Color(TEAL), 55, 40, 1.4); rimL.position.set(4, 4, -4); g.add(rimL);
  const amber = new THREE.PointLight(0xffb070, 34, 22, 1.5); amber.position.set(-3.4, 3.2, 1.5); g.add(amber);
  const std = (c: string, r = 0.45, m = 0.2) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: ctx.env, envMapIntensity: 0.7 });

  // desk
  const desk = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 7), std("#16211f", 0.3, 0.3)); desk.position.set(0, -0.15, -0.5); g.add(desk);
  // mainframe cabinets with blinking lights
  const cab = new THREE.Group(); g.add(cab);
  const LIGHTS = 14 * 4; const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.03), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), LIGHTS); const dm = new THREE.Matrix4(); const dr = mulberry32(4); const ph: number[] = [];
  for (let j = 0; j < 4; j++) {
    const c = new THREE.Mesh(new RoundedBoxGeometry(2.0, 5.2, 1.2, 3, 0.06), std("#1a2826", 0.5, 0.3)); c.position.set(-5 + j * 3.3, 2.6, -6.2 - (j % 2) * 0.8); cab.add(c);
    for (let n = 0; n < 14; n++) { dm.setPosition(c.position.x - 0.7 + (n % 7) * 0.23, c.position.y + 1.6 - Math.floor(n / 7) * 0.3, c.position.z + 0.62); dots.setMatrixAt(j * 14 + n, dm); ph.push(dr() * 10); }
  }
  dots.setColorAt(0, new THREE.Color()); g.add(dots);
  // blinds light shafts
  const shafts: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(TEAL), transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(-4 + i * 2.2, 5, -3.5); s.rotation.z = 0.32; g.add(s); shafts.push(s); }
  // lamp
  const lamp = new THREE.Group(); lamp.position.set(-3.4, 0, 1.2);
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.1, 20), std("#111", 0.3, 0.6)); lb.position.y = 0.05; lamp.add(lb);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), std("#222", 0.3, 0.7)); arm.position.set(0.1, 1.2, 0); arm.rotation.z = -0.12; lamp.add(arm);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 20, 1, true), new THREE.MeshStandardMaterial({ color: "#c9722f", roughness: 0.5, side: THREE.DoubleSide, emissive: "#ff9a4a", emissiveIntensity: 0.5 })); sh.position.set(0.28, 2.35, 0); sh.rotation.z = 0.45; lamp.add(sh);
  const lg = glowSprite("#ffb070", 3.6, 0.5); lg.position.set(0.3, 2.2, 0.1); lamp.add(lg); g.add(lamp);

  // teletype
  const tt = new THREE.Group(); tt.position.set(-0.6, 0, 0.1); g.add(tt);
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.78, 1.3, 4, 0.08), std("#53625f", 0.42, 0.35)); body.position.y = 0.39; tt.add(body);
  const hous = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.5, 0.75, 4, 0.07), std("#46544f", 0.4, 0.35)); hous.position.set(0, 0.88, -0.3); tt.add(hous);
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.85, 24), std("#0e1110", 0.5, 0.1)); roller.rotation.z = Math.PI / 2; roller.position.set(0, 1.16, -0.18); tt.add(roller);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.14), std("#9aa5a1", 0.3, 0.8)); head.position.set(0, 1.16, -0.04); tt.add(head);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.5), std("#2f3b38", 0.4, 0.3)); plate.position.set(0, 0.84, 0.52); plate.rotation.x = -0.33; tt.add(plate);
  const nameplate = label("TELETYPE", 0.12, { color: "#cfd8d4", font: FONT_MONO, weight: 700 }); nameplate.position.set(0.65, 0.33, 0.656); tt.add(nameplate);
  const lampT = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(TEAL).multiplyScalar(2.2), toneMapped: false })); lampT.position.set(-1.0, 0.55, 0.66); tt.add(lampT);
  // keys
  const keyGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14); const keys = new THREE.InstancedMesh(keyGeo, std("#e6e1d0", 0.4, 0.05), 36);
  const kb = new THREE.Group(); kb.position.set(0, 0.89, 0.52); kb.rotation.x = -0.33; tt.add(kb); kb.add(keys);
  const kpos: [number, number][] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) kpos.push([(c - 5.5) * 0.12, (r - 1) * 0.14 + 0.02]);
  const km = new THREE.Matrix4();
  // paper
  const PW = 640, PH = 900, paperW = 1.6, paperH = 2.25;
  const paperTex = canvasTex(PW, PH, () => undefined); const pcv = paperTex.image as HTMLCanvasElement; const pc = pcv.getContext("2d")!;
  const pmat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, emissive: new THREE.Color(TEAL), emissiveMap: paperTex, emissiveIntensity: 0, envMap: ctx.env, envMapIntensity: 0.3 });
  const paperGeo = new THREE.PlaneGeometry(paperW, paperH); paperGeo.translate(0, paperH / 2, 0);
  const paper = new THREE.Mesh(paperGeo, pmat); paper.position.set(0, 0.7, -0.42); paper.rotation.x = -0.1; tt.add(paper);
  const pglow = glowSprite(TEAL, 5.5, 0); pglow.position.set(-0.6, 2.2, -0.9); g.add(pglow);

  // mirror pane (glass) + text layer + echoes
  const pane = new THREE.Group(); pane.position.set(1.25, 1.85, -0.35); pane.rotation.y = -0.42; g.add(pane);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshPhysicalMaterial({ color: "#9fd8c8", roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, envMap: ctx.env, envMapIntensity: 0.8, clearcoat: 1 })); pane.add(glass);
  const frameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(TEAL).multiplyScalar(1.4), toneMapped: false, transparent: true });
  [[0, 0.95, 1.56, 0.025], [0, -0.95, 1.56, 0.025], [-0.78, 0, 0.025, 1.9], [0.78, 0, 0.025, 1.9]].forEach(([x, y, w, h]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), frameMat); e.position.set(x, y, 0); pane.add(e); });
  const MW = 512, MH = 650;
  const mTex = canvasTex(MW, MH, () => undefined); const mcv = mTex.image as HTMLCanvasElement; const mc = mcv.getContext("2d")!;
  const mTextMat = new THREE.MeshBasicMaterial({ map: mTex, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const mText = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), mTextMat); mText.position.z = 0.02; pane.add(mText);
  const echoes: THREE.Mesh[] = [];
  for (let e = 1; e <= 3; e++) { const m = new THREE.MeshBasicMaterial({ map: mTex, transparent: true, toneMapped: false, depthWrite: false, opacity: 0 }); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), m); q.position.set(0.12 * e, 0.06 * e, -0.34 * e); q.scale.setScalar(1 - 0.05 * e); pane.add(q); echoes.push(q); }
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0.3, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(190,255,235,0.22)"); gr.addColorStop(0.7, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), transparent: true, toneMapped: false, depthWrite: false })); sheen.position.z = 0.03; pane.add(sheen);
  // word tokens that flip as they pass through the glass
  const tokens = [["MY", "YOUR"], ["I", "YOU"], ["AM", "ARE"]].map(([a, b], i) => {
    const grp = new THREE.Group(); const f = label(a, 0.34, { color: "#0b1412", bg: TEAL, weight: 900, radius: 30 }); const bk = label(b, 0.34, { color: "#0b1412", bg: "#f7f2e4", weight: 900, radius: 30 }); bk.rotation.y = Math.PI; grp.add(f, bk); g.add(grp); return { grp, i };
  });
  const mo = motes(160, [14, 8, 10], TEAL, 14, 0.05); mo.points.position.set(0, 2.5, 0); g.add(mo.points);

  const wrapLine = (s: string, n: number) => { const w = s.split(" "); const out: string[] = []; let cur = ""; w.forEach((x) => { if ((cur + " " + x).trim().length > n) { out.push(cur); cur = x; } else cur = (cur + " " + x).trim(); }); if (cur) out.push(cur); return out; };
  let pressed = -1, pressAmt = 0, typedCols = 0, feedLines = 0;

  const update = (abs: number) => {
    // ---- paper ----
    const rise = smooth(inv(0.3, 2.6, abs)); paper.position.y = 0.7 - (1 - rise) * 1.4; paper.visible = rise > 0.01;
    pc.clearRect(0, 0, PW, PH); pc.fillStyle = "#efe9d6"; pc.fillRect(0, 0, PW, PH);
    pc.fillStyle = "rgba(0,0,0,0.07)"; for (let y = 24; y < PH; y += 52) pc.fillRect(0, y, PW, 1);
    pc.fillStyle = "#c9c2ac"; for (let y = 20; y < PH; y += 44) { pc.beginPath(); pc.arc(18, y, 6, 0, 7); pc.fill(); pc.beginPath(); pc.arc(PW - 18, y, 6, 0, 7); pc.fill(); }
    const LH = 52; const Yb = PH - 250; typedCols = 0; pressed = -1;
    const vis = lines.filter((l) => abs >= l.start);
    const rowsAfter = (idx: number) => { let r = 0; for (let j = idx + 1; j < lines.length; j++) { const l = lines[j]; r += l.rows * smooth(inv(l.start, l.start + 0.3, abs)); } return r; };
    lines.forEach((l, idx) => {
      if (abs < l.start) return; const y = Yb - rowsAfter(idx) * LH;
      if (l.stamp) {
        const a = inv(l.start, l.start + 0.22, abs); const sc = 1 + (1 - a) * 0.9; pc.save(); pc.translate(PW / 2, y - LH * 0.8); pc.rotate(-0.07); pc.scale(sc, sc); pc.globalAlpha = Math.min(1, a * 1.6);
        pc.strokeStyle = "#1a8a72"; pc.lineWidth = 8; pc.strokeRect(-215, -62, 430, 124); pc.fillStyle = "#1a8a72"; pc.font = `900 104px ${FONT_SANS}`; pc.textAlign = "center"; pc.textBaseline = "middle"; pc.fillText("ELIZA", 0, 6); pc.restore(); return;
      }
      const n = Math.min(l.text.length, Math.floor((abs - l.start) * l.cps)); const txt = l.text.slice(0, n);
      pc.fillStyle = INK; pc.font = `600 35px ${FONT_MONO}`; pc.textAlign = "left"; pc.textBaseline = "alphabetic";
      if (l.rows === 2 && txt.length > 22) { const [a, b] = wrapLine(l.text, 22); const first = txt.slice(0, a.length); pc.fillText(first, 50, y - LH); pc.fillText(txt.slice(a.length + 1), 50, y); } else pc.fillText(txt, 50, y - (l.rows === 2 ? LH : 0));
      if (n < l.text.length) { typedCols = n; pressed = (l.text.charCodeAt(n) * 7) % 36; pressAmt = 1 - ((abs - l.start) * l.cps - n); }
    });
    const lastS = lines[lines.length - 1].start + 2; if (abs > lastS && Math.sin(abs * 5) > 0) { pc.fillStyle = INK; pc.fillRect(52 + (abs > key.s7 ? 25 : 0) * 18, Yb - LH + 4, 16, 30); }
    paperTex.needsUpdate = true;
    feedLines = vis.length; roller.rotation.x = feedLines * 0.7 + typedCols * 0.02;
    const warm = smooth(inv(key.felt - 0.2, key.felt + 1.6, abs)); pmat.emissiveIntensity = 0.35 * warm; pglow.material.opacity = 0.55 * warm * (0.85 + 0.15 * Math.sin(abs * 2));
    head.position.x = -0.8 + ((typedCols % 30) / 30) * 1.6;
    // keys
    for (let i = 0; i < 36; i++) { km.makeTranslation(kpos[i][0], 0.0 - (i === pressed ? 0.035 * Math.max(0, pressAmt) : 0), kpos[i][1]); km.multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); keys.setMatrixAt(i, km); } keys.instanceMatrix.needsUpdate = true;
    // ---- mirror pane ----
    const prise = smooth(inv(key.doctor - 0.4, key.doctor + 1.6, abs)); pane.position.y = 1.85 - (1 - prise) * 3.0; pane.visible = prise > 0.01; glass.visible = true;
    const hollow = smooth(inv(key.nothing, key.nothing + 0.9, abs)); const back = smooth(inv(key.s7, key.s7 + 0.3, abs)); const textA = 1 - hollow * (1 - back);
    mc.clearRect(0, 0, MW, MH); mc.font = `700 46px ${FONT_MONO}`; mc.textBaseline = "alphabetic"; mc.textAlign = "left";
    let yy = 190;
    mirrorLines.forEach((ml, mi) => { if (abs < ml.start) return; if (mi === 0 && abs >= key.s7) return; const n = Math.min(ml.text.length, Math.floor((abs - ml.start) * ml.cps)); const wl = wrapLine(ml.text, 13); let used = 0; const yb = mi === 0 ? 240 : 260; wl.forEach((w, li) => { const take = Math.max(0, Math.min(w.length, n - used)); used += w.length + 1; mc.fillStyle = TEAL; mc.globalAlpha = (mi === 0 ? 1 - hollow : back) * 1; mc.shadowColor = TEAL; mc.shadowBlur = 14; mc.fillText(w.slice(0, take), 36, yb + li * 66); }); yy += 0; });
    mc.globalAlpha = 1; mc.shadowBlur = 0; mTex.needsUpdate = true; void textA;
    (glass.material as THREE.MeshPhysicalMaterial).opacity = 0.2 - 0.1 * hollow * (1 - back); frameMat.opacity = 0.7 + 0.3 * hollow;
    echoes.forEach((q, e) => { const a = smooth(inv(key.effect + e * 0.25, key.effect + e * 0.25 + 0.5, abs)); (q.material as THREE.MeshBasicMaterial).opacity = a * (0.5 - e * 0.13); q.visible = a > 0.01; });
    // ---- tokens ----
    tokens.forEach(({ grp, i }) => {
      const a0 = key.swapped + i * 0.45; const p = smooth(inv(a0, a0 + 1.6, abs)); const out = smooth(inv(key.s4e, key.s4e + 0.5, abs));
      grp.visible = p > 0.001 && out < 0.99;
      grp.position.set(-1.2 + p * 3.1, 2.55 - i * 0.55 + Math.sin(p * Math.PI) * 0.15, 0.25 - p * 0.35); grp.rotation.y = Math.PI * smooth(inv(0.42, 0.62, p)) - 0.42 * p; grp.scale.setScalar(1 - out * 0.3);
    });
    // blinking mainframe lights
    const col = new THREE.Color(); for (let i = 0; i < LIGHTS; i++) { const on = Math.sin(abs * (1.5 + (i % 5) * 0.7) + ph[i]) > 0.35; const amb = i % 3 === 0; col.set(amb ? "#ffb070" : TEAL).multiplyScalar(on ? 1.5 : 0.08); dots.setColorAt(i, col); } dots.instanceColor!.needsUpdate = true;
    shafts.forEach((s, i) => { (s.material as THREE.MeshBasicMaterial).opacity = 0.045 + 0.02 * Math.sin(abs * 0.4 + i); });
    amber.intensity = 34 * (0.95 + 0.05 * Math.sin(abs * 9)); mo.update(abs);
    (lampT.material as THREE.MeshBasicMaterial).color.set(TEAL).multiplyScalar(1.4 + Math.sin(abs * 3) * 0.6);
  };
  void easeOutBack; void C;
  return { group: g, update, key, pane, paper };
}
