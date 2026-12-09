import * as THREE from "three";
import { RoundedBoxGeometry, roundedPlane } from "../core/common";

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error("image failed: " + src));
    im.src = src;
  });
}

/** System fonts used by the canvas painters must be resolved before the first draw. */
export async function ensureFonts() {
  await Promise.all([
    document.fonts.load('800 40px "Helvetica Neue"'),
    document.fonts.load('italic 500 40px "Iowan Old Style"'),
    document.fonts.load('500 30px ui-monospace'),
  ]);
}

export type PanelOpts = {
  /** world width */
  w: number;
  /** canvas pixel size */
  px: [number, number];
  draw: (g: CanvasRenderingContext2D, t: number) => void;
  /** redraw each frame while visible (otherwise drawn once) */
  animated?: boolean;
  /** corner radius in canvas px (matches the painter) */
  radius?: number;
  glow?: string;
  fog?: boolean;
  /** extra thickness */
  thick?: number;
  env?: THREE.Texture | null;
  basic?: boolean;
};

let glowTexCache: THREE.Texture | null = null;
export function setGlowTexture(t: THREE.Texture) {
  glowTexCache = t;
}

/** A floating UI window: canvas-textured screen + thin metallic body + soft back-glow. */
export class UIPanel {
  readonly group = new THREE.Group();
  readonly w: number;
  readonly h: number;
  readonly canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  readonly tex: THREE.CanvasTexture;
  readonly screen: THREE.Mesh;
  private body?: THREE.Mesh;
  private glow?: THREE.Sprite;
  private drewOnce = false;
  readonly screenMat: THREE.MeshBasicMaterial;
  readonly bodyMat?: THREE.MeshStandardMaterial;
  private opacityValue = 1;

  constructor(private opts: PanelOpts) {
    const [pw, ph] = opts.px;
    this.w = opts.w;
    this.h = (opts.w * ph) / pw;
    this.canvas = document.createElement("canvas");
    this.canvas.width = pw;
    this.canvas.height = ph;
    this.g = this.canvas.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;

    const r = ((opts.radius ?? 26) / pw) * this.w;
    this.group.visible = false;
    this.screenMat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, fog: opts.fog ?? true, toneMapped: false });
    const thick = opts.thick ?? 0.07;
    this.screen = new THREE.Mesh(roundedPlane(this.w, this.h, r, 5), this.screenMat);
    this.screen.position.z = thick / 2 + 0.002;
    this.group.add(this.screen);

    if (!opts.basic) {
      this.bodyMat = new THREE.MeshStandardMaterial({
        color: 0x2a2830,
        roughness: 0.28,
        metalness: 0.85,
        envMap: opts.env ?? null,
        envMapIntensity: 1.2,
        transparent: true,
      });
      this.body = new THREE.Mesh(new RoundedBoxGeometry(this.w + 0.045, this.h + 0.045, thick, 3, Math.min(r * 0.7, 0.04)), this.bodyMat);
      this.group.add(this.body);
    }
    if (opts.glow && glowTexCache) {
      this.glow = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glowTexCache, color: new THREE.Color(opts.glow), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.16, fog: false }),
      );
      this.glow.scale.set(this.w * 1.7, this.h * 1.9, 1);
      this.glow.position.z = -0.3;
      this.group.add(this.glow);
    }
  }

  /** draw into the texture; call with local time (seconds), only if visible */
  paint(t: number, force = false) {
    if (this.drewOnce && !this.opts.animated && !force) return;
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.opts.draw(this.g, t);
    this.tex.needsUpdate = true;
    this.drewOnce = true;
  }

  setOpacity(o: number) {
    this.opacityValue = o;
    this.screenMat.opacity = o;
    if (this.bodyMat) this.bodyMat.opacity = o;
    if (this.glow) this.glow.material.opacity = 0.16 * o;
    this.group.visible = o > 0.003 && this.drewOnce;
  }
  setTint(v: number) {
    this.screenMat.color.setScalar(v);
  }
  get opacity() {
    return this.opacityValue;
  }
}

/** A course card for 3D space: textured face, dark thin slab behind it. */
export function makeCardMesh(tex: THREE.Texture, w: number, h: number, env: THREE.Texture | null) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
  const face = new THREE.Mesh(roundedPlane(w, h, w * 0.025, 4), mat);
  face.position.z = 0.025;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2a2830, roughness: 0.3, metalness: 0.8, envMap: env, envMapIntensity: 1.1, transparent: true });
  const body = new THREE.Mesh(new RoundedBoxGeometry(w + 0.03, h + 0.03, 0.045, 2, 0.02), bodyMat);
  g.add(body, face);
  return { group: g, mat, bodyMat };
}

