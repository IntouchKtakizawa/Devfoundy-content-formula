// Game tree model + instanced renderer + real minimax / alpha-beta for film l01.
import * as THREE from "three";
import { clamp, mulberry32 } from "../../../components/core/math";

export type TNode = { id: number; level: number; parent: number; kids: number[]; leaf: boolean; value: number };

export class GameTree {
  nodes: TNode[] = [];
  levels: number[][] = [];
  constructor(public branching: number[]) {
    this.nodes.push({ id: 0, level: 0, parent: -1, kids: [], leaf: branching.length === 0, value: 0 });
    this.levels.push([0]);
    for (let L = 0; L < branching.length; L++) {
      const next: number[] = [];
      for (const p of this.levels[L]) for (let k = 0; k < branching[L]; k++) {
        const id = this.nodes.length; this.nodes.push({ id, level: L + 1, parent: p, kids: [], leaf: L + 1 === branching.length, value: 0 }); this.nodes[p].kids.push(id); next.push(id);
      }
      this.levels.push(next);
    }
  }
  get n() { return this.nodes.length; }
  get leaves() { return this.levels[this.levels.length - 1]; }
  get depth() { return this.branching.length; }
  seedLeaves(seed: number, lo: number, hi: number, int = true) {
    const r = mulberry32(seed); this.leaves.forEach((id) => { const v = lo + r() * (hi - lo); this.nodes[id].value = int ? Math.round(v) : v; });
  }
  /** minimax values; root maximises. */
  solve(kidsOf?: number[][]) {
    const v = new Array<number>(this.n).fill(0);
    const rec = (id: number): number => {
      const nd = this.nodes[id]; if (nd.leaf) return (v[id] = nd.value);
      const ks = kidsOf?.[id] ?? nd.kids; const vs = ks.map(rec); return (v[id] = nd.level % 2 === 0 ? Math.max(...vs) : Math.min(...vs));
    };
    rec(0); return v;
  }
  /** kids sorted best-first from the mover's point of view (needs solve() values) */
  sortedKids(v: number[]) {
    return this.nodes.map((nd) => nd.kids.slice().sort((a, b) => (nd.level % 2 === 0 ? v[b] - v[a] : v[a] - v[b])));
  }
  layout(o: { mode: "planar" | "radial"; dx?: number; dy: number; r0?: number; dr?: number; spread?: number; center?: number; yBase?: number; kidsOf?: number[][]; dz?: number }): THREE.Vector3[] {
    const out = new Array<THREE.Vector3>(this.n); const N = this.leaves.length; let li = 0;
    if (o.mode === "planar") {
      const rec = (id: number): number => {
        const nd = this.nodes[id]; let x: number;
        if (nd.leaf) { x = (li++ - (N - 1) / 2) * (o.dx ?? 0.5); } else { const ks = o.kidsOf?.[id] ?? nd.kids; const xs = ks.map(rec); x = xs.reduce((a, b) => a + b, 0) / xs.length; }
        out[id] = new THREE.Vector3(x, (o.yBase ?? 0) + nd.level * o.dy, nd.level * (o.dz ?? 0)); return x;
      };
      rec(0);
    } else {
      const rec = (id: number, a0: number, a1: number) => {
        const nd = this.nodes[id]; const a = (a0 + a1) / 2; const r = nd.level === 0 ? 0 : (o.r0 ?? 0.6) + (nd.level - 1) * (o.dr ?? 0.8) * (1 + nd.level * 0.12);
        out[id] = new THREE.Vector3(Math.cos(a) * r, (o.yBase ?? 0) + nd.level * o.dy, Math.sin(a) * r);
        const ks = o.kidsOf?.[id] ?? nd.kids; const w = (a1 - a0) / Math.max(1, ks.length); ks.forEach((k, i) => rec(k, a0 + i * w, a0 + (i + 1) * w));
      };
      const c = o.center ?? 0; const s = o.spread ?? Math.PI * 2; rec(0, c - s / 2, c + s / 2);
    }
    return out;
  }
  subtree(id: number, acc: number[] = []) { acc.push(id); this.nodes[id].kids.forEach((k) => this.subtree(k, acc)); return acc; }
  pathTo(id: number) { const p: number[] = []; for (let c = id; c >= 0; c = this.nodes[c].parent) p.unshift(c); return p; }
}

export type ABResult = { order: number[]; pruned: Set<number>; cutAt: number[]; cutKid: Map<number, number>; val: number[]; best: number; bestKid: number };
/** Real alpha-beta; `order` is visit order, `pruned` all nodes never visited. */
export function alphaBeta(t: GameTree, kidsOf?: number[][]): ABResult {
  const order: number[] = []; const pruned = new Set<number>(); const cutAt: number[] = []; const cutKid = new Map<number, number>(); const val = new Array<number>(t.n).fill(NaN);
  const ab = (id: number, alpha: number, beta: number): number => {
    order.push(id); const nd = t.nodes[id]; if (nd.leaf) return (val[id] = nd.value);
    const max = nd.level % 2 === 0; let best = max ? -Infinity : Infinity; const ks = kidsOf?.[id] ?? nd.kids;
    for (let j = 0; j < ks.length; j++) {
      const v = ab(ks[j], alpha, beta);
      if (max) { if (v > best) best = v; if (best > alpha) alpha = best; } else { if (v < best) best = v; if (best < beta) beta = best; }
      if (beta <= alpha) { if (j < ks.length - 1) { cutAt.push(id); cutKid.set(id, ks[j + 1]); for (const r of ks.slice(j + 1)) t.subtree(r).forEach((x) => pruned.add(x)); } break; }
    }
    return (val[id] = best);
  };
  const best = ab(0, -Infinity, Infinity);
  const ks = kidsOf?.[0] ?? t.nodes[0].kids; const bestKid = ks.find((k) => val[k] === best && !pruned.has(k)) ?? ks[0];
  return { order, pruned, cutAt, cutKid, val, best, bestKid };
}

export type TreeViewOpts = { nodeR: number; edgeR: number; sides?: number };
export class TreeView {
  readonly group = new THREE.Group();
  readonly nodes: THREE.InstancedMesh; readonly edges: THREE.InstancedMesh;
  grow: Float32Array; ns: Float32Array; es: Float32Array; ncol: THREE.Color[]; ecol: THREE.Color[];
  private dummy = new THREE.Object3D(); private Y = new THREE.Vector3(0, 1, 0); private d = new THREE.Vector3();
  constructor(readonly tree: GameTree, public pos: THREE.Vector3[], readonly o: TreeViewOpts) {
    const n = tree.n;
    this.grow = new Float32Array(n).fill(1); this.ns = new Float32Array(n).fill(1); this.es = new Float32Array(n).fill(1);
    this.ncol = Array.from({ length: n }, () => new THREE.Color("#ffad59")); this.ecol = Array.from({ length: n }, () => new THREE.Color("#8e92ff"));
    this.nodes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    this.edges = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, o.sides ?? 5, 1, true), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    this.nodes.frustumCulled = false; this.edges.frustumCulled = false;
    for (let i = 0; i < n; i++) { this.nodes.setColorAt(i, this.ncol[i]); this.edges.setColorAt(i, this.ecol[i]); }
    this.group.add(this.edges, this.nodes);
  }
  setAll(f: (id: number, nd: TNode) => void) { this.tree.nodes.forEach((nd) => f(nd.id, nd)); }
  refresh() {
    const n = this.tree.n; const dm = this.dummy;
    for (let i = 0; i < n; i++) {
      const nd = this.tree.nodes[i]; const g = this.grow[i];
      const sN = g <= 0 ? 0 : clamp((g - 0.65) / 0.35) * this.o.nodeR * this.ns[i];
      dm.position.copy(this.pos[i]); dm.quaternion.identity(); dm.scale.setScalar(Math.max(1e-5, sN)); dm.updateMatrix(); this.nodes.setMatrixAt(i, dm.matrix);
      this.nodes.setColorAt(i, this.ncol[i]);
      if (nd.parent < 0 || g <= 0 || this.es[i] <= 0) { dm.scale.setScalar(1e-5); dm.position.copy(this.pos[i]); dm.updateMatrix(); this.edges.setMatrixAt(i, dm.matrix); this.edges.setColorAt(i, this.ecol[i]); continue; }
      const a = this.pos[nd.parent], b = this.pos[i]; this.d.copy(b).sub(a); const len = this.d.length() * clamp(g / 0.7);
      this.d.normalize(); dm.position.copy(a).addScaledVector(this.d, len / 2); dm.quaternion.setFromUnitVectors(this.Y, this.d);
      const th = this.o.edgeR * this.es[i]; dm.scale.set(th, Math.max(1e-5, len), th); dm.updateMatrix(); this.edges.setMatrixAt(i, dm.matrix); this.edges.setColorAt(i, this.ecol[i]);
    }
    this.nodes.instanceMatrix.needsUpdate = true; this.edges.instanceMatrix.needsUpdate = true;
    if (this.nodes.instanceColor) this.nodes.instanceColor.needsUpdate = true; if (this.edges.instanceColor) this.edges.instanceColor.needsUpdate = true;
  }
}
