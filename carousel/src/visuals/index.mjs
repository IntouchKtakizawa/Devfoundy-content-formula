import slabStack from "./slab-stack.mjs";
import courseCards, { SCHOOLS } from "./course-cards.mjs";
import staircase from "./staircase.mjs";
import globe from "./globe.mjs";
import extrudedMark from "./extruded-mark.mjs";
import codeWindow from "./code-window.mjs";
import { diagram, flow, cycle } from "./diagram.mjs";
import { tree, neural } from "./tree.mjs";
import bars from "./bars.mjs";
import bits from "./bits.mjs";
import branches from "./branches.mjs";
import board from "./board.mjs";
import layers from "./layers.mjs";

export { SCHOOLS };
export const VISUALS = {
  "slab-stack": slabStack,
  "course-cards": courseCards,
  staircase,
  globe,
  "extruded-mark": extrudedMark,
  "code-window": codeWindow,
  diagram, flow, cycle, tree, neural, bars, bits, branches, board, layers,
};

const STRICT = new Set(["diagram", "flow", "cycle", "tree", "neural", "bars", "bits", "branches", "board", "layers"]);

/** Wrap a visual in an absolutely positioned box. defaults: {x,y,w,h} from the layout. */
export function renderVisual(spec, { slideId, theme, defaults }) {
  if (!spec || !spec.type) return "";
  const fn = VISUALS[spec.type];
  if (!fn) throw new Error(`Unknown visual "${spec.type}". Available: ${Object.keys(VISUALS).join(", ")}`);
  const b = { ...defaults, ...(spec.box || {}) };
  const html = fn({ ...spec, id: `${slideId}-${spec.type}` }, { box: { w: b.w, h: b.h }, theme });
  const strict = STRICT.has(spec.type) ? " data-strict" : "";
  return `<div class="visual v-${spec.type}"${strict} style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px">${html}</div>`;
}
