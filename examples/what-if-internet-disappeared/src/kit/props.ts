import * as THREE from "three";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph, texMat } from "./materials";

/** Text on a plane, painted ONCE at build time (deterministic). Returns a mesh whose local +Z faces forward. */
export function textPlane(text: string | string[], w: number, h: number, o: { font?: string; color?: string; bg?: string | null; weight?: string; emissive?: boolean; ei?: number; align?: CanvasTextAlign; px?: number; pad?: number; radius?: number } = {}) {
  const px = o.px ?? 256;
  const cw = Math.round(px * w), ch = Math.round(px * h);
  const lines = Array.isArray(text) ? text : [text];
  const tex = paintTexture(cw, ch, (g, W, H) => {
    if (o.bg) { g.fillStyle = o.bg; if (o.radius) { const r = o.radius * px; g.beginPath(); g.roundRect(0, 0, W, H, r); g.fill(); } else g.fillRect(0, 0, W, H); } else g.clearRect(0, 0, W, H);
    g.fillStyle = o.color ?? "#fff";
    g.textAlign = o.align ?? "center"; g.textBaseline = "middle";
    const lh = H / (lines.length + 0.3);
    const fs = Math.min(lh * 0.82, (W * 0.9) / Math.max(...lines.map((l) => l.length)) * 1.75);
    g.font = `${o.weight ?? "700"} ${fs}px ${o.font ?? '"Helvetica Neue", Helvetica, Arial, sans-serif'}`;
    lines.forEach((l, i) => g.fillText(l, o.align === "left" ? (o.pad ?? 0.06) * W : o.align === "right" ? W * (1 - (o.pad ?? 0.06)) : W / 2, lh * (i + 0.65) + lh * 0.15));
  });
  const m = o.emissive ? texMat(tex, { emissive: true, ei: o.ei ?? 1 }) : texMat(tex);
  m.transparent = !o.bg;
  if (!o.bg) m.alphaTest = 0.02;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.receiveShadow = false;
  return mesh;
}

export type PhoneScreen = "off" | "lock" | "nosignal" | "error" | "loading" | "maps-blank" | "offline-map" | "chat-failed" | "clock";
const screenCache = new Map<PhoneScreen, THREE.Texture>();
function screenTex(kind: PhoneScreen) {
  let t = screenCache.get(kind);
  if (t) return t;
  t = paintTexture(160, 320, (g, W, H) => {
    const bg = kind === "off" ? "#050507" : kind === "lock" ? "#27324d" : kind === "error" ? "#2b1618" : kind === "clock" ? "#101521" : "#f4f6fa";
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = "center"; g.textBaseline = "middle";
    const wifiOff = (cx: number, cy: number, s: number, col: string) => {
      g.strokeStyle = col; g.lineWidth = s * 0.12; g.lineCap = "round";
      for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(cx, cy + s * 0.5, s * 0.3 * i, -Math.PI * 0.8, -Math.PI * 0.2); g.stroke(); }
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy + s * 0.5, s * 0.07, 0, 7); g.fill();
      g.strokeStyle = "#e5483a"; g.lineWidth = s * 0.14; g.beginPath(); g.moveTo(cx - s * 0.6, cy - s * 0.2); g.lineTo(cx + s * 0.6, cy + s * 0.9); g.stroke();
    };
    if (kind === "lock" || kind === "clock") { g.fillStyle = "#fff"; g.font = "700 62px Helvetica, Arial"; g.fillText("7:02", W / 2, 90); g.font = "500 15px Helvetica, Arial"; g.fillStyle = "#c8d0e4"; g.fillText("Saturday, 12 December", W / 2, 130); g.fillStyle = "#ffffff22"; g.beginPath(); g.roundRect(14, 190, W - 28, 44, 12); g.fill(); g.beginPath(); g.roundRect(14, 244, W - 28, 44, 12); g.fill(); g.fillStyle = "#dfe6f5"; g.font = "600 13px Helvetica"; g.textAlign = "left"; g.fillText("●  3 new messages", 26, 212); g.fillText("●  Feed updated", 26, 266); }
    else if (kind === "nosignal") { wifiOff(W / 2, 100, 90, "#566074"); g.fillStyle = "#2a3040"; g.font = "700 20px Helvetica"; g.fillText("No Internet", W / 2, 220); g.font = "500 13px Helvetica"; g.fillStyle = "#6b7488"; g.fillText("Check your connection", W / 2, 248); g.fillStyle = "#3339a9"; g.beginPath(); g.roundRect(40, 272, W - 80, 30, 15); g.fill(); g.fillStyle = "#fff"; g.font = "600 13px Helvetica"; g.fillText("Try again", W / 2, 287); }
    else if (kind === "error") { g.fillStyle = "#ff6b5e"; g.font = "700 70px Helvetica"; g.fillText("!", W / 2, 110); g.fillStyle = "#f6dcd8"; g.font = "700 18px Helvetica"; g.fillText("Payment failed", W / 2, 190); g.font = "500 13px Helvetica"; g.fillStyle = "#c9a29c"; g.fillText("Could not connect", W / 2, 218); }
    else if (kind === "loading") { g.strokeStyle = "#cdd3df"; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, 140, 34, 0, 7); g.stroke(); g.strokeStyle = "#3339a9"; g.beginPath(); g.arc(W / 2, 140, 34, -1.2, 0.4); g.stroke(); g.fillStyle = "#6b7488"; g.font = "600 14px Helvetica"; g.fillText("Loading…", W / 2, 210); }
    else if (kind === "maps-blank") { g.fillStyle = "#e5e9f0"; g.fillRect(0, 0, W, H); g.strokeStyle = "#d3d9e4"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 38); g.lineTo(W, i * 38 + 20); g.stroke(); } g.fillStyle = "#fff"; g.beginPath(); g.roundRect(14, 14, W - 28, 36, 18); g.fill(); g.fillStyle = "#7c8598"; g.font = "600 13px Helvetica"; g.textAlign = "left"; g.fillText("Search here", 30, 33); g.textAlign = "center"; wifiOff(W / 2, 170, 56, "#8a93a6"); g.fillStyle = "#4a5266"; g.font = "700 15px Helvetica"; g.fillText("Map not loaded", W / 2, 250); }
    else if (kind === "offline-map") { g.fillStyle = "#e8efe2"; g.fillRect(0, 0, W, H); g.fillStyle = "#cfe3ef"; g.fillRect(0, 210, W, 70); g.strokeStyle = "#fff"; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 90); g.lineTo(W, 150); g.stroke(); g.beginPath(); g.moveTo(60, 0); g.lineTo(100, H); g.stroke(); g.strokeStyle = "#3339a9"; g.lineWidth = 6; g.beginPath(); g.moveTo(30, 300); g.lineTo(80, 130); g.lineTo(140, 60); g.stroke(); g.fillStyle = "#fb633e"; g.beginPath(); g.arc(80, 130, 9, 0, 7); g.fill(); }
    else if (kind === "chat-failed") { g.fillStyle = "#3339a9"; g.fillRect(0, 0, W, 44); g.fillStyle = "#fff"; g.font = "700 15px Helvetica"; g.fillText("Chat", W / 2, 24); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#e0e5f0" : "#3339a9"; g.beginPath(); g.roundRect(i % 2 ? 14 : 60, 62 + i * 52, 86, 36, 12); g.fill(); } g.fillStyle = "#e5483a"; g.font = "700 22px Helvetica"; g.fillText("!", 148, 112 + 52); }
  });
  screenCache.set(kind, t);
  return t;
}
/** Modern phone ~0.075×0.15 (character-scale). Hold it in an actor hand: actor.handR.add(phone.group). Screen faces +Z of the group. */
export function makePhone(screen: PhoneScreen = "off", body = "#15161b") {
  const group = new THREE.Group();
  group.add(roundBox([0.078, 0.155, 0.012], 0.012, mat(body, { rough: 0.35, metal: 0.4 })));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.142), new THREE.MeshStandardMaterial({ map: screenTex(screen), emissiveMap: screenTex(screen), emissive: 0xffffff, emissiveIntensity: screen === "off" ? 0 : 0.85, roughness: 0.4, color: screen === "off" ? 0x111114 : 0x000000 }));
  scr.position.z = 0.0066;
  group.add(scr);
  return { group, screen: scr, set(kind: PhoneScreen) { const m = scr.material as THREE.MeshStandardMaterial; m.map = screenTex(kind); m.emissiveMap = screenTex(kind); m.emissiveIntensity = kind === "off" ? 0 : 0.85; m.color.set(kind === "off" ? 0x111114 : 0x000000); m.needsUpdate = true; } };
}

/** simple mug / cup */
export function makeMug(color = "#f2eee4", coffee = true) {
  const g = new THREE.Group();
  g.add(cyl(0.032, 0.05, mat(color, { rough: 0.35 }), [0, 0.025, 0]));
  if (coffee) g.add(cyl(0.028, 0.004, mat("#3a2218", { rough: 0.3 }), [0, 0.049, 0]));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 6, 12), mat(color, { rough: 0.35 })); h.position.set(0.034, 0.026, 0); h.castShadow = true; g.add(h);
  return g;
}
export { glowMat, box, sph, cyl, roundBox };
