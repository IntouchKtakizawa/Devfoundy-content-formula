import * as THREE from "three";

/** Neutral soft environment for gentle reflections (the repo's default env is orange/indigo studio — wrong for this film). */
export function buildNeutralEnv(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), new THREE.MeshBasicMaterial({ color: 0x2a2a30, side: THREE.BackSide })));
  const panel = (hex: number, k: number, w: number, h: number, p: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(0xffffff, 3, 20, 4, [0, 11, 3]);
  panel(0xfff0dc, 2, 4, 12, [-15, 2, 4]);
  panel(0xdce8ff, 1.5, 4, 12, [15, 2, 4]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.04);
  pm.dispose();
  return rt.texture;
}

export type Rig = { key: THREE.DirectionalLight; fill: THREE.HemisphereLight; amb: THREE.AmbientLight };
/** Standard scene lighting: one shadow-casting key (tight frustum), hemi fill, tiny ambient. Colours per scene mood. */
export function addRig(group: THREE.Group, o: { key: number; keyI: number; dir: [number, number, number]; sky: number; ground: number; fillI: number; amb?: number; quality: "preview" | "final"; extent?: number; target?: [number, number, number] }): Rig {
  const key = new THREE.DirectionalLight(o.key, o.keyI);
  const tgt = o.target ?? [0, 0, 0];
  key.position.set(tgt[0] + o.dir[0], tgt[1] + o.dir[1], tgt[2] + o.dir[2]);
  key.target.position.set(...tgt);
  key.castShadow = true;
  const ext = o.extent ?? 6;
  const sc = key.shadow.camera;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 0.5; sc.far = 60;
  const res = o.quality === "final" ? 2048 : 1024;
  key.shadow.mapSize.set(res, res);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  const fill = new THREE.HemisphereLight(o.sky, o.ground, o.fillI);
  const amb = new THREE.AmbientLight(0xffffff, o.amb ?? 0.08);
  group.add(key, key.target, fill, amb);
  return { key, fill, amb };
}
