import * as THREE from "three";
import { clamp, lerp, smooth } from "../../../../components/core/math";
import { cue, sceneInfo } from "../config";
import { ALEX, Actor } from "../kit/character";
import { makeEarth } from "../kit/earth";
import { addRig } from "../kit/light";
import { paintTexture } from "../kit/materials";
import { makePhone } from "../kit/props";
import { shot } from "../kit/shots";
import type { Ctx, SceneModule, Shot, Vec3 } from "../kit/types";
import { makeCity } from "./bed_city";
import { makeRoom } from "./bed_room";

/**
 * s9 — "The Invisible Connection". Night blue; same bedroom, now warm lamp + cool city glow. Cuts on narration cues:
 * invisible (231.5) · entire (235.3) · but (239.7) · phone (243.7) · at (247.4). Earth links fade on "without it", return on
 * "might be worth looking up".
 */
const ph = (t: number, a: number, b: number) => smooth(clamp((t - a) / (b - a)));
const EARTH: Vec3 = [0, 250, -60];
const orbit = (az: number, el: number, r: number): Vec3 => [EARTH[0] + Math.sin(az) * Math.cos(el) * r, EARTH[1] + Math.sin(el) * r, EARTH[2] - Math.cos(az) * Math.cos(el) * r];

export function buildS9(ctx: Ctx): SceneModule {
  const si = sceneInfo("s9");
  const group = new THREE.Group();
  addRig(group, { key: 0xa9bfff, keyI: 1.6, dir: [-3.5, 5, -7], sky: 0x6178b8, ground: 0x343a55, fillI: 1.25, amb: 0.3, quality: ctx.quality, extent: 3.6, target: [0.3, 0.3, -0.4] });
  const room = makeRoom({ mood: "night", corridor: true });
  const city = makeCity("night", 23);
  group.add(room.group, city.group);
  room.setLamp(1); room.setStrings(1); room.setWindowShafts(false);

  const alex = new Actor(ALEX, 1);
  group.add(alex.root);

  // Sam's phone left on the desk: dark lock screen, nothing new
  const sam = makePhone("off");
  const samTex = paintTexture(160, 320, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3a4d86"); g.addColorStop(1, "#1c2748"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.textAlign = "center"; c.fillStyle = "#e8eefc"; c.font = "700 54px Helvetica, Arial"; c.fillText("11:48", W / 2, 96);
    c.fillStyle = "#8f9bb8"; c.font = "500 14px Helvetica, Arial"; c.fillText("Sam", W / 2, 150);
    c.fillStyle = "#ffffff18"; c.beginPath(); c.roundRect(14, 184, W - 28, 52, 12); c.fill();
    c.fillStyle = "#aab4cf"; c.font = "600 14px Helvetica, Arial"; c.fillText("No new messages", W / 2, 215);
  });
  const sm = sam.screen.material as THREE.MeshStandardMaterial;
  sm.map = samTex; sm.emissiveMap = samTex; sm.emissiveIntensity = 1.15; sm.color.set(0x000000); sm.needsUpdate = true;
  sam.group.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.5));
  sam.group.position.set(0.1, 0.576, -1.52);
  group.add(sam.group);

  // Earth, far above the city, only visible in its own shots
  const earth = makeEarth({ arcs: 90, seed: 5 });
  earth.group.position.set(...EARTH);
  earth.group.visible = false;
  group.add(earth.group);
  const earthLight = new THREE.DirectionalLight(0xfff1de, 0);
  earthLight.position.set(EARTH[0] - 3, EARTH[1] + 2.5, EARTH[2] - 6); earthLight.target.position.set(...EARTH);
  group.add(earthLight, earthLight.target);

  const T = {
    a: si.a, b: si.b,
    invisible: cue("s9", "invisible"), entire: cue("s9", "entire"), but: cue("s9", "but"), phone: cue("s9", "phone"), at: cue("s9", "at"),
    without: cue("s9", "without"), because: cue("s9", "because"), might: cue("s9", "might"), up: cue("s9", "up"), world: cue("s9", "world"),
  };
  const ALEXP: Vec3 = [1.14, 0, -1.3];
  const faceWin = Math.PI;

  const shots: Shot[] = [
    // 1 night room: Alex at the window, lamp warm, city glow cool
    { name: "night-room", a: T.a, b: T.invisible, focus: [1.14, 0.9, -1.3], aperture: 0.012,
      keys: [{ t: T.a, p: [-0.3, 1.0, 0.95], l: [0.85, 0.92, -1.8], fov: 37, v: 0.5 }, { t: T.invisible, p: [0.5, 1.02, 0.45], l: [0.98, 0.92, -1.8], fov: 31, v: 0.2 }] },
    // 2 wide night city from above the street
    { name: "night-city", a: T.invisible, b: T.entire, aperture: 0, focus: 20,
      keys: [{ t: T.invisible, p: [0.7, 5.2, -3.0], l: [0.4, 9.6, -40], fov: 46, v: 0.3 }, { t: T.entire, p: [0.9, 6.3, -7.5], l: [0.3, 10.8, -42], fov: 50, v: 0.2 }] },
    // 3 the quiet connected room: router blinking, Sam's phone with nothing new
    shot("desk-calm", T.entire, T.but, { p: [-0.35, 0.9, -0.1], l: [-0.18, 0.6, -1.7], fov: 30 }, { p: [-0.1, 0.82, -0.3], l: [-0.1, 0.6, -1.7], fov: 28 }, { focus: [-0.15, 0.58, -1.7], aperture: 0.03 }),
    // 4 Earth: links vanish on "without it"
    { name: "earth-lost", a: T.but, b: T.phone, aperture: 0.0, focus: 5.5,
      keys: [{ t: T.but, p: orbit(-0.55, 0.22, 5.8), l: [EARTH[0] + 0.1, EARTH[1], EARTH[2]], fov: 30, v: 0.5 }, { t: T.phone, p: orbit(-0.2, 0.18, 5.2), l: [EARTH[0] + 0.05, EARTH[1], EARTH[2]], fov: 30, v: 0.3 }] },
    // 5 Earth again: links return on "worth looking up"
    { name: "earth-return", a: T.phone, b: T.at, aperture: 0.0, focus: 5.1,
      keys: [{ t: T.phone, p: orbit(0.9, -0.1, 5.4), l: [EARTH[0] - 0.1, EARTH[1], EARTH[2]], fov: 30, v: 0.5 }, { t: T.at, p: orbit(0.55, -0.05, 4.8), l: [EARTH[0], EARTH[1], EARTH[2]], fov: 30, v: 0.2 }] },
    // 6 looking up: crane + tilt from Alex at the window to the stars, then hold
    { name: "look-up", a: T.at, b: T.b, aperture: 0.0, focus: 3.6,
      keys: [
        { t: T.at, p: [0.55, 1.45, 0.6], l: [1.1, 1.35, -4], fov: 34, v: 0.3 },
        { t: lerp(T.at, T.b, 0.3), p: [0.4, 1.5, -1.2], l: [0.5, 1.9, -6], fov: 38, v: 0.3 },
        { t: lerp(T.at, T.b, 0.55), p: [0.4, 1.8, -3.4], l: [0.5, 4.0, -20], fov: 42, v: 0.3 },
        { t: T.b, p: [0.9, 6.0, -5.0], l: [0.4, 27, -38], fov: 46, v: 0.0 },
      ] },
  ];
  shots.forEach((s, i) => { if (!(s.b > s.a) || (i && Math.abs(s.a - shots[i - 1].b) > 1e-9)) throw new Error("s9 shots must tile"); });
  if (shots[0].a !== si.a || shots[shots.length - 1].b !== si.b) throw new Error("s9 shots must span the scene window");

  function update(t: number) {
    room.setRouter(t, "ok");
    room.setSpinner(t, false);
    city.update(t);
    // Earth: only in shots 4-5
    const inEarth = t >= T.but && t < T.at;
    earth.group.visible = inEarth;
    earthLight.intensity = inEarth ? 2.6 : 0;
    const alive = t < T.without ? 1 : t < T.might ? 1 - ph(t, T.without, T.because - 0.2) : ph(t, T.might, T.up + 0.5);
    earth.update(t, { alive, glow: 1, spin: 0.9 + (t - T.but) * 0.05, tilt: 0.38 });

    // Alex at the window: relaxed, looks out at the city; in the last shot he lifts his gaze to the sky
    const up = ph(t, T.at - 0.2, T.at + 1.2);
    const look: Vec3 = [lerp(0.6, 0.9, up), lerp(1.2, 9, up), -14];
    alex.update(t, {
      pos: ALEXP, yaw: faceWin, sit: 0, armL: { pose: "rest" }, armR: { pose: "hips" },
      look, lookW: 0.9, headPitch: -0.12 * up, headTilt: 0.06, lean: -0.04 * up,
      expr: { smile: 0.25 + 0.3 * up, worry: 0.1 * (1 - up) },
    });
  }

  return {
    id: "s9", a: si.a, b: si.b, group, shots, update,
    background: 0x050914, fog: { color: 0x0b1530, near: 12, far: 190 },
    grade(t, g) { g.exposure = 1.18; g.bloom = 0.5; g.vignette = 0.34; void t; },
    dispose() { room.dispose(); city.dispose(); earth.dispose(); samTex.dispose(); },
  };
}
