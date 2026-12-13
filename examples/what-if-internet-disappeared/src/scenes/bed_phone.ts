import * as THREE from "three";
import { paintTexture } from "../kit/materials";

/** Status-bar overlay for the kit phone: 4 signal bars vs "No service". Child of phone.group (screen faces +Z). */
export function makePhoneBars() {
  const W = 272, H = 64;
  const strip = (bars: boolean) => paintTexture(W, H, (c) => {
    c.fillStyle = "rgba(8,10,18,0.62)"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#e9edf7"; c.font = "700 30px Helvetica, Arial"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText("7:02", 14, H / 2 + 2);
    if (bars) {
      c.fillStyle = "#e9edf7";
      for (let i = 0; i < 4; i++) { const h = 12 + i * 8; c.fillRect(176 + i * 15, H - 14 - h, 10, h); }
      c.fillStyle = "#e9edf7"; c.beginPath(); c.roundRect(238, 22, 22, 20, 5); c.fill();
    } else {
      c.fillStyle = "#ff7a6a"; c.font = "700 22px Helvetica, Arial"; c.textAlign = "right"; c.fillText("No service", W - 14, H / 2 + 2);
      c.strokeStyle = "#7d879c"; c.lineWidth = 5; for (let i = 0; i < 4; i++) { const h = 12 + i * 8; c.strokeRect(112 + i * 14, H - 14 - h, 8, h); }
    }
  });
  const tex = { bars: strip(true), none: strip(false) };
  const m = new THREE.MeshBasicMaterial({ map: tex.bars, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.068 * H / W), m);
  mesh.position.set(0, 0.0605, 0.0072);
  let cur: "bars" | "none" = "bars";
  return { mesh, set(k: "bars" | "none") { if (k !== cur) { m.map = tex[k]; m.needsUpdate = true; cur = k; } } };
}
