import slabStack from "./slab-stack.mjs";
import courseCards, { SCHOOLS } from "./course-cards.mjs";
import staircase from "./staircase.mjs";
import globe from "./globe.mjs";
import extrudedMark from "./extruded-mark.mjs";
import codeWindow from "./code-window.mjs";

export { SCHOOLS };
export const VISUALS = {
  "slab-stack": slabStack,
  "course-cards": courseCards,
  staircase,
  globe,
  "extruded-mark": extrudedMark,
  "code-window": codeWindow,
};

/** Wrap a visual in an absolutely positioned box. defaults: {x,y,w,h} from the layout. */
export function renderVisual(spec, { slideId, theme, defaults }) {
  if (!spec || !spec.type) return "";
  const fn = VISUALS[spec.type];
  if (!fn) throw new Error(`Unknown visual "${spec.type}". Available: ${Object.keys(VISUALS).join(", ")}`);
  const b = { ...defaults, ...(spec.box || {}) };
  const html = fn({ ...spec, id: `${slideId}-${spec.type}` }, { box: { w: b.w, h: b.h }, theme });
  return `<div class="visual v-${spec.type}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px">${html}</div>`;
}
