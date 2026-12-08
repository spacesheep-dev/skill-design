#!/usr/bin/env node
// Every check the source can decide, so neither the lead nor a helper writes a check script.
// It only reads, in the folder holding work/ and draw/:
//
//   node check.js -C <folder>          every direction, then the page as a whole
//   node check.js -C <folder> <slug>   one direction (a helper's closing check)
//
// It reads work/index.html, each direction's parts (draw/<slug>/*.html, else its section of the page)
// and draw/BRIEF.md, whose lines `fact: …` must show in every direction,
// `not: …` in none, and `ask: …` (the request) never six words in a row; nor may any direction's own
// line (its data-line, what the direction is for). It prints one line per
// failure with the file and line to edit, or "all pass". What it can't decide is the look: contrast,
// hierarchy, fit, what a picture shows.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const args = process.argv.slice(2);
if (args[0] === "-C") {
  try { process.chdir(args[1]); } catch { console.error(`check: no folder ${args[1]}`); process.exit(2); }
  args.splice(0, 2);
}
const only = args[0];
// Only files inside the folder, never through a link (lstat sees a link as a link and doesn't follow it).
const ROOT = fs.realpathSync(".");
function within(p) {
  const abs = path.resolve(ROOT, p);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return false;
  let at = ROOT;
  for (const step of path.relative(ROOT, abs).split(path.sep).filter(Boolean)) {
    at = path.join(at, step);
    let st;
    try { st = fs.lstatSync(at); } catch { return true; }
    if (st.isSymbolicLink()) return false;
  }
  return true;
}
const skipped = new Set();
const skip = (f) => { if (!skipped.has(f)) console.error(`check: skipped ${f}: it is a link or outside ${ROOT}`); skipped.add(f); };
const read = (f) => {
  if (!within(f)) { skip(f); return null; }
  try { return fs.readFileSync(f, "utf8"); } catch { return null; }
};
const isDir = (d) => { if (!within(d)) { skip(d); return false; } return fs.existsSync(d) && fs.lstatSync(d).isDirectory(); };
function htmlIn(d) {
  const all = (isDir(d) ? fs.readdirSync(d, { withFileTypes: true }) : []).filter((e) => e.name.endsWith(".html"));
  for (const e of all) if (!e.isFile()) skip(`${d}/${e.name}`);
  return all.filter((e) => e.isFile()).map((e) => e.name).sort();
}
const page = read("work/index.html");
if (page === null) { console.error("check: no work/index.html here (give -C the folder holding work/ and draw/)"); process.exit(2); }

const CONTROLS = new Set(["a", "button", "input", "label", "select", "textarea", "summary", "option"]);
const NEUTRAL = /^(#fff|#ffffff|#000|#000000|white|black|transparent|currentcolor|inherit|initial|unset|none|rgba?\(\s*(0\s*,\s*0\s*,\s*0|255\s*,\s*255\s*,\s*255)\b[^)]*\))$/i;
const lineAt = (text, i) => text.slice(0, i).split("\n").length;
const fails = [];
const fail = (dir, where, msg) => fails.push({ dir, where, msg });

// The page's directions: each <section class="direction" data-ss-id="direction-<slug>">, nesting counted. A
// device view is one too, its own frame, with data-view-of="<its direction's slug>" (of).
function directions(text) {
  const out = [];
  const open = /<section\b[^>]*class="[^"]*\bdirection\b[^"]*"[^>]*>/g;
  let m;
  while ((m = open.exec(text))) {
    const id = (m[0].match(/data-ss-id="direction-([a-z0-9-]+)"/) || [])[1];
    if (!id) continue;
    let depth = 1, i = m.index + m[0].length;
    const tag = /<(\/?)section\b[^>]*>/g;
    tag.lastIndex = i;
    let t;
    while (depth && (t = tag.exec(text))) depth += t[1] ? -1 : 1;
    const end = t ? t.index + t[0].length : text.length;
    const a = attrs(m[0].slice(8, -1));
    out.push({ slug: id, start: m.index, end, of: a["data-view-of"] || "", frame: a["data-ss-frame"] || "", object: "data-object" in a, version: a["data-version-of"] || "" });
    open.lastIndex = end;
  }
  return out;
}

// A direction's sources: its part files, else its slice of the page.
function sources(d) {
  const dir = `draw/${d.slug}`;
  if (isDir(dir)) {
    const files = htmlIn(dir);
    if (files.length) return files.map((f) => ({ file: path.join(dir, f), text: read(path.join(dir, f)) || "", base: 0 }));
  }
  return [{ file: "work/index.html", text: page.slice(d.start, d.end), base: lineAt(page, d.start) - 1 }];
}

// The canvas scrolls a frame under the wheel only while the frame may scroll: overflow or a height on a
// direction's own section takes that away, and the wheel pans the canvas instead. The reason, or "".
const pinsFrame = (d) => /^(overflow(-[xy])?|(max-)?height)$/.test(d.prop) && d.sel.split(",").some((x) => /(\.direction(?![\w-])|\[data-ss-id="?direction-[^\]]*\])[^\s>+~]*$/.test(x.trim()))
  ? `${d.prop}: ${d.value} on the direction's section ("${d.sel}"): its frame can't scroll on the canvas; set it on a block inside` : "";

// Blocks of script and style, so tag checks skip them and CSS and script checks get them.
function split(text) {
  const blocks = [];
  const re = /<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(text))) blocks.push({ kind: m[1].toLowerCase(), start: m.index, end: m.index + m[0].length, body: m[2], bodyAt: m.index + m[0].indexOf(">") + 1 });
  return blocks;
}
const inside = (blocks, i) => blocks.some((b) => i >= b.start && i < b.end);
const attrs = (s) => { const a = {}; s.replace(/([:\w-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g, (_, k, __, d, q, u) => { a[k.toLowerCase()] = d ?? q ?? u ?? ""; }); return a; };

// CSS declarations with the media queries around them: [{ sel, prop, value, at, wide, media }]. media is the
// @media rule around it that asks the window's width, if any.
function decls(css) {
  const out = [], stack = [];
  let buf = "", i = 0, sel = null;
  const strip = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  for (; i < strip.length; i++) {
    const c = strip[i];
    if (c === "{") {
      const pre = buf.trim();
      if (pre.startsWith("@")) stack.push(pre); else { stack.push(null); sel = pre; }
      buf = "";
    } else if (c === "}") {
      if (sel !== null && buf.trim()) push(buf, i - buf.length);
      const top = stack.pop();
      if (top === null) sel = null;
      buf = "";
    } else if (c === ";" && sel !== null) {
      push(buf, i - buf.length); buf = "";
    } else buf += c;
  }
  function push(d, at) {
    const k = d.indexOf(":");
    if (k < 0) return;
    const lead = d.length - d.trimStart().length;
    out.push({ sel, prop: d.slice(0, k).trim().toLowerCase(), value: d.slice(k + 1).trim(), at: at + lead, wide: stack.some((s) => s && /min-width/.test(s)),
      media: stack.find((s) => s && /^@media\b/i.test(s) && /width/i.test(s)) || "" });
  }
  return out;
}

// The page plus every part not yet folded in, so a helper can check the moment it has written.
const parts = isDir("draw") ? fs.readdirSync("draw").filter((d) => isDir(`draw/${d}`))
  .flatMap((d) => htmlIn(`draw/${d}`).map((f) => read(`draw/${d}/${f}`) || "")) : [];
const everything = [page, ...parts].join("\n");
const scriptsAll = split(everything).filter((b) => b.kind === "script").map((b) => b.body).join("\n");
const idsAll = new Set([...everything.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const ssAll = new Set([...everything.matchAll(/data-ss-id="([^"]+)"/g)].map((m) => m[1]));
const seen = new Map(); // data-ss-id -> first place

const partTokens = new Map(); // slug -> the direction tokens its parts set: [{ prop, value, w, file }]
const partFaces = new Map(); // slug -> the faces its parts name by family: [{ face, w, file }]
// The direction's tokens as the lead set them in the frame (draw/frame.html), or null before the writer made it.
function frameTokens(slug) {
  const frame = read("draw/frame.html");
  if (frame === null) return null;
  const out = {}, mine = `[data-ss-id="direction-${slug}"]`;
  for (const b of split(frame.replace(/<!-- part:([a-z0-9-]+) -->[\s\S]*?<!-- \/part:\1 -->/g, ""))) {
    if (b.kind !== "style") continue;
    for (const m of b.body.replace(/\/\*[\s\S]*?\*\//g, " ").matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (!m[1].split(",").some((sel) => sel.trim() === mine)) continue;
      for (const x of m[2].matchAll(/(--(?:brand|font)-[\w-]+)\s*:\s*([^;]+)/g)) out[x[1]] = x[2].trim();
    }
  }
  return out;
}
// fixed: the unit is an object's frame of a set size wider than a phone (its 1000x1000, its 1320x440 label), drawn for
// that one width as fold.js pictures it, so the phone's width rules don't apply to it.
function checkUnit(slug, u, fixed = false) {
  const blocks = split(u.text);
  const phoneWidths = [];
  for (const b of blocks.filter((b) => b.kind === "style")) for (const d of decls(b.body)) {
    if (d.wide) continue;
    const v = d.value.toLowerCase();
    const px = +((/^(width|max-width|flex-basis)$/.test(d.prop) ? v : d.prop === "flex" ? (v.split(/\s+/)[2] || "") : "").match(/^(\d+(?:\.\d+)?)px\b/) || [])[1];
    if (px >= 120) phoneWidths.push({ sel: d.sel, px });
  }
  const where = (i) => `${u.file}:${u.base + lineAt(u.text, i)}`;
  // Tags: anchors, controls, placeholders, links, handlers.
  const tag = /<([a-zA-Z][\w-]*)(\s[^>]*)?>/g;
  let m;
  while ((m = tag.exec(u.text))) {
    if (inside(blocks, m.index)) continue;
    const name = m[1].toLowerCase(), a = attrs(m[2] || "");
    const id = a["data-ss-id"];
    if (id !== undefined) {
      if (CONTROLS.has(name)) fail(slug, where(m.index), `data-ss-id="${id}" is on a <${name}>: put it on the block around it`);
      // Spacesheep marks unmarked lines on save (auto-<tag>-<hash>, -2 on a clash); renaming one cuts its comments off.
      else if (id !== `direction-${slug}` && !id.startsWith(`${slug}-`) && !/^auto-[a-z0-9]+-[a-z0-9]{6}(?:-\d+)?$/.test(id)) fail(slug, where(m.index), `data-ss-id="${id}" doesn't start with "${slug}-"`);
      if (seen.has(id) && seen.get(id) !== where(m.index)) fail(slug, where(m.index), `data-ss-id="${id}" is used twice (also ${seen.get(id)})`);
      else seen.set(id, where(m.index));
    }
    if (name === "a" && a.href !== undefined) {
      if (a.href === "#" || a.href === "" || /^javascript:/i.test(a.href)) fail(slug, where(m.index), `a link goes nowhere (href="${a.href}")`);
      else if (a.href.startsWith("#") && !idsAll.has(a.href.slice(1)) && !ssAll.has(decodeURIComponent(a.href.slice(1)))) fail(slug, where(m.index), `link to ${a.href}, which nothing on the page has as its id`);
    }
    for (const k of ["for", "aria-controls"]) if (a[k] && !a[k].split(/\s+/).every((x) => idsAll.has(x))) fail(slug, where(m.index), `${k}="${a[k]}" names no id on the page`);
    // Images: a file in the space (work/assets/, from fold.js image), never one from another host.
    if (name === "img") {
      const src = a.src || "";
      if (/^(https?:)?\/\//i.test(src)) fail(slug, where(m.index), `<img src="${src.slice(0, 60)}"> comes from another host: make the image with your image tool and fold.js image, or draw it in CSS`);
      else if (/^assets\//.test(src) && !(within(`work/${src}`) && fs.existsSync(`work/${src}`))) fail(slug, where(m.index), `<img src="${src}">: work/${src} isn't there; the lead adds the image with fold.js image ${slug.replace(/-phone$|-tablet$/, "")} <file> and use the name it prints`);
      else if (!src) fail(slug, where(m.index), "an <img> with no src");
      if (a.alt === undefined) fail(slug, where(m.index), `<img src="${src.slice(0, 40)}"> has no alt: say what it shows (alt="" only for decoration)`);
    }
    if (a.placeholder) {
      // The source can't see a field's font or what shares its row, so the room is a plain limit: in
      // rounds 8 and 9 the narrowest phone field held 20 characters (a 322 px field in large type held 21).
      // A px width, basis or flex basis set on the field or the two tags around it can only lower it.
      const near = [a.class || "", ...[...u.text.slice(Math.max(0, m.index - 600), m.index).matchAll(/<[a-z][^>]*class="([^"]*)"[^>]*>/gi)].slice(-2).map((x) => x[1])].join(" ").split(/\s+/).filter(Boolean);
      const px = phoneWidths.filter((w) => near.some((c) => w.sel.includes("." + c))).map((w) => w.px);
      const room = Math.min(20, Math.floor((Math.min(358, ...px) - 40) / 8.5));
      if (a.placeholder.length > room) fail(slug, where(m.index), `placeholder "${a.placeholder}" is ${a.placeholder.length} characters; at most ${room} fit its field on a phone: shorten it, and let the label say the rest`);
    }
    const control = name === "button" || name === "select" || a.role === "tab" || (name === "input" && /^(checkbox|radio)$/i.test(a.type || ""));
    if (control && !Object.keys(a).some((k) => k.startsWith("on")) && a.type !== "submit") {
      const data = Object.keys(a).filter((k) => k.startsWith("data-") && k !== "data-ss-id");
      const camel = data.map((k) => k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase()));
      const hooks = [a.id, a.name, ...(a.class || "").split(/\s+/), ...data].filter((h) => h && h.length > 1);
      const read = camel.some((c) => new RegExp(`[.'"\\[]${c}\\b`).test(scriptsAll)); // el.dataset.fooBar, or a copy of it
      if (!read && !hooks.some((h) => scriptsAll.includes(h))) {
        const label = (u.text.slice(m.index + m[0].length).match(/^([^<]{0,40})/) || [])[1].trim();
        fail(slug, where(m.index), `<${name}${label ? ` "${label}"` : ""}> has no handler: no script names its id, class or data- attribute`);
      }
    }
  }
  // CSS: widths, nowrap, scrollers, colours, tiny type.
  const colours = [];
  const styles = blocks.filter((b) => b.kind === "style").map((b) => ({ body: b.body, at: b.bodyAt }));
  for (const s of u.text.matchAll(/\sstyle="([^"]*)"/g)) styles.push({ body: `x{${s[1]}}`, at: s.index + 8 - 2 });
  const windowed = new Set();
  // A part's look comes from its direction's tokens, set by the lead in the frame: a part that sets its own ground,
  // ink, accent or faces (a helper's cream ground and Impact) makes the direction another one.
  const part = /^draw\/[a-z0-9-]+\/\d+\.html$/.test(u.file);
  const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|-apple-system|blinkmacsystemfont|math|emoji|inherit|initial|unset)$/;
  for (const s of styles) for (const d of decls(s.body)) {
    const w = where(s.at + d.at), v = d.value.toLowerCase();
    if (part && /^--(brand-(ground|ink|surface|on-surface|accent|on-accent|muted)|font-(display|body))$/.test(d.prop)) (partTokens.get(slug) || partTokens.set(slug, []).get(slug)).push({ prop: d.prop, value: d.value, w, file: u.file });
    if (part && (d.prop === "font-family" || d.prop === "font")) {
      // the shorthand's families come after its size (700 32px/1.1 Impact, sans-serif)
      // a size written as clamp(), min(), max() or calc() is read as one size, so its commas aren't taken for the list's
      let short = v;
      for (let last = null; last !== short; ) { last = short; short = short.replace(/\b(?:clamp|min|max|calc)\(([^()]*)\)/g, "0px"); }
      const list = d.prop === "font" ? (short.match(/(?:^|\s)(?:[\d.]+(?:[a-z]+|%)|xx?x?-small|xx?x?-large|small|medium|large|smaller|larger)(?:\s*\/\s*\S+)?\s+(.+)$/) || [])[1] || "" : v;
      // faces after the direction's own font token are only its fallback (var(--font-body), Arial, sans-serif passes);
      // another custom property's fallback is a face like any (var(--hero-face, Impact) names Impact)
      let rest = /^\s*var\(\s*--font-(?:display|body)\s*[,)]/.test(list) ? "" : list;
      for (let last = null; last !== rest; ) { last = rest; rest = rest.replace(/var\(\s*--[\w-]+\s*(?:,([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (m, fb) => fb || ""); }
      const faces = rest.split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")).filter((f) => f && !GENERIC.test(f));
      for (const face of faces) (partFaces.get(slug) || partFaces.set(slug, []).get(slug)).push({ face, w, file: u.file });
    }
    // On the canvas each frame has its own width and the window another: a rule on the window's width gives a
    // phone frame the wide layout (and a desktop frame the phone one, on a phone). The frame is the container.
    if (d.media && !windowed.has(d.media)) {
      windowed.add(d.media);
      const asks = d.media.match(/\((?:min|max)-width[^)]*\)/gi) || [];
      fail(slug, w, `"${d.media}" asks the window's width, not the frame's: on the canvas a phone frame gets the wide rule; write it as @container ${asks.join(" and ") || "(…)"}`);
    }
    if (d.prop.startsWith("--")) continue;
    if (pinsFrame(d)) fail(slug, w, pinsFrame(d));
    if (/(^|[^\w.-])(\d+\.?\d*|\.\d+)vw\b/.test(v)) fail(slug, w, `${d.prop}: ${d.value} in "${d.sel}" follows the window's width, not the frame's: use cqi`);
    if (!d.wide && !fixed) {
      if (/^(width|min-width|flex-basis)$/.test(d.prop)) { const px = +(v.match(/^(\d+(?:\.\d+)?)px\b/) || [])[1]; if (px > 390) fail(slug, w, `${d.prop}: ${px}px in "${d.sel}" is wider than a phone (390 px)`); }
      if (d.prop === "grid-template-columns") { const px = [...v.replace(/minmax\([^)]*\)/g, "").matchAll(/(\d+(?:\.\d+)?)px/g)].reduce((t, x) => t + +x[1], 0); if (px > 240) fail(slug, w, `grid columns "${d.value}" in "${d.sel}" fix ${px}px, leaving under ${390 - px}px on a phone: stack them below 40rem`); }
      if (d.prop === "white-space" && v.startsWith("nowrap") && !/sr-only|visually-hidden/.test(d.sel)) fail(slug, w, `white-space: nowrap in "${d.sel}": let it wrap`);
      if ((d.prop === "overflow-wrap" || d.prop === "word-wrap") && v.startsWith("anywhere") || d.prop === "word-break" && v.startsWith("break-all")) fail(slug, w, `${d.prop}: ${d.value} in "${d.sel}" breaks words mid-word (Cangg/u) wherever a line runs out: drop it, and give the column room or the type a smaller size`);
      if (/^overflow(-x)?$/.test(d.prop) && /(auto|scroll)/.test(v)) fail(slug, w, `${d.prop}: ${v} in "${d.sel}": use the starter's .k-cards or .k-table, not a scroller`);
    }
    if (d.prop === "font-size") { const px = +(v.match(/^(\d+(?:\.\d+)?)px\b/) || [])[1] || (+(v.match(/^(\d*\.?\d+)rem\b/) || [])[1] * 16); if (px && px < 12) fail(slug, w, `font-size ${d.value} in "${d.sel}" is under 12 px`); }
    for (const c of v.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g)) if (!NEUTRAL.test(c[0])) colours.push({ c: c[0], w });
  }
  // Display type set tighter than its own height, with too little room around it: a face the stack names but
  // the picture's renderer lacks (Rockwell on a Mac) can be taller and run into the text beside it.
  for (const s of styles) {
    const rules = new Map();
    for (const d of decls(s.body)) {
      const k = `${d.sel}\u0000${d.media}`;
      if (!rules.has(k)) rules.set(k, { sel: d.sel, ds: [] });
      rules.get(k).ds.push(d);
    }
    for (const r of rules.values()) {
      if (/::?(first-letter|first-line|before|after|marker)\b/i.test(r.sel) || /^(left|right|inline-start|inline-end)\b/i.test((r.ds.filter((d) => d.prop === "float").pop() || {}).value || "")) continue; // a drop cap floats beside its text
      const said = tight(r.ds);
      if (said) fail(slug, where(s.at + said.at), `display type in "${r.sel}" ${said.text}: a taller face the stack names, one the picture's renderer lacks, can run into the text beside it; give it a margin of a fifth of its size above and below; keep the line-height`);
    }
  }
  if (colours.length) fail(slug, colours[0].w, `colour ${colours[0].c} isn't a token${colours.length > 1 ? ` (${colours.length - 1} more: ${[...new Set(colours.slice(1).map((x) => x.c))].slice(0, 4).join(", ")})` : ""}: use the direction's variables`);
  // Scripts: each one must parse, and run a second time in the same tab, as it does after a live push.
  for (const b of blocks.filter((b) => b.kind === "script")) {
    try { new vm.Script(b.body); } catch (e) { fail(slug, where(b.bodyAt), `the script doesn't parse: ${e.message}`); continue; }
    const name = declaredTwice(b.body);
    if (name) fail(slug, where(b.bodyAt), `the script declares ${name} at its top (const, let or class): a live push runs the page's scripts again in the same tab, where that stops the whole script; put its code inside (() => { … })();`);
  }
}

// For one rule's declarations, in their order: { text, at } when it sets display type (40 px or more, at a 1280 px
// frame) under line-height 1 with less than a fifth of its size clear above or below it (margin and padding
// together, each side as the last declaration that sets it leaves it), else null.
function tight(ds) {
  let size = "", lh = "", at = 0;
  const box = { margin: ["0", "0"], padding: ["0", "0"] };
  for (const d of ds) {
    const v = d.value.replace(/\s*!important$/i, ""), side = d.prop.match(/^(margin|padding)(?:-(top|bottom|block|block-start|block-end))?$/);
    if (d.prop === "font") { const f = v.match(/(\S+)\s*\/\s*(\S+)/); size = f ? f[1] : (v.match(/\d*\.?\d+(?:px|rem|em|cqi|cqw|vw|vh|vmin|vmax)\b/i) || [""])[0]; lh = f ? f[2] : ""; at = d.at; }
    else if (d.prop === "font-size") size = v;
    else if (d.prop === "line-height") { lh = v; at = d.at; }
    else if (side) {
      const w = v.split(/\s+/), b = box[side[1]];
      if (!side[2]) box[side[1]] = [w[0], w[2] ?? w[0]];
      else if (side[2] === "block") box[side[1]] = [w[0], w[1] ?? w[0]];
      else b[/top|start/.test(side[2]) ? 0 : 1] = v;
    }
  }
  const PX = { px: 1, rem: 16, em: 16, cqi: 12.8, cqw: 12.8, vw: 14.4, vh: 9, vmin: 9, vmax: 14.4 };
  const px = Math.max(0, ...[...size.toLowerCase().matchAll(/(\d*\.?\d+)(px|rem|em|cqi|cqw|vw|vh|vmin|vmax)\b/g)].map((m) => m[1] * PX[m[2]]));
  if (px < 40 || !lh) return null;
  const n = lh.trim().toLowerCase().match(/^(\d*\.?\d+)(%|em|px)?$/);
  if (!n) return null;
  const ratio = n[2] === "%" ? n[1] / 100 : n[2] === "px" ? n[1] / px : +n[1];
  if (ratio >= 1) return null;
  const len = (v) => { const m = (v || "").trim().toLowerCase().match(/^(-?\d*\.?\d+)(em|px|rem)?$/); return !m ? 0 : m[2] === "em" ? m[1] * px : m[2] === "rem" ? m[1] * 16 : +m[1]; };
  const clear = (i) => len(box.margin[i]) + len(box.padding[i]), need = px / 5 - 0.01;
  const short = [clear(0) < need && "above", clear(1) < need && "below"].filter(Boolean);
  if (!short.length) return null;
  return { at, text: `sets line-height ${lh.trim()} with less than a fifth of its size clear ${short.join(" and ")}` };
}

// The name a script declares at its top with const, let or class, which a second run in the same window
// declares again and so stops the whole script there ("" for none). The script runs twice in one empty
// context, each time behind a first line that throws: its names are declared, and none of its code runs.
function declaredTwice(src) {
  const tab = vm.createContext({});
  for (let n = 0; n < 2; n++) {
    try { vm.runInContext(`throw 0;\n${src}`, tab); }
    catch (e) {
      if (e === 0) continue;
      const m = /Identifier '([^']+)' has already been declared/.exec(String(e && e.message));
      return m ? `"${m[1]}"` : "";
    }
  }
  return "";
}

// The brief's facts: `fact: …` shows in every direction, `not: …` in none.
// A replace run until nothing changes, so stripping tags or comments can't leave a new one behind (<scr<script>ipt>).
const stripped = (s, re, by = "") => { for (let last = null; last !== s; ) { last = s; s = s.replace(re, by); } return s; };
const norm = (s) => s.replace(/&nbsp;| /g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;|[“”]/g, '"').replace(/&#39;|&rsquo;|[‘’]/g, "'").replace(/[–—]/g, "-").replace(/\s+/g, " ").toLowerCase();
const brief = read("draw/BRIEF.md") || "";
// `app: --brand-muted #64748b on --brand-surface #f1f5f9`: a pair the product itself sets under 4.5:1, with its values. A
// screen in that product keeps it (its look is the product's), so the check reports it instead of failing it, while
// the tokens hold those very values: a changed colour is the design's, and fails as any other.
const appPairs = new Map([...brief.split("<!-- end brief -->")[0].matchAll(/^\s*[-*]?\s*app:\s*(--[a-z0-9-]+)\s+(#[0-9a-f]{3,8})\s+on\s+(--[a-z0-9-]+)\s+(#[0-9a-f]{3,8})\s*$/gim)].map((m) => [`${m[1]} ${m[3]}`, [m[2], m[4]]]));
const notes = new Set(), note = (l) => notes.add(l);
const isFile = (f) => within(f) && fs.existsSync(f) && fs.lstatSync(f).isFile();
const facts = [...brief.matchAll(/^\s*[-*]?\s*fact:\s*(.+?)\s*$/gim)].map((m) => m[1]);
const nots = [...brief.matchAll(/^\s*[-*]?\s*not:\s*(.+?)\s*$/gim)].map((m) => m[1]);
// `sample: …` names what is made up (counts, a chart's data): every direction tags it, and the bar's Sample note names it.
const samples = [...brief.split("<!-- end brief -->")[0].matchAll(/^\s*[-*]?\s*sample:\s*(.+?)\s*$/gim)].map((m) => m[1]);
// The request (`ask: …` lines): six of its words in a row on the page are the brief quoted, not designed.
// Words a `fact:` covers break a run, so facts given in the request's own order still pass.
const words = (s) => norm(s).match(/[\p{L}\p{N}]+(?:['.,][\p{L}\p{N}]+)*/gu) || [];
// The same goes for each direction's line (data-line): it says what the direction is for, to the person
// choosing, so six of its words in a row inside any direction are the design described to the product's user.
const quotes = [];
const said = (text, why) => {
  const ws = words(text), cut = ws.map(() => false);
  for (const f of facts.map(words).filter((w) => w.length))
    for (let i = 0; i + f.length <= ws.length; i++) if (f.every((w, j) => ws[i + j] === w)) f.forEach((_, j) => (cut[i + j] = true));
  for (let i = 0; i + 6 <= ws.length; i++) if (!cut.slice(i, i + 6).includes(true)) quotes.push({ q: ws.slice(i, i + 6), why });
};
for (const m of brief.matchAll(/^\s*[-*]?\s*ask:\s*(.+?)\s*$/gim)) said(m[1], "the request: the design shows a requirement, the page never states it");
for (const m of page.matchAll(/<section\b[^>]*data-ss-id="direction-[a-z0-9-]+"[^>]*>/g)) {
  const a = attrs(m[0].slice(8, -1));
  if (a["data-line"]) said(a["data-line"], `${a["data-ss-label"] || "a direction"}'s line: the page speaks to the person using the product, never about its design`);
}
const shownText = (t) => t.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*?\b(alt|title|aria-label|placeholder|value)="([^"]*)"[^>]*>/gi, " $2 ").replace(/<[^>]+>/g, " ");

const dirs = directions(page).filter((d) => !only || d.slug === only);
if (only && !dirs.length) { console.error(`check: no direction "${only}" on the page`); process.exit(2); }

// Colour pairs: each direction's tokens, read from the page and its parts (later rules win), with the
// starter's defaults for the ones it doesn't set, and every pair the kit puts text on must read: 4.5:1.
// A colour is [r, g, b, alpha], alpha from 0 to 1; null when this check can't read it.
const NAMED = { white: "#ffffff", black: "#000000", transparent: "#0000" };
function rgb(v, tok, depth = 0) {
  v = (v || "").trim().toLowerCase();
  if (depth > 8) return null;
  const ref = v.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
  if (ref) return tok[ref[1]] ? rgb(tok[ref[1]], tok, depth + 1) : ref[2] ? rgb(ref[2], tok, depth + 1) : null;
  if (NAMED[v]) v = NAMED[v];
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 5 || h.length === 7) return null;
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1);
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?)\s*)?\)$/);
  if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : Math.min(1, m[5] ? m[4] / 100 : +m[4])];
  m = v.match(/^color-mix\(\s*in\s+srgb\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*(.+?)(?:\s+[\d.]+%)?\s*\)$/);
  if (m) {
    // CSS mixes with alpha premultiplied: a see-through colour pulls the mix toward the other one.
    const a = rgb(m[1], tok, depth + 1), b = rgb(m[3], tok, depth + 1), k = +m[2] / 100;
    if (!a || !b) return null;
    const al = a[3] * k + b[3] * (1 - k);
    return al ? [0, 1, 2].map((i) => (a[i] * a[3] * k + b[i] * b[3] * (1 - k)) / al).concat(al) : [0, 0, 0, 0];
  }
  return null;
}
// `top` drawn over `under`: what the eye gets where a see-through colour lies on another.
const over = (top, under) => {
  const al = top[3] + under[3] * (1 - top[3]);
  return al ? [0, 1, 2].map((i) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / al).concat(al) : [0, 0, 0, 0];
};
const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = (c) => "#" + c.slice(0, 3).concat(c[3] < 1 ? [c[3] * 255] : []).map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
// The ratio as drawn: the ground on the page (white or black beneath, the worse, if it lets either through),
// a card or button on the ground, the text on that.
function drawnRatio(x, y, g, onGround) {
  return Math.min(...[[255, 255, 255, 1], [0, 0, 0, 1]].map((page) => {
    const ground = over(g, page), back = onGround ? ground : over(y, ground);
    return ratio(over(x, back), back);
  }));
}
const PAIRS = [["--brand-ink", "--brand-ground", "text on its ground"], ["--brand-muted", "--brand-ground", "muted text on the ground"],
  ["--brand-on-surface", "--brand-surface", "text on a card or field"], ["--brand-muted", "--brand-surface", "muted text on a card"],
  ["--brand-on-accent", "--brand-accent", "a button's label on the accent"], ["--brand-accent", "--brand-ground", "accent text and links on the ground"]];
// A rule counts for a direction when one of its selectors ends with [data-ss-id="direction-<slug>"], and for a
// device view also with [data-view-of="<its direction>"], which the direction's own rule lists beside its id.
function tokens(d, texts) {
  const tok = { "--brand-surface": "color-mix(in srgb, var(--brand-ink) 6%, var(--brand-ground))", "--brand-on-surface": "var(--brand-ink)",
    "--brand-muted": "color-mix(in srgb, var(--brand-ink) 74%, var(--brand-ground))", "--brand-on-accent": "var(--brand-ground)" };
  const mine = [`[data-ss-id="direction-${d.slug}"]`, ...(d.of ? [`[data-view-of="${d.of}"]`] : [])];
  for (const t of texts) for (const b of split(t)) {
    if (b.kind !== "style") continue;
    for (const m of b.body.replace(/\/\*[\s\S]*?\*\//g, " ").matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (!m[1].split(",").some((sel) => mine.some((x) => sel.trim().endsWith(x)))) continue;
      for (const x of m[2].matchAll(/(--brand-[\w-]+)\s*:\s*([^;]+)/g)) tok[x[1]] = x[2].trim();
    }
  }
  return tok;
}
const every = directions(page);
// A prototype's flow: every direction is a phone screen (no desktop frame, no view). Its screens are one design:
// the brief's facts and the Sample tag are asked of the flow as a whole, and no screen needs an about block.
const FLOW = every.some((d) => !d.of) && every.every((d) => !d.of && d.frame === "phone");
// The canvas numbers frames in page order, and its number keys open them: views come after the last direction,
// so the directions keep 1 to n and match the switcher's tabs.
for (const v of dirs.filter((d) => d.of)) {
  if (!every.some((d) => !d.of && d.slug === v.of)) { fail(v.slug, "work/index.html", `data-view-of="${v.of}" names no direction on the page: give the slug of the direction this view shows`); continue; }
  const before = every.filter((d) => !d.of && d.start > v.start).length;
  if (before) fail(v.slug, "work/index.html", `the view comes before ${before} direction${before === 1 ? "" : "s"}: move its section after the last direction's, so the canvas numbers the directions 1 to ${every.filter((d) => !d.of).length} and their number keys match the tabs (data-ss-x and data-ss-y still draw it under its own)`);
  const sources_ = [page, ...sources(v).map((u) => u.text)];
  if (tokens({ slug: v.of }, sources_)["--brand-ground"] && !tokens(v, sources_)["--brand-ground"])
    fail(v.slug, "tokens", `the view gets none of ${v.of}'s tokens: list [data-view-of="${v.of}"] beside [data-ss-id="direction-${v.of}"] in its rule's selector`);
}
// An object's direction says so on its section (data-object): a set size alone is no sign of one, since a web screen
// may have one too (800x600). Its views of any size are more of the same object (its flat label, its lid), so the
// brief's facts count across them together, each fact once where it belongs; and its frames wider than a phone are
// drawn for that one width, so the phone's width rules don't apply to them.
const setWidth = (f) => +((/^(\d+)x\d+$/i.exec(f || "") || [])[1] || 0);
const isObject = (d) => every.some((x) => !x.of && x.slug === (d.of || d.slug) && x.object);
// A round's version of an object (fold.js round carries the mark) has no views of its own: it is a new front for
// the same object, so its facts count with the views of its nearest ancestor that has some (tub, then calmer, then
// bold), until it has its own; the walk stops where the chain ends or comes round again.
const viewsOf = (slug) => every.filter((v) => v.of === slug);
const objectViews = (d) => {
  if (!isObject(d)) return [];
  for (let x = d, seen = new Set(); x && !seen.has(x.slug); seen.add(x.slug), x = x.version && every.find((p) => !p.of && p.slug === x.version))
    if (viewsOf(x.slug).length) return viewsOf(x.slug);
  return [];
};
const pooled = (v) => v.of && isObject(v);
for (const d of dirs) {
  const units = sources(d);
  for (const u of units) checkUnit(d.slug, u, isObject(d) && setWidth(d.frame) > 390);
  const lead = (partTokens.get(d.slug) || partFaces.get(d.slug) || []).length ? frameTokens(d.slug) : null, flat = (v) => v.replace(/[\s"']+/g, "").toLowerCase();
  const changed = lead ? (partTokens.get(d.slug) || []).filter((t) => lead[t.prop] !== undefined && flat(lead[t.prop]) !== flat(t.value)) : [];
  // A face the lead's stacks don't name is a new one (a helper's Impact): one line per part.
  const stacks = lead ? flat(`${lead["--font-display"] || ""},${lead["--font-body"] || ""}`).split(",") : null;
  const strange = stacks ? (partFaces.get(d.slug) || []).filter((f) => !stacks.includes(flat(f.face))) : [];
  for (const file of new Set(strange.map((f) => f.file))) {
    const mine = strange.filter((f) => f.file === file), names = [...new Set(mine.map((f) => f.face))];
    fail(d.slug, mine[0].w, `a part sets font-family ${names.map((n) => `"${n}"`).join(", ")}, a face the lead's tokens don't name: use var(--font-display) or var(--font-body); a new face is the lead's call, in draw/frame.html`);
  }
  for (const file of new Set(changed.map((t) => t.file))) {
    const mine = changed.filter((t) => t.file === file);
    fail(d.slug, mine[0].w, `a part sets ${mine.map((t) => `${t.prop} to ${t.value.trim().slice(0, 40)}`).join(", ")}, not the lead's ${mine.map((t) => lead[t.prop].slice(0, 40)).join(", ")}: a direction's tokens are set once, in draw/frame.html; use them with var() and take these lines out`);
  }
  const all = units.map((u) => u.text).join("\n");
  const shown = norm(shownText(d.of ? all : [all, ...objectViews(d).flatMap((v) => sources(v).map((u) => u.text))].join("\n")));
  if (!FLOW && !pooled(d)) for (const f of facts) if (!shown.includes(norm(f))) fail(d.slug, units[units.length - 1].file, `missing fact: "${f}"`);
  const tok = tokens(d, [page, ...units.map((u) => u.text)]);
  for (const [fg, bg, what] of PAIRS) {
    const x = rgb(tok[fg], tok), y = rgb(tok[bg], tok), g = rgb(tok["--brand-ground"], tok);
    if (!x || !y || !g) continue; // a colour this check can't read (oklch, a gradient): the look checks it
    const r = drawnRatio(x, y, g, bg === "--brand-ground");
    const app = appPairs.get(`${fg} ${bg}`), same = app && rgb(app[0], tok) && rgb(app[1], tok) && hex(rgb(app[0], tok)) === hex(x) && hex(rgb(app[1], tok)) === hex(y);
    if (r < 4.5 && same) note(`contrast ${r.toFixed(1)}:1 for ${what} (${fg} ${hex(x)} on ${bg} ${hex(y)}) in ${d.slug}: the app's own pair (the brief's app: line), kept as the app has it; say so in your reply`);
    else if (r < 4.5) fail(d.slug, "tokens", `contrast ${r.toFixed(1)}:1 for ${what} (${fg} ${hex(x)} on ${bg} ${hex(y)}): 4.5 needed; change the token in the direction's rule${isFile("draw/DESIGN.md") ? `, or, when these are the app's own values, add the brief line app: ${fg} ${hex(x)} on ${bg} ${hex(y)}` : ""}`);
  }
  // A heading said twice in one direction (a band's heading again as the closing one): the second adds nothing.
  const heads = new Map();
  for (const u of units) for (const h of u.text.matchAll(/<(h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = norm(stripped(h[2], /<[^>]+>/g, " ")).trim(), at = `${u.file}:${u.base + lineAt(u.text, h.index)}`;
    if (t.length < 12) continue;
    if (heads.has(t)) fail(d.slug, at, `the heading "${stripped(h[2], /<[^>]+>/g).trim().slice(0, 60)}" is said twice (also ${heads.get(t)}): give this one its own words, or drop it`);
    else heads.set(t, at);
  }
  if (/<img\b[^>]*\ssrc="assets\//.test(all) && ![...all.matchAll(/class="[^"]*\bk-sample\b[^"]*"[^>]*>([^<]*)/g)].some((x) => /generated/i.test(x[1]))) fail(d.slug, units[units.length - 1].file, `an image made for it has no mark: put <span class="k-sample">Generated photograph</span> (or illustration) beside it`);
  if (samples.length && !d.of && !FLOW && !/\bclass="[^"]*\bk-sample\b/.test(all)) fail(d.slug, units[units.length - 1].file, `no Sample tag: put <span class="k-sample">Sample</span> beside what the brief's sample: lines name`);
  for (const f of nots) if (shown.includes(norm(f))) fail(d.slug, (units.find((u) => norm(u.text.replace(/<[^>]+>/g, " ")).includes(norm(f))) || units[0]).file, `shows "${f}", which the brief says no direction may`);
  const told = new Set();
  for (const u of units) {
    const text = ` ${words(shownText(u.text)).join(" ")} `;
    for (const { q, why } of quotes) {
      if (told.has(why) || !text.includes(` ${q.join(" ")} `)) continue;
      told.add(why);
      const at = u.text.replace(/^<section\b[^>]*>/, (t) => " ".repeat(t.length)).search(new RegExp(q.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(?:[^\\p{L}\\p{N}]|<[^>]*>|&[a-z#0-9]+;)+"), "iu"));
      fail(d.slug, at < 0 ? u.file : `${u.file}:${u.base + lineAt(u.text, at)}`, `quotes ${why.replace(":", ` ("${q.join(" ")}"):`)}`);
    }
  }
}
// Each direction's about block, once the page has them (the starter's do): <aside class="about" data-about-of="<slug>">
// on the canvas above its direction, with what it is for and how to try it (2 or 3 sentences), its spec row (Type,
// Colour, Density, Modes) and a caption for each of its frames (the direction, then its views) saying what it shows and
// its size. It is read from its parts (draw/<slug>-about/), else from the page. Its words are for the person choosing,
// so they never quote the request either.
const ABOUT_LIFT = 680, SIZES = { desktop: [1280, 800], tablet: [820, 1180], phone: [390, 844] };
// A page from a starter with them has the about script (window.ssAbout), which stays when every block is taken out.
const aboutTags = [...page.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, (c) => c.replace(/[^\n]/g, " ")).matchAll(/<aside\b[^>]*\sdata-about-of="[^"]*"[^>]*>/g)];
const aboutPage = aboutTags.length > 0 || /window\.ssAbout\s*=/.test(page);
// Each about block is the part <slug>-about, so no direction's slug may be another's and -about.
if (aboutPage) for (const d of dirs) if (dirs.some((o) => d.slug === `${o.slug}-about`))
  fail(d.slug, "work/index.html", `its slug is ${d.slug.replace(/-about$/, "")}'s about block's part name: give it another slug`);
// The flow as a whole: each fact on some screen, and the Sample tag on one (a helper's check of one screen skips it).
if (FLOW && !only) {
  const screens = every.map((d) => ({ d, units: sources(d) })), last = screens[screens.length - 1];
  const shownAll = norm(shownText(screens.flatMap((x) => x.units.map((u) => u.text)).join("\n")));
  for (const f of facts) if (!shownAll.includes(norm(f))) fail("flow", last.units[last.units.length - 1].file, `missing fact: "${f}": no screen shows it`);
  if (samples.length && !screens.some((x) => x.units.some((u) => /\bclass="[^"]*\bk-sample\b/.test(u.text)))) fail("flow", last.units[last.units.length - 1].file, `no Sample tag on any screen: put <span class="k-sample">Sample</span> beside what the brief's sample: lines name`);
}
if (aboutPage && !FLOW) for (const d of dirs.filter((x) => !x.of)) {
  const open = page.slice(d.start, page.indexOf(">", d.start) + 1), a = attrs(open.slice(8, -1));
  const tag = aboutTags.find((m) => attrs(m[0].slice(6, -1))["data-about-of"] === d.slug);
  const fix = `write its about block, draw/${d.slug}-about/01.html: a <p class="about-intro">, a <dl class="about-spec"> and an <ol class="about-frames"> (references/directions.md, About blocks)`;
  if (!tag) { fail(d.slug, "work/index.html", `no about block: add <aside class="about no-print" data-about-of="${d.slug}" data-ss-id="${d.slug}-about"> at the start of the canvas area, then ${fix.replace("write its about block, ", "")}`); continue; }
  const t = attrs(tag[0].slice(6, -1)), where = `work/index.html:${lineAt(page, tag.index)}`;
  const x = +a["data-ss-x"], y = +a["data-ss-y"], w = (SIZES[a["data-ss-frame"]] || (/^(\d+)x\d+$/i.exec(a["data-ss-frame"] || "") || [, NaN]).slice(1).map(Number))[0];
  // A block a save fitted to its words carries its height, and stands that plus 120 px above its direction.
  const own = (/(?:^|;)\s*height:\s*([\d.]+)px/.exec(t.style || "") || [])[1], lift = own ? +own + 120 : ABOUT_LIFT;
  if (isFinite(x) && isFinite(y) && (+t["data-ss-x"] !== x || +t["data-ss-y"] !== y - lift))
    fail(d.slug, where, `its about block stands apart from it: give it data-ss-x="${x}" data-ss-y="${y - lift}", ${lift} px above its direction`);
  if (isFinite(w) && !new RegExp(`(^|;)\\s*width:\\s*${w}px`).test(t.style || "")) fail(d.slug, where, `its about block is not as wide as its frame: give it style="width:${w}px"`);
  const dir = `draw/${d.slug}-about`, files = htmlIn(dir);
  const units = files.length ? files.map((f) => ({ file: path.join(dir, f), text: read(path.join(dir, f)) || "" }))
    : [{ file: where, text: page.slice(tag.index, page.indexOf("</aside>", tag.index)) }];
  const text = units.map((u) => u.text).join("\n"), file = units[units.length - 1].file;
  if (new RegExp(`data-ss-id="${d.slug}-about-drawing"|once it is drawn`).test(text)) { fail(d.slug, file, `its about block still says it is being drawn: ${fix}`); continue; }
  const shown = (h) => norm(shownText(h || "")).replace(/\s+/g, " ").trim();
  const intro = (text.match(/<p\b[^>]*class="[^"]*\babout-intro\b[^"]*"[^>]*>([\s\S]*?)<\/p>/) || [])[1];
  const said_ = shown(intro), sentences = said_.split(/(?<=[.!?])\s+(?=\S)/).filter((x) => words(x).length), n = words(said_).length;
  if (!intro) fail(d.slug, file, `its about block has no intro: a <p class="about-intro" data-ss-id="${d.slug}-about-intro"> of 2 or 3 sentences, what it is for and how to try it`);
  else if (sentences.length < 2 || sentences.length > 3 || n > 60) fail(d.slug, file, `its about intro is ${sentences.length} sentence${sentences.length === 1 ? "" : "s"} and ${n} words: 2 or 3 sentences, at most 60 words, what it is for and how to try it`);
  const spec = (text.match(/<dl\b[^>]*class="[^"]*\babout-spec\b[^"]*"[^>]*>([\s\S]*?)<\/dl>/) || [])[1] || "";
  const terms = new Map([...spec.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [shown(m[1]).toLowerCase().replace("color", "colour"), shown(m[2])]));
  const missing = ["Type", "Colour", "Density", "Modes"].filter((k) => !terms.get(k.toLowerCase()));
  if (missing.length) fail(d.slug, file, `its about spec row lacks ${missing.join(", ")}: a <dl class="about-spec" data-ss-id="${d.slug}-about-spec"> with a <div><dt>…</dt><dd>…</dd></div> for each of Type, Colour, Density and Modes`);
  const frames = [d, ...every.filter((v) => v.of === d.slug)];
  // Captions count only in the block's caption list (ol.about-frames), one <li> a frame.
  const list = (text.match(/<ol\b[^>]*class="[^"]*\babout-frames\b[^"]*"[^>]*>([\s\S]*?)<\/ol>/) || [])[1] || "";
  const caps = new Map([...list.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g)].map((m) => [attrs(m[1])["data-frame"], shown(m[2])]).filter(([k]) => k));
  for (const f of frames) {
    const fo = attrs(page.slice(f.start + 8, page.indexOf(">", f.start))), kind = fo["data-ss-frame"] || "desktop";
    const size = SIZES[kind] || (/^(\d+)x(\d+)$/i.exec(kind) || []).slice(1).map(Number);
    const cap = caps.get(`direction-${f.slug}`);
    const named = size.length === 2 && cap && new RegExp(`${size[0]}\\s*[×x]\\s*${size[1]}`).test(cap) && (!SIZES[kind] || new RegExp(`\\b${kind}\\b`, "i").test(cap));
    if (!cap) fail(d.slug, file, `no caption for the frame direction-${f.slug}: an <li data-frame="direction-${f.slug}"> in its about block's <ol class="about-frames">, what it shows and its size (${SIZES[kind] ? kind[0].toUpperCase() + kind.slice(1) + " " : ""}${size.join(" × ")})`);
    else if (!named) fail(d.slug, file, `the caption for direction-${f.slug} doesn't give its size: say ${SIZES[kind] ? kind[0].toUpperCase() + kind.slice(1) + " " : ""}${size.join(" × ")}, then what it shows`);
    else if (words(cap.replace(new RegExp(`${size[0]}\\s*[×x]\\s*${size[1]}`), "")).length < 5) fail(d.slug, file, `the caption for direction-${f.slug} says too little: its name or state, its size, and what the frame shows`);
  }
  for (const k of caps.keys()) if (!frames.some((f) => `direction-${f.slug}` === k)) fail(d.slug, file, `a caption names ${k}, which is not one of this direction's frames`);
  const flat = ` ${words(shownText(text)).join(" ")} `;
  for (const { q, why } of quotes) if (why.startsWith("the request") && flat.includes(` ${q.join(" ")} `)) { fail(d.slug, file, `its about block quotes the request ("${q.join(" ")}"): say what the direction does in your own words`); break; }
}

// The same rule in the page's own styles (the head, or between directions), where a direction's checks don't look.
for (const b of split(page)) if (b.kind === "style" && !every.some((d) => b.start >= d.start && b.start < d.end))
  for (const d of decls(b.body)) if (pinsFrame(d)) fail("page", `work/index.html:${lineAt(page, b.bodyAt + d.at)}`, pinsFrame(d));
if (!only && page.length > 200000) fail("page", "work/index.html", `the page is ${Math.round(page.length / 1000)} KB: over 200 KB is slow on a phone`);

// The Decisions log is the record, read from the source and never shown. The canvas draws any block outside a
// direction as a frame of its own, at the top left of the first frame when it has no place, so the log is
// pinned off the canvas (data-ss-canvas="pin") and kept out of sight (style="display:none"). The tag is read as
// the browser reads it: spaces around "=", any quotes, a ">" inside a quoted value, and the display that wins
// (an !important one, else the last).
const shownDisplay = (style) => {
  let won = "", important = false;
  for (const d of style.replace(/\/\*[\s\S]*?\*\//g, " ").split(";")) {
    const k = d.indexOf(":");
    if (k < 0 || d.slice(0, k).trim().toLowerCase() !== "display") continue;
    const v = d.slice(k + 1).trim().toLowerCase(), imp = /!\s*important$/.test(v);
    if (imp || !important) { won = v.replace(/\s*!\s*important$/, ""); important = imp; }
  }
  return won;
};
if (!only) {
  const bare = page.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
  for (const m of bare.matchAll(/<[a-z][a-z0-9-]*((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const a = attrs(m[1]);
    if ((a["data-ss-id"] || "").trim().toLowerCase() !== "decisions") continue;
    if (a["data-ss-canvas"] !== "pin" || shownDisplay(a.style || "") !== "none")
      fail("page", `work/index.html:${lineAt(page, m.index)}`, 'the Decisions log would show in the design: open it as <details class="no-print" data-ss-id="decisions" data-ss-canvas="pin" style="display:none">');
  }
}

// The canvas is one block of the page, <div data-ss-canvas-area>, and only what is inside it is on the canvas: a
// direction, view or version outside it shows as a plain block under the canvas. (A page with the old whole-page
// <meta name="ss-canvas"> gets the area on its next save, so that is not a failure.)
if (!only) {
  const flat = page.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, (c) => c.replace(/[^\n]/g, " "));
  const open = /<div\b[^>]*\sdata-ss-canvas-area(?=[\s=>])[^>]*>/i.exec(flat);
  let end = -1;
  if (open) {
    const tags = /<(\/?)div\b[^>]*>/gi;
    tags.lastIndex = open.index + open[0].length;
    for (let depth = 1, t; (t = tags.exec(flat)); ) if (!(depth += t[1] ? -1 : 1)) { end = t.index; break; }
    if (end < 0) fail("page", `work/index.html:${lineAt(page, open.index)}`, "the canvas area's <div data-ss-canvas-area> is never closed: close it after the last direction");
  }
  if (open && end >= 0) for (const m of flat.matchAll(/<section\b[^>]*class="[^"]*\bdirection\b[^"]*"[^>]*>/g))
    if (m.index < open.index || m.index > end)
      fail("page", `work/index.html:${lineAt(page, m.index)}`, `${(m[0].match(/data-ss-id="([^"]*)"/) || [])[1] || "a direction"} is outside the canvas area: move it inside <div data-ss-canvas-area>, after the last direction`);
  if (open && end >= 0) for (const m of flat.matchAll(/<aside\b[^>]*\sdata-about-of="([^"]*)"[^>]*>/g))
    if (m.index < open.index || m.index > end)
      fail(m[1] || "page", `work/index.html:${lineAt(page, m.index)}`, `its about block is outside the canvas area, where it doesn't show: move it to the start of <div data-ss-canvas-area>`);
}

// Controls: the inputs in the page's .tweaks pane, its Prototype bar. At most 8, each named by its
// label's first words, each a token the page sets and uses. A switch or choice needs a rule for every value past
// 0, or that value changes nothing.
if (!only) {
  const pane = (page.match(/<details\b[^>]*\bclass="[^"]*\btweaks\b[^"]*"[^>]*>[\s\S]*?<\/details>/) || [""])[0];
  const css = [page, ...dirs.flatMap((d) => sources(d).map((u) => u.text))].join("\n").replace(/<!--[\s\S]*?-->/g, "");
  const at = (tag, a) => (tag.match(new RegExp(`\\b${a}="([^"]*)"`)) || [])[1];
  const inputs = [...pane.matchAll(/(<label\b[^>]*>)?\s*([^<]*?)\s*<input\b([^>]*)>/g)].filter((m) => /\bdata-var=/.test(m[3]));
  const said = (m, msg) => fail("controls", "work/index.html", `${at(m[3], "data-var") || "a control"}: ${msg}`);
  if (inputs.length > 8) fail("controls", "work/index.html", `${inputs.length} states: 8 at most`);
  const note = norm(shownText((pane.match(/<p\b[^>]*\bclass="[^"]*\bsample-note\b[^"]*"[^>]*>[\s\S]*?<\/p>/) || [""])[0]));
  for (const f of samples) if (!note.includes(norm(f))) fail("controls", "work/index.html", `the bar's <p class="sample-note"> doesn't name "${f}" (a sample: line)`);
  const vars = new Set();
  for (const m of inputs) {
    const v = at(m[3], "data-var"), type = at(m[3], "type"), kind = at(m[3], "data-kind"), n = (a) => Number(at(m[3], a));
    if (!/^--[a-z0-9-]{1,40}$/.test(v || "") || vars.has(v)) { said(m, "data-var must be a token name of its own, like --hero"); continue; }
    vars.add(v);
    if (!m[1] || !m[2]) said(m, "write it as <label>Its name <input …></label>: Tweaks shows that name");
    let values = 0; // a well-formed switch or choice: its values past 0, each to be styled (3 at most)
    if (type === "color") { /* a colour has no more to it */ }
    else if (type !== "range") said(m, `type="${type}": a control is type="color" or type="range"`);
    else if (kind === "switch") { if (n("min") !== 0 || n("max") !== 1 || n("step") !== 1) said(m, 'a switch is min="0" max="1" step="1"'); else values = 1; }
    else if (kind === "choice") {
      const o = (at(m[3], "data-options") || "").split("|");
      if (o.length < 2 || o.length > 4 || o.some((x) => !x.trim() || x.length > 14)) said(m, 'a choice has 2 to 4 options of at most 14 characters, in data-options="A|B|C"');
      else if (n("min") !== 0 || n("max") !== o.length - 1 || n("step") !== 1) said(m, `a choice of ${o.length} is min="0" max="${o.length - 1}" step="1"`);
      else if (at(m[3], "data-swatches") !== undefined && (at(m[3], "data-swatches").split("|").length !== o.length || at(m[3], "data-swatches").split("|").some((c) => !c.trim()))) said(m, `data-swatches gives each of the ${o.length} options its colour, in order: "#f8f7f4|#ffffff"`);
      else if (at(m[3], "data-swatches") === undefined && /\b(background|ground|colou?rs?|accent|tint|palette|bg)\b/i.test(`${m[2]} ${v.slice(2).replace(/-/g, " ")}`)) said(m, `a choice of colours shows them as a palette: data-swatches="#f8f7f4|#ffffff" gives each of the ${o.length} options its colour, in order`);
      else values = o.length - 1;
    } else if (kind) said(m, `data-kind="${kind}": a control's kind is switch or choice`);
    else if (!(n("max") > n("min")) || !(n("step") > 0) || !["", "px", "rem", "em", "%"].includes(at(m[3], "data-unit") || "")) said(m, "a slider needs min below max, a step above 0, and data-unit px, rem, em, % or none");
    const esc = v.replace(/-/g, "\\-");
    if (!new RegExp(`${esc}\\s*:`).test(css)) said(m, "nothing sets it: give each direction its own value on its section");
    if (kind === "switch" || kind === "choice") {
      // Every value but the one a direction opens on needs a rule; which one that is may differ by direction.
      const bare = [];
      for (let k = 0; k <= values; k++) if (!new RegExp(`\\[data-${v.slice(2)}=["']?${k}["']?\\]`).test(css)) bare.push(k);
      // A script that reads the state draws each value itself (a prototype's screens, built by ssDraw).
      const name = v.slice(2), camel = name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      const drawn = new RegExp(`dataset\\.${camel}\\b|dataset\\[["']${camel}["']\\]|data-${name}["'\\]]|getPropertyValue\\(\\s*["']${esc}["']`).test(split(css).filter((b) => b.kind === "script").map((b) => b.body).join("\n"));
      if (values && bare.length > 1 && !drawn) said(m, `nothing is styled for ${bare.map((k) => `[data-${v.slice(2)}="${k}"]`).join(" or ")}: style every value but the one each direction opens on, or those values change nothing`);
    } else if (!new RegExp(`var\\(\\s*${esc}\\s*[,)]`).test(css)) said(m, "nothing uses it, so it changes nothing");
  }
}

// An image over 1 MB is saved, but a read (every revision) can't bring it back, so the next save fails.
if (isDir("work/assets")) for (const e of fs.readdirSync("work/assets", { withFileTypes: true })) {
  const size = e.isFile() ? fs.statSync(`work/assets/${e.name}`).size : 0;
  if (size > 1 << 20) fail("page", `work/assets/${e.name}`, `${Math.round(size / 1024)} KB: a revision's read can't bring back a file over 1 MB; add the image with fold.js image, which makes it smaller`);
}
for (const l of notes) console.log(`note: ${l}`);
if (!fails.length) {
  const n = dirs.filter((d) => !d.of).length, v = dirs.length - n;
  console.log(`all pass: ${FLOW ? `a flow of ${n} screen${n === 1 ? "" : "s"}` : `${n} direction${n === 1 ? "" : "s"}`}${v ? `, ${v} view${v === 1 ? "" : "s"}` : ""}, ${facts.length} facts, ${nots.length} not-lines, ${seen.size} anchors`);
  process.exit(0);
}
const groups = new Map();
for (const f of fails) { const k = f.dir + "\u0000" + f.msg.replace(/also [^)]*/, ""); if (groups.has(k)) groups.get(k).n++; else groups.set(k, { ...f, n: 1 }); }
const lines = [...groups.values()];
for (const f of lines.slice(0, 40)) console.log(`${f.dir}  ${f.where}  ${f.msg}${f.n > 1 ? ` (${f.n} times, first shown)` : ""}`);
if (lines.length > 40) console.log(`… and ${lines.length - 40} more`);
const by = {};
for (const f of fails) by[f.dir] = (by[f.dir] || 0) + 1;
console.log(`${fails.length} to fix (${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(", ")})`);
process.exit(1);
