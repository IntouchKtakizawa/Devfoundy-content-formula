// Layout guard: runs inside the rendered page and returns a list of violations.
// Nothing here is decorative-aware except elements marked data-decor (skipped) or data-bleed (may exceed safe area).
export function guard({ W, H, MX, MY, MIN_BODY, MIN_MONO }) {
  const issues = [];
  const slide = document.querySelector(".slide");
  const nodes = [];
  const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode;
    if (!t.nodeValue.trim()) continue;
    const el = t.parentElement;
    if (el.closest("[data-decor], .grain, style, script")) continue;
    const range = document.createRange();
    range.selectNodeContents(t);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    const cs = getComputedStyle(el);
    nodes.push({ t, el, rects, cs, text: t.nodeValue.trim().slice(0, 40) });
  }
  const label = (n) => `"${n.text}" <${n.el.tagName.toLowerCase()}.${(n.el.className && n.el.className.baseVal === undefined ? n.el.className : "").toString().split(" ")[0]}>`;

  for (const n of nodes) {
    // 1. inside safe area (every line box)
    for (const r of n.rects) {
      if (r.left < MX - 2 || r.right > W - MX + 2 || r.top < MY - 2 || r.bottom > H - MY + 2) {
        issues.push({ kind: "safe-area", msg: `${label(n)} leaves the safe area (${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)})` });
        break;
      }
    }
    // 2. own box overflow / clipping
    const b = n.el.closest(".ln, p, h1, h2, h3, li, div, span") || n.el;
    if (b.scrollWidth > b.clientWidth + 1 && b.clientWidth > 0 && getComputedStyle(b).display !== "inline") {
      issues.push({ kind: "overflow-x", msg: `${label(n)} overflows its box (${b.scrollWidth} > ${b.clientWidth})` });
    }
    // 3. readable minimum size
    const fs = parseFloat(n.cs.fontSize);
    const mono = /mono|menlo|sf mono/i.test(n.cs.fontFamily);
    const min = mono ? MIN_MONO : MIN_BODY;
    const isDisplay = n.el.closest(".h, .t-hook, .quote, .items h3");
    if (!isDisplay && fs < min) issues.push({ kind: "min-size", msg: `${label(n)} is ${fs}px, below the ${min}px minimum` });
  }

  // 4. text collisions between different blocks
  const R = nodes.filter((n) => !n.el.closest("[data-nocollide]")).flatMap((n) => n.rects.map((r) => ({ n, r })));
  for (let i = 0; i < R.length; i++) {
    for (let j = i + 1; j < R.length; j++) {
      if (R[i].n === R[j].n) continue;
      const a = R[i].r, b = R[j].r;
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      // line boxes of tight display type overlap by a few px of leading; only flag real collisions
      if (ix > 6 && iy > Math.min(a.height, b.height) * 0.35) {
        issues.push({ kind: "collision", msg: `${label(R[i].n)} collides with ${label(R[j].n)}` });
      }
    }
  }

  // 4b. text must not sit on buttons/tiles it does not belong to, nor run into the bottom bar
  const foot = slide.querySelector(".chrome-bottom").getBoundingClientRect();
  const boxes = [...slide.querySelectorAll(".btn, .tile")].map((e) => ({ e, r: e.getBoundingClientRect() }));
  for (const n of nodes) {
    for (const r of n.rects) {
      if (!n.el.closest(".chrome-bottom") && r.bottom > foot.top - 8 && r.top < foot.bottom) {
        issues.push({ kind: "chrome", msg: `${label(n)} runs into the bottom bar` });
        break;
      }
      for (const b of boxes) {
        if (b.e.contains(n.el)) continue;
        const ix = Math.min(r.right, b.r.right) - Math.max(r.left, b.r.left);
        const iy = Math.min(r.bottom, b.r.bottom) - Math.max(r.top, b.r.top);
        if (ix > 4 && iy > 4) issues.push({ kind: "collision", msg: `${label(n)} overlaps a ${b.e.className.split(" ")[0]}` });
      }
    }
  }

  // 4c. code windows clip their contents: every line must fit inside the window
  for (const w of slide.querySelectorAll(".win")) {
    const wr = w.getBoundingClientRect();
    for (const row of w.querySelectorAll(".row")) {
      const rg = document.createRange(); rg.selectNodeContents(row.querySelector(".src"));
      const rr = rg.getBoundingClientRect();
      if (rr.right > wr.right - 14) issues.push({ kind: "clipped", msg: `code line "${row.textContent.trim().slice(0, 36)}" is clipped by its window` });
    }
  }

  // 5. visuals stay on the canvas (data-bleed opts out)
  for (const v of slide.querySelectorAll(".visual")) {
    if (v.hasAttribute("data-bleed")) continue;
    const box = v.getBoundingClientRect();
    const content = v.querySelector("svg, .stage3d, .rig");
    // measure actual painted geometry for svg children
    const kids = [...v.querySelectorAll("svg *, .card3d, .win")].filter((e) => !(e.tagName === "defs" || e.closest("defs")) && !e.closest("[data-bleed]") && !(e.getAttribute && e.getAttribute("filter")));
    let l = 1e9, t = 1e9, r = -1e9, bt = -1e9;
    for (const k of kids) {
      const q = k.getBoundingClientRect();
      if (q.width === 0 && q.height === 0) continue;
      l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); bt = Math.max(bt, q.bottom);
    }
    if (r > -1e9 && (l < 24 || t < 24 || r > W - 24 || bt > H - 24)) {
      issues.push({ kind: "visual-bounds", msg: `${v.className} paints outside the canvas (${Math.round(l)},${Math.round(t)} → ${Math.round(r)},${Math.round(bt)})` });
    }
    // visuals must not run under the bottom chrome
    if (bt > foot.top - 8 && r > -1e9) issues.push({ kind: "visual-chrome", msg: `${v.className} touches the bottom bar (bottom ${Math.round(bt)} vs ${Math.round(foot.top)})` });
  }

  // 6. text outside a visual must not run into the visual's painted area
  for (const v of slide.querySelectorAll(".visual[data-strict]")) {
    const kids = [...v.querySelectorAll("svg *")].filter((e) => !(e.tagName === "defs" || e.closest("defs")) && !e.closest("[data-bleed]") && !(e.getAttribute && e.getAttribute("filter")) && !e.closest("[data-decor]"));
    let l = 1e9, t = 1e9, r = -1e9, bt = -1e9;
    for (const k of kids) { const q = k.getBoundingClientRect(); if (q.width === 0 && q.height === 0) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); bt = Math.max(bt, q.bottom); }
    if (r < -1e8) continue;
    for (const n of nodes) {
      if (n.el.closest(".visual")) continue;
      for (const q of n.rects) {
        const ix = Math.min(q.right, r) - Math.max(q.left, l), iy = Math.min(q.bottom, bt) - Math.max(q.top, t);
        if (ix > 6 && iy > 6) { issues.push({ kind: "text-visual", msg: `${label(n)} overlaps the visual (${Math.round(t)}px top vs text bottom ${Math.round(q.bottom)})` }); break; }
      }
    }
  }
  return issues;
}
