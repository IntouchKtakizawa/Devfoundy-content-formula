/** The worked example of l03, computed from the same formulas the narration uses (never typed in by hand). */
export const X = 2;
export const TARGET = 3;
export const LR = 0.05;
export const relu = (v: number) => Math.max(0, v);

export function fwd(w1: number, w2: number) {
  const z = w1 * X, h = relu(z), o = w2 * h, err = o - TARGET;
  return { z, h, o, err, loss: err * err };
}
export function grads(w1: number, w2: number) {
  const f = fwd(w1, w2);
  const dO = 2 * f.err; // slope of loss wrt the output
  const g2 = dO * f.h; // slope wrt w2
  const dh = dO * w2; // slope wrt hidden value
  const dz = dh * (f.z > 0 ? 1 : 0); // through the hinge
  const g1 = dz * X; // slope wrt w1
  return { ...f, dO, g2, dh, dz, g1 };
}
export function step(w: [number, number]): [number, number] {
  const g = grads(w[0], w[1]);
  return [w[0] - LR * g.g1, w[1] - LR * g.g2];
}
export const W0: [number, number] = [0.5, 1];
export const W1 = step(W0);
export const W2 = step(W1);
export const F0 = fwd(...W0), F1 = fwd(...W1), F2 = fwd(...W2);
export const G0 = grads(...W0);
export function descend(n: number): [number, number] { let w = W0; for (let i = 0; i < n; i++) w = step(w); return w; }

/** neuron demo: inputs 3,2 weights 0.5,-1 bias 1 */
export const NEURON = (() => {
  const x = [3, 2], w = [0.5, -1], b = 1;
  const p = x.map((v, i) => v * w[i]);
  const sum = p[0] + p[1] + b;
  return { x, w, b, p, sum, out: relu(sum) };
})();

/** number as spoken on screen: trims float noise, real minus sign */
export function fmt(v: number, d = 4) {
  let s = (Math.round(v * 10 ** d) / 10 ** d).toFixed(d);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  if (s === "-0") s = "0";
  return s.replace("-", "\u2212");
}
export const sg = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

/** loss surface over the two weights, using the real forward pass */
export const lossAt = (a: number, b: number) => fwd(a, b).loss;

/** stylised height of the loss surface (soft-capped so the hills stay in frame) */
export const Hs = (L: number) => 6 * Math.tanh((1.15 * (Math.pow(L + 0.15, 0.45) - Math.pow(0.15, 0.45))) / 6);
export const hAt = (a: number, b: number) => Hs(lossAt(a, b));
