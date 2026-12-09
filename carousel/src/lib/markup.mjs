// Safe text -> HTML for slide copy.
//   *word*   -> serif italic accent   (<em>)
//   ~word~   -> struck through        (<s>)
//   \n       -> explicit line break    (each line becomes a block)
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const typo = (s) =>
  s
    .replace(/(^|[\s(])"/g, "$1“").replace(/"/g, "”")
    .replace(/'/g, "’");

export const inline = (s) =>
  typo(esc(s))
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~([^~]+)~/g, "<s>$1</s>");

/** Multi-line headline: one block per line so wrapping is always explicit. */
export const lines = (s) =>
  String(s).split("\n").map((l) => `<span class="ln">${inline(l)}</span>`).join("");

export const plain = (s) => String(s).replace(/[*~]/g, "").replace(/\n/g, " ");
