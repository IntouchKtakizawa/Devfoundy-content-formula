import { esc } from "../lib/markup.mjs";

const KW = /\b(const|let|var|function|return|if|else|await|async|import|from|export|new|class|for|of|true|false|null)\b/g;
function hl(line) {
  let s = esc(line);
  s = s.replace(/(\/\/.*$)/, '<i class="c">$1</i>');
  if (!s.includes('class="c"')) {
    s = s.replace(/(&quot;[^&]*?&quot;|'[^']*?')/g, '<i class="s">$1</i>').replace(/(<[^>]*>)|\b(const|let|var|function|return|if|else|await|async|import|from|export|new|for|of|true|false|null|def|in)\b/g, (m, t, k) => t || `<i class="k">${k}</i>`).replace(/(<[^>]*>)|\b(\d+)\b/g, (m, t, n) => t || `<i class="n">${n}</i>`);
  }
  return s;
}

/** A tilted editor window for developer-insight slides. spec.code: string[]; spec.file: filename. */
export default function codeWindow({ code = [], file = "snippet.js" }, { box }) {
  const rows = code.map((l, i) => `<div class="row"><span class="no" data-decor>${String(i + 1).padStart(2, "0")}</span><span class="src" data-decor>${hl(l) || "&nbsp;"}</span></div>`).join("");
  return `<div class="stage3d" style="width:${box.w}px;height:${box.h}px"><div class="rig win-rig"><div class="win">
    <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span class="file mono" data-decor>${esc(file)}</span></div>
    <div class="code">${rows}</div></div></div></div>`;
}
