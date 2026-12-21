import * as THREE from "three";
import { canvasTex } from "./film-f-common";
import { mulberry32 } from "../../../components/core/math";

/** Extruded gear with spoke cut-outs. */
export function gearGeo(teeth: number, ro: number, ri: number, hole: number, depth: number) {
  const s = new THREE.Shape(); const n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2; const k = i % 4; const r = k === 1 || k === 2 ? ro : ri;
    const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
  const spokes = 5;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2; const p = new THREE.Path(); p.absarc(Math.cos(a) * ri * 0.58, Math.sin(a) * ri * 0.58, ri * 0.24, 0, Math.PI * 2, true); s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 6 });
}

/** Side texture with digits 0-9 engraved, for number wheels. */
export function digitWheelTex(brassHex = "#c99a52") {
  return canvasTex(1024, 96, (c) => {
    c.fillStyle = brassHex; c.fillRect(0, 0, 1024, 96);
    c.fillStyle = "#4a3214"; c.font = "800 68px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i < 10; i++) c.fillText(String(i), 51 + i * 102.4, 52);
    c.fillStyle = "rgba(60,40,15,.5)"; for (let i = 0; i < 10; i++) c.fillRect(i * 102.4, 0, 3, 96);
  });
}

/** Punched card textures: [colour map, alpha map] with a deterministic hole pattern; index drawn small in the corner. */
export function cardTex(index: number) {
  const rnd = mulberry32(900 + index * 7);
  const W = 320, H = 200; const cols = 10, rows = 4;
  const holes: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (rnd() > 0.55) holes.push([c, r]);
  const gx = (c: number) => 26 + c * ((W - 52) / (cols - 1)), gy = (r: number) => 62 + r * 38;
  const map = canvasTex(W, H, (c) => {
    c.fillStyle = "#efe0bd"; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(120,90,40,.12)"; for (let i = 0; i < 90; i++) c.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 6, 1);
    c.strokeStyle = "#a07a3c"; c.lineWidth = 4; c.strokeRect(3, 3, W - 6, H - 6);
    c.fillStyle = "#6b4a1e"; c.font = "700 20px Georgia, serif"; c.fillText(String(index + 1), 12, 28);
  });
  const alpha = canvasTex(W, H, (c) => {
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.fillStyle = "#000";
    for (const [cc, rr] of holes) c.fillRect(gx(cc) - 10, gy(rr) - 11, 20, 22);
  });
  alpha.colorSpace = THREE.NoColorSpace;
  return { map, alpha };
}

/** Cheap soft-edged window arch backdrop (warm light). */
export function windowTex() {
  return canvasTex(512, 768, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 768); g.addColorStop(0, "#ffd9b0"); g.addColorStop(1, "#ff9d5f");
    c.fillStyle = "#000"; c.fillRect(0, 0, 512, 768);
    c.fillStyle = g; c.beginPath(); c.moveTo(40, 760); c.lineTo(40, 260); c.arc(256, 260, 216, Math.PI, 0); c.lineTo(472, 760); c.closePath(); c.fill();
    c.strokeStyle = "#000"; c.lineWidth = 14; c.beginPath(); c.moveTo(256, 30); c.lineTo(256, 760); c.moveTo(40, 330); c.lineTo(472, 330); c.moveTo(40, 560); c.lineTo(472, 560); c.stroke();
  });
}
