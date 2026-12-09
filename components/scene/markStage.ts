import * as THREE from "three";
import { C } from "../brand/tokens";
import { makeDust } from "../core/common";
import { buildLogo, LogoParts } from "./logo";
import { clamp } from "../core/math";

export const FLOOR_Y = -1.95;
export const LOGO_Y = 0.3;

export type MarkState = {
  assemble: number;
  open: number;
  shimmer: number;
  sweep: number; // 0..1 light sweep progress, <0 or >1 = off
  halo: number; // 0..1
  haloScale?: number;
  shafts: number; // 0..1
  visible: boolean;
  floor?: number; // 0..1 floor opacity multiplier
};

export type MarkStage = {
  group: THREE.Group;
  logo: LogoParts;
  dustMats: THREE.ShaderMaterial[];
  set: (t: number, s: MarkState) => void;
};

const shaftTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const x = c.getContext("2d")!;
    const gr = x.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, "rgba(255,255,255,0)");
    gr.addColorStop(0.5, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 256);
    const gv = x.createLinearGradient(0, 0, 0, 256);
    gv.addColorStop(0, "rgba(0,0,0,0)");
    gv.addColorStop(0.55, "rgba(0,0,0,0.55)");
    gv.addColorStop(1, "rgba(0,0,0,1)");
    x.globalCompositeOperation = "destination-out";
    x.fillStyle = gv;
    x.fillRect(0, 0, 64, 256);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
})();

export function buildMarkStage(opts: {
  env: THREE.Texture;
  glow: THREE.Texture;
  z: number;
  floorLen: number;
  seed: number;
}): MarkStage {
  const { env, glow, z, floorLen, seed } = opts;
  const g = new THREE.Group();
  g.position.z = z;

  const key = new THREE.DirectionalLight(0xffe9dc, 2.6);
  key.position.set(5, 8, 8);
  g.add(key);
  g.add(key.target);
  const rim = new THREE.PointLight(0x7f84ff, 50, 22, 1.6);
  rim.position.set(-6, 6, -5);
  g.add(rim);
  const sweepL = new THREE.PointLight(0xffd6bd, 30, 26, 1.7);
  g.add(sweepL);

  // floor with soft fade-out and mirrored logo beneath
  const fc = document.createElement("canvas");
  fc.width = fc.height = 256;
  const fg = fc.getContext("2d")!;
  const grd = fg.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "#4d4d4d");
  grd.addColorStop(0.12, "#7a7a7a");
  grd.addColorStop(0.32, "#d8d8d8");
  grd.addColorStop(0.5, "#ffffff");
  fg.fillStyle = grd;
  fg.fillRect(0, 0, 256, 256);
  const alpha = new THREE.CanvasTexture(fc);
  const floorMat = new THREE.MeshBasicMaterial({
    color: 0x07060b,
    transparent: true,
    alphaMap: alpha,
    opacity: 0.92,
    depthWrite: false,
    fog: true,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, floorLen), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR_Y, -floorLen / 2 + 28);
  floor.renderOrder = 2;
  g.add(floor);
  // faint perspective grid on the floor: reads as ground + gives speed/depth cues
  const gc = document.createElement("canvas");
  gc.width = gc.height = 256;
  const gg = gc.getContext("2d")!;
  gg.strokeStyle = "rgba(150,155,255,0.55)";
  gg.lineWidth = 2;
  gg.strokeRect(0, 0, 256, 256);
  const gridTex = new THREE.CanvasTexture(gc);
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(80 / 2.4, floorLen / 2.4);
  gridTex.anisotropy = 16;
  gridTex.colorSpace = THREE.SRGBColorSpace;
  const gridMat = new THREE.MeshBasicMaterial({ map: gridTex, alphaMap: alpha, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(80, floorLen), gridMat);
  grid.rotation.x = -Math.PI / 2;
  grid.position.set(0, FLOOR_Y + 0.004, -floorLen / 2 + 28);
  grid.renderOrder = 3;
  g.add(grid);
  const bounce = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ map: glow, color: new THREE.Color(C.orange), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  bounce.rotation.x = -Math.PI / 2;
  bounce.position.set(0, FLOOR_Y + 0.01, 0);
  bounce.renderOrder = 4;
  g.add(bounce);

  const logo = buildLogo(env);
  logo.group.position.set(0, LOGO_Y, 0);
  g.add(logo.group);
  const mirror = buildLogo(env);
  mirror.group.scale.y = -1;
  mirror.group.position.set(0, 2 * FLOOR_Y - LOGO_Y, 0);
  g.add(mirror.group);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(C.orange), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }),
  );
  halo.position.set(0, LOGO_Y, -1.8);
  g.add(halo);

  const shafts: THREE.Mesh[] = [];
  [
    { x: 3.2, rz: -0.28, color: 0xffa27f, w: 3.2, o: 0.06 },
    { x: -4.4, rz: 0.34, color: 0x8b8fff, w: 3.8, o: 0.055 },
    { x: 0.4, rz: 0.05, color: 0xfff0e0, w: 2.4, o: 0.035 },
  ].forEach((s, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(s.w, 26),
      new THREE.MeshBasicMaterial({ map: shaftTex(), color: s.color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: s.o, fog: false }),
    );
    m.position.set(s.x, 9, -3.5 - i * 1.5);
    m.rotation.z = s.rz;
    m.userData.o = s.o;
    g.add(m);
    shafts.push(m);
  });

  const dust = makeDust({ count: 900, box: [-16, 16, -2.2, 9, -12, 18], size: 5.5, seed, color: "#ffd9c4", drift: 0.5 });
  const dust2 = makeDust({ count: 350, box: [-14, 14, -2, 8, -10, 16], size: 8, seed: seed + 17, color: "#a9acff", drift: 0.7 });
  g.add(dust, dust2);

  const set = (t: number, s: MarkState) => {
    g.visible = s.visible;
    if (!s.visible) return;
    logo.pose(s.assemble, s.open, t, { shimmer: s.shimmer });
    mirror.pose(s.assemble, s.open, t, { shimmer: s.shimmer });
    mirror.group.rotation.y = logo.group.rotation.y;
    mirror.group.rotation.x = -logo.group.rotation.x;
    const sw = clamp(s.sweep);
    const on = s.sweep > 0 && s.sweep < 1;
    sweepL.position.set(-7 + 14 * (sw * sw * (3 - 2 * sw)), 2.4 - 1.2 * sw, 5.5);
    sweepL.intensity = on ? 40 * Math.sin(Math.PI * sw) + 2 : 2;
    halo.material.opacity = s.halo;
    halo.scale.setScalar(s.haloScale ?? 12);
    shafts.forEach((m, i) => {
      (m.material as THREE.MeshBasicMaterial).opacity = (m.userData.o as number) * (0.6 + 0.4 * Math.sin(t * 0.6 + i * 2)) * s.shafts;
    });
    floorMat.opacity = 0.92 * (s.floor ?? 1);
    gridMat.opacity = 0.2 * (s.floor ?? 1);
    (bounce.material as THREE.MeshBasicMaterial).opacity = 0.55 * s.halo * 1.5;
  };

  return { group: g, logo, dustMats: [dust.material as THREE.ShaderMaterial, dust2.material as THREE.ShaderMaterial], set };
}
