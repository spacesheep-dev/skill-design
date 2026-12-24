// check.js on a folder made here: no network, no space. Run with `node --test test/check.test.js`.
// A live push that changes a script runs the page's scripts again in the same tab. A name a script declares
// at its top with const, let or class is then declared twice, and the browser skips that whole script.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const CHECK = path.join(__dirname, "..", "design", "assets", "check.js");
const BASE = fs.readFileSync(path.join(__dirname, "..", "design", "assets", "base.html"), "utf8");
const SAID = "at its top (const, let or class)";

// check.js's lines about scripts a second run would stop, for direction "first" with one part holding these
// scripts. A script whose code ran would hang check.js (see the loop below), so a timeout fails the test.
function secondRun(...scripts) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"));
    fs.mkdirSync(path.join(folder, "draw", "first"), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE);
    fs.writeFileSync(path.join(folder, "draw", "first", "01.html"),
      "<!-- status: First: script -->\n" + scripts.map((s) => `<script>\n${s}\n</script>`).join("\n"));
    const r = spawnSync(process.execPath, [CHECK, "-C", folder, "first"], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
    return r.stdout.split("\n").filter((l) => l.includes(SAID));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

test("a script that declares a name at its top with const, let or class is flagged, with the name", () => {
  for (const [src, name] of [["const rows = [];", "rows"], ["let open = false;", "open"], ["class Row {}", "Row"]]) {
    const lines = secondRun(src);
    assert.equal(lines.length, 1, `${src}: ${lines.join(" | ") || "not flagged"}`);
    assert.match(lines[0], new RegExp(`declares "${name}" ${SAID.replace(/[()]/g, "\\$&")}`));
    assert.match(lines[0], /draw\/first\/01\.html:\d+/);
  }
});

test("names inside a function, an arrow or a block pass, and so do top-level functions and var", () => {
  assert.deepEqual(secondRun(
    "(() => { const rows = []; let n = 0; class Row {} })();",
    "{ const a = 1; let b = 2; }",
    "function draw() { const c = 3; } var v = 1; if (window.x) { const y = 1; }",
    "ssDraw(() => { const list = document.querySelector('ul'); });",
  ), []);
});

test("none of a script's code runs: an endless loop before its const doesn't hang the check", () => {
  const lines = secondRun("while (true) {}\nconst z = 1;");
  assert.equal(lines.length, 1);
  assert.match(lines[0], /declares "z"/);
});

test("every script in the starter runs a second time in the same tab", () => {
  const scripts = [...BASE.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  assert.ok(scripts.length >= 2, "the starter's scripts weren't found");
  assert.deepEqual(secondRun(...scripts), []);
});

test("the starter's controls as v1.2.4 had them are flagged: this is the script that left the tabs bar empty", () => {
  const lines = secondRun("const ssControls = () => [...document.querySelectorAll('.tweaks input[data-var]')].slice(0, 6);\nconst ssStep = (i) => i.dataset.kind === 'switch';");
  assert.equal(lines.length, 1); // one line per script: the second run stops at its first name
  assert.match(lines[0], /declares "ssControls"/);
});

// check.js's lines about ids off direction "first"'s slug, for one part holding these blocks.
function offSlug(html) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"));
    fs.mkdirSync(path.join(folder, "draw", "first"), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE);
    fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), `<!-- status: First: list -->\n${html}`);
    const r = spawnSync(process.execPath, [CHECK, "-C", folder, "first"], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
    return r.stdout.split("\n").filter((l) => l.includes("doesn't start with"));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

test("ids Spacesheep adds on save (auto-<tag>-<hash>) pass in a direction, and other ids off its slug still fail", () => {
  assert.deepEqual(offSlug('<ul data-ss-id="first-list"><li data-ss-id="auto-li-1rcmmd">Shoyu</li><li data-ss-id="auto-li-1rcmmd-2">Shoyu</li><p data-ss-id="auto-p-0a9zx3">Open late</p></ul>'), []);
  for (const id of ["night-list", "auto-li", "auto-li-1rcmm", "auto-li-1rcmmdx", "auto-LI-1rcmmd", "first"]) {
    const lines = offSlug(`<div data-ss-id="${id}">x</div>`);
    assert.equal(lines.length, 1, `${id}: ${lines.join(" | ") || "not flagged"}`);
  }
});

// check.js's lines about tight display type, for one part of direction "first" holding this CSS.
function tightType(css) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"));
    fs.mkdirSync(path.join(folder, "draw", "first"), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE);
    fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), `<!-- status: First: date -->\n<style>\n${css}\n</style>\n<h1 class="first-name" data-ss-id="first-name">Street party</h1><p class="first-date" data-ss-id="first-date">18</p>`);
    const r = spawnSync(process.execPath, [CHECK, "-C", folder, "first"], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
    return r.stdout.split("\n").filter((l) => l.includes("display type"));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

test("display type under line-height 1 without a fifth of its size clear is flagged, whatever font draws it", () => {
  for (const css of [
    ".first-date { font-size: 30cqi; line-height: .9; margin: 8px 0; }", // the poster run's date: it rose into its heading in Rockwell
    ".first-date { font: 900 120px/0.85 Rockwell, serif; margin: 0; }",
    ".first-date { font-size: 6rem; line-height: 90%; margin-top: .3em; }", // clear above, not below
    ".first-date { font-size: 120px; line-height: .9; margin: -.2em 0; padding: .2em 0; }", // the margin takes the room back
    ".first-date { font-size: 120px; line-height: .9; margin-top: .2em; margin-bottom: .2em; margin: 0; }", // the last one wins
  ]) {
    const lines = tightType(css);
    assert.equal(lines.length, 1, `${css}: ${lines.join(" | ") || "not flagged"}`);
    assert.match(lines[0], /draw\/first\/01\.html:\d+/);
    assert.match(lines[0], /give it a margin of a fifth of its size above and below; keep the line-height$/); // room, never looser type
  }
  for (const css of [
    ".first-date { font-size: 30cqi; line-height: .9; margin: .2em 0; }",
    ".first-date { font-size: 30cqi; line-height: .9; margin-block: 0; padding-block: .25em; }",
    ".first-date { font-size: 120px; line-height: .9; margin: .1em 0; padding: .1em 0; }", // margin and padding together
    ".first-date { line-height: .9; font: 900 120px Rockwell, serif; margin: 0; }", // the font shorthand sets line-height back to normal
    ".first-date { font-size: 30cqi; line-height: 1; margin: 0; }",
    ".first-date { font-size: 18px; line-height: .9; margin: 0; }", // not display type
    ".first-date::first-letter { font-size: 5em; line-height: .8; }", // a drop cap
    ".first-date span { float: left; font-size: 96px; line-height: .8; }",
  ]) assert.deepEqual(tightType(css), [], css);
});

// check.js's lines about the Decisions log, for the starter with this log before </body>.
function decisions(log) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"));
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE.replace("</body>", `${log}\n</body>`));
    const r = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
    return r.stdout.split("\n").filter((l) => l.includes("Decisions log"));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

test("a Decisions log the canvas would draw over the first frame is flagged, with its line", () => {
  for (const log of [
    '<details class="no-print" data-ss-id="decisions"><summary>Decisions</summary><p>15 Nov, v4: picked Big Eighteen</p></details>',
    '<details class="no-print" data-ss-id="decisions" style="display:none"><summary>Decisions</summary></details>',
    '<details class="no-print" data-ss-id="decisions" data-ss-canvas="pin"><summary>Decisions</summary></details>',
    // read as the browser reads the tag: spaces around "=", the display that wins, a ">" in a quoted value
    '<details data-ss-id = "decisions"><summary>Decisions</summary></details>',
    '<details data-ss-id="decisions" data-ss-canvas="pin" style="display:none;display:block"><summary>Decisions</summary></details>',
    '<details data-ss-id="decisions" data-ss-canvas="pin" style="display:block !important; display:none"><summary>Decisions</summary></details>',
    '<details title="a > b" data-ss-id=decisions data-ss-canvas=pin><summary>Decisions</summary></details>',
    '<details data-ss-id="decisions" data-ss-canvas="PIN" style="display:none"><summary>Decisions</summary></details>', // the canvas matches "pin" exactly
  ]) {
    const lines = decisions(log);
    assert.equal(lines.length, 1, `${log}: ${lines.join(" | ") || "not flagged"}`);
    assert.match(lines[0], /work\/index\.html:\d+/);
  }
});

test("a Decisions log pinned off the canvas and out of sight passes, and so does a page without one", () => {
  assert.deepEqual(decisions('<details class="no-print" data-ss-id="decisions" data-ss-canvas="pin" style="display:none"><summary>Decisions</summary><p>15 Nov, v4: picked Big Eighteen</p></details>'), []);
  assert.deepEqual(decisions(""), []);
  for (const log of [
    '<details class="no-print" data-ss-id = "decisions" data-ss-canvas = \'pin\' style = "display: block; display : none"><summary>Decisions</summary></details>',
    '<details data-ss-id=decisions data-ss-canvas=pin style="display:none !important; display:block"><summary>Decisions</summary></details>',
  ]) assert.deepEqual(decisions(log), [], log);
});

test("the starter's switcher writes the address only when a tab or a card's pill is clicked (or, on the canvas, a number key pressed, or a chat button asks for a direction), never on its own at load", () => {
  const src = BASE, keys = 1, clicks = 2, chat = 1;
  const writes = src.split("\n").filter((l) => /history\.(replaceState|pushState)|location\.hash\s*=/.test(l));
  assert.equal(writes.length, clicks + keys + chat, writes.join(" | "));
  // Each write is inside the listener of a person's click or key, or of the chat button they tapped (show-direction):
  // the nearest listener before it.
  const by = writes.map((w) => { const at = src.indexOf(w) + w.search(/history|location/), from = Math.max(src.lastIndexOf("addEventListener(", at), src.lastIndexOf("ss.on(", at)); return src.slice(from, from + 26); });
  assert.equal(by.filter((x) => x.startsWith("addEventListener('click'")).length, clicks, by.join(" | "));
  assert.equal(by.filter((x) => x.startsWith("addEventListener('keydown'")).length, keys, by.join(" | "));
  assert.equal(by.filter((x) => x.startsWith("ss.on('chat-action'")).length, chat, by.join(" | "));
});

// A device view: its own frame after its direction, data-view-of naming it, built for its own width.
function withView({ of = "first", css = "", tokens = true, place = "third" } = {}) {
  const view = `\n<section class="direction" data-view-of="${of}" data-ss-frame="phone" data-ss-section data-ss-id="direction-first-phone" data-ss-thing="direction/first/phone" data-ss-label="First · Phone" data-ss-x="0" data-ss-y="896">
  <style>${css}</style>
  <div class="first-phone-top" data-ss-id="first-phone-top"><h2>First</h2><p>On a phone.</p></div>
</section>`;
  const at = BASE.indexOf("</section>", BASE.indexOf(`data-ss-id="direction-${place}" data-ss-thing`)) + "</section>".length;
  let page = BASE.slice(0, at) + view + BASE.slice(at);
  if (tokens) page = page.replace('[data-ss-id="direction-first"]  {', '[data-ss-id="direction-first"], [data-view-of="first"] {');
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"));
    fs.writeFileSync(path.join(folder, "work", "index.html"), page);
    const r = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
    // The starter's about blocks are still placeholders here: their lines are the about test's, below.
    return r.stdout.trim().split("\n").filter((l) => !/^all pass: 3 directions, 1 view,|to fix/.test(l) && !/\babout (block|intro|spec)\b|\bcaption\b/.test(l));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

test("a phone view that takes its direction's tokens and asks its frame's width passes", () => {
  assert.deepEqual(withView({ css: "@container (min-width: 48rem) { .first-phone-top { padding: 2rem; } } .first-phone-top h2 { font-size: clamp(2rem, 6cqi, 3rem); }" }), []);
});

test("a view without its direction's tokens, or of no direction on the page, is flagged", () => {
  const bare = withView({ tokens: false });
  assert.equal(bare.length, 1, bare.join(" | "));
  assert.match(bare[0], /^first-phone .*list \[data-view-of="first"\] beside \[data-ss-id="direction-first"\]/);
  const lost = withView({ of: "fourth" });
  assert.equal(lost.length, 1, lost.join(" | "));
  assert.match(lost[0], /data-view-of="fourth" names no direction on the page/);
});

test("a view before a direction is flagged: the canvas would number it among the directions", () => {
  const early = withView({ place: "first" });
  assert.equal(early.length, 1, early.join(" | "));
  assert.match(early[0], /^first-phone .*the view comes before 2 directions: move its section after the last direction's, so the canvas numbers the directions 1 to 3/);
});

test("the starter's switcher steps a direction's number key through its views on the canvas, and runs without tabs", () => {
  // A direction with no views is the canvas's to open, unless the key comes from a tab in the bar, outside the area.
  assert.match(BASE, /const d = all\(\)\[\+k - 1\], set = d \? \[d, \.\.\.viewsOf\(d\)\] : \[\], bar = [^\n]*\n      if \(!set\.length \|\| \(set\.length < 2 && !bar\)\) return;/);
  assert.doesNotMatch(BASE, /if \(!tabsNow\(\)\) return;/);
});

// The switcher's script run in a stand-in page: which listeners it adds to the window and the document.
function switcherListeners(already) {
  const vm = require("vm");
  const src = BASE.slice(BASE.indexOf("/* switcher: start */\n(() => {"), BASE.indexOf("/* switcher: end */\n/* controls"));
  const added = [], el = () => ({ children: [], replaceChildren() {}, setAttribute() {}, classList: { toggle() {} }, dataset: {} });
  const tabs = el(), document = { querySelector: (s) => (s === ".switcher-tabs" ? tabs : null), querySelectorAll: () => [], addEventListener: (n) => added.push("document " + n) };
  const win = { ...already, document, location: { hash: "" }, history: { replaceState() {} }, matchMedia: () => ({ matches: false }), CSS: { escape: (s) => s },
    MutationObserver: class { observe() {} takeRecords() {} }, HashChangeEvent: class {}, addEventListener: (n) => added.push("window " + n), dispatchEvent() {} };
  win.window = win;
  vm.runInNewContext(src, win);
  assert.equal(typeof win.ssFrame, "function", "each run leaves its frame() for the zoom's listener");
  return added.sort();
}

test("the frame's listeners go in on a page an older starter set up, whose tab already has the number keys", () => {
  const menu = ["document click", "document keydown"], exp = ["document click", "document keydown", "document ss:pdf-result", "window message"];
  const pager = ["document click", "document input", "document keydown", "document scroll", "window resize"]; // the frame pager's menu, over 3 frames
  const hops = ["document keydown"]; // h j k l, through the pager
  const put = (l) => [...l, ...menu, ...exp, ...pager, ...hops].sort();
  const fresh = switcherListeners({});
  assert.deepEqual(fresh, put(["document click", "document ss:canvas", "window hashchange", "window keydown", "window keydown"]));
  // An older starter's tab: its number-key listener is in, so only the frame's are added on the push.
  assert.deepEqual(switcherListeners({ ssViewKeys: true }), put(["document click", "document ss:canvas", "window hashchange", "window keydown"]));
  // A tab whose frame listened to the canvas before ssFrameHeard: the canvas's listener that calls the newest frame() goes in.
  assert.deepEqual(switcherListeners({ ssViewKeys: true, ssFrameKeys: true }), put(["document click", "document ss:canvas", "window hashchange"]));
  // A tab whose frame came before the cards' pills: the pill's tap goes in on the push.
  assert.deepEqual(switcherListeners({ ssViewKeys: true, ssFrameKeys: true, ssFrameHeard: true }), put(["document click", "window hashchange"]));
  // A tab from before the cards' menus: the menu's tap and keys go in on the push.
  assert.deepEqual(switcherListeners({ ssViewKeys: true, ssFrameKeys: true, ssFrameHeard: true, ssPillTaps: true }), put(["window hashchange"]));
  // A tab from before Export: its menu's tap and keys, and Spacesheep's answer to a PDF, go in on the push.
  assert.deepEqual(switcherListeners({ ssViewKeys: true, ssFrameKeys: true, ssFrameHeard: true, ssPillTaps: true, ssMenus: true }), [...exp, ...pager, ...hops, "window hashchange"].sort());
  // A tab from before the pager: its menu's tap, keys and filter go in on the push.
  assert.deepEqual(switcherListeners({ ssViewKeys: true, ssFrameKeys: true, ssFrameHeard: true, ssPillTaps: true, ssMenus: true, ssExportHeard: true }), [...pager, ...hops, "window hashchange"].sort());
  // A tab from before h j k l: their listener goes in on the push.
  assert.deepEqual(switcherListeners({ ssViewKeys: true, ssFrameKeys: true, ssFrameHeard: true, ssPillTaps: true, ssMenus: true, ssExportHeard: true, ssPagerHeard: true }), [...hops, "window hashchange"].sort());
  // This starter's tab, pushed again: nothing twice.
  assert.deepEqual(switcherListeners({ ssViewKeys: true, ssFrameKeys: true, ssFrameHeard: true, ssPillTaps: true, ssMenus: true, ssExportHeard: true, ssPagerHeard: true, ssPagerHops: true }), ["window hashchange"]);
});

// The switcher's script on a stand-in page with three directions: what its bar's pill and tabs show.
function barPage(flags = {}) {
  const vm = require("vm"), heard = {}, watchers = [];
  const camel = (n) => n.slice(5).replace(/-([a-z])/g, (m, c) => c.toUpperCase());
  class El {
    constructor(data = {}) { this.dataset = { ...data }; this.attrs = new Map(); this.children = []; this.hidden = false; this.classList = { toggle() {} }; }
    hasAttribute(n) { return n.startsWith("data-") ? camel(n) in this.dataset : this.attrs.has(n); }
    setAttribute(n, v) { if (n.startsWith("data-")) this.dataset[camel(n)] = String(v); else this.attrs.set(n, String(v)); }
    toggleAttribute(n, on) { if (on) this.setAttribute(n, ""); else if (n.startsWith("data-")) delete this.dataset[camel(n)]; else this.attrs.delete(n); }
    replaceChildren(...k) { this.children = k; }
    addEventListener() {}
    contains(x) { return x === this; }
    // What a stand-in matches: its own simple selectors (is), and whether it sits in the canvas area.
    closest(sel) {
      const is = this.is || [], any = (list) => list.split(",").some((p) => is.includes(p.trim()));
      if (sel === "[data-ss-canvas-area]") return this.inArea ? {} : null;
      const inner = /^\[data-ss-canvas-area\] :is\((.*)\)$/.exec(sel);
      if (inner) return this.inArea && any(inner[1]) ? this : null;
      return any(sel) ? this : null;
    }
    click() { this.clicks = (this.clicks || 0) + 1; }
  }
  const dirs = ["first", "second", "third"].map((s) => new El({ ssId: `direction-${s}`, ssLabel: s[0].toUpperCase() + s.slice(1), line: s }));
  // An about block's intro, for the slugs flags.intros gives words to.
  const intro = (sel) => { const m = /^\.about\[data-about-of="([^"]+)"\] \.about-intro$/.exec(sel), t = m && (flags.intros || {})[m[1]]; return t ? Object.assign(new El(), { textContent: t }) : null; };
  const bar = { ".switcher-tabs": new El(), ".switcher-line": new El(), ".switcher-views": new El(), ".frame-back": new El(), ".switcher": new El(), ".frame-use": new El(), ".frame-round": new El(), '[data-ss-canvas-area]': new El(), "section.direction": dirs[0] };
  const document = {
    body: { getAttribute: () => null }, contains: () => true, getElementById: () => null, createElement: () => new El(),
    querySelector: (s) => bar[s] || dirs.find((d) => s === `[data-ss-id="${d.dataset.ssId}"]`) || intro(s) || null,
    querySelectorAll: (s) => (s === "section.direction:not([data-view-of])" ? dirs : []),
    addEventListener: (n, f) => (heard[n] = heard[n] || []).push(f),
  };
  const winHeard = {}, location = { hash: "" };
  const win = { ...flags, document, location, history: { replaceState: (a, b, h) => { location.hash = h; } }, matchMedia: () => ({ matches: false }), CSS: { escape: (s) => s },
    MutationObserver: class { constructor(f) { watchers.push(f); } observe() {} takeRecords() {} }, HashChangeEvent: class {}, addEventListener: (n, f) => (winHeard[n] = winHeard[n] || []).push(f), dispatchEvent() {} };
  win.window = win;
  // A listener an older frame added, which knows nothing of the pill, as the frame before it did.
  if (flags.ssFrameKeys) heard["ss:canvas"] = [() => {}];
  vm.runInNewContext(BASE.slice(BASE.indexOf("/* switcher: start */\n(() => {"), BASE.indexOf("/* switcher: end */\n/* controls")), win);
  const canvas = (open) => { win.ss = { canvas: { zoom: open ? 0.87 : 0.35, open } }; (heard["ss:canvas"] || []).forEach((f) => f()); };
  // A key on a stand-in element: whether a listener took it (preventDefault), what Back's clicks and the address are after.
  const key = (k, target) => {
    let taken = false;
    const e = { key: k, target, preventDefault: () => { taken = true; }, stopImmediatePropagation() {}, stopPropagation() {} };
    (winHeard.keydown || []).forEach((f) => f(e));
    return { taken, back: bar[".frame-back"].clicks || 0, hash: location.hash };
  };
  const tab = (inArea) => Object.assign(new El(), { is: ["button", "[role=tab]"], inArea });
  return { dirs, key, tab, line: bar[".switcher-line"], bar: bar[".switcher"], pill: bar[".frame-use"], round: bar[".frame-round"], tabs: bar[".switcher-tabs"], canvas, observe: () => watchers.forEach((f) => f()) };
}

test("the bar's pill follows the open direction on a tab an older frame set up, and a live pick marks it and its tab", () => {
  const old = barPage({ ssViewKeys: true, ssFrameKeys: true });
  old.canvas("direction-first");
  assert.equal(old.pill.hidden, false, "an older frame's tab shows the pill once a direction opens");
  assert.equal(old.pill.dataset.ssSay, "Use First");
  old.canvas(null);
  assert.equal(old.pill.hidden, true, "and hides it back on the canvas");
  const page = barPage();
  page.canvas("direction-second");
  assert.equal(page.pill.disabled, false);
  assert.deepEqual([page.round.hidden, page.round.dataset.ssSay, page.round.title], [false, "Another round of Second: 3 more below it", "Another round of Second: 3 more below it"], "Another round beside it says its line");
  page.canvas(null);
  assert.equal(page.round.hidden, true, "and goes with it on the canvas");
  assert.ok(page.bar.hasAttribute("data-canvas-view"), "on the canvas the bar says so, and no tab is filled");
  page.canvas("direction-first");
  assert.ok(!page.bar.hasAttribute("data-canvas-view"), "a direction open full page fills its tab");
  page.canvas("direction-second");
  // The agent's pick arrives as an attribute on the section, in a live push that keeps the node.
  page.dirs[1].setAttribute("data-chosen", "");
  page.observe();
  assert.equal(page.pill.disabled, true, "the pill is pressed out at once");
  assert.ok(page.pill.hasAttribute("data-chosen"), "and reads Chosen");
  assert.deepEqual(page.tabs.children.map((b) => b.hasAttribute("data-chosen")), [false, true, false], "its tab carries the mark");
});

// The switcher's script on a stand-in page of many frames (a small DOM: classes, attributes and the selectors it uses),
// on the canvas: what the pager over the tabs shows and does.
function pagerPage(frames, older) {
  const vm = require("vm"), heard = {}, winHeard = {}, watchers = [];
  const camel = (n) => n.slice(5).replace(/-([a-z])/g, (m, c) => c.toUpperCase());
  class El {
    constructor(tag = "div", data = {}) { this.tagName = tag; this.dataset = { ...data }; this.attrs = new Map(); this.children = []; this.hidden = false; this.className = ""; this.own = ""; this.parentElement = null;
      this.classList = { toggle() {} }; }
    get textContent() { return this.own + this.children.map((c) => c.textContent).join(""); }
    set textContent(t) { this.own = t; this.children = []; }
    hasAttribute(n) { return n.startsWith("data-") ? camel(n) in this.dataset : n === "hidden" ? this.hidden : this.attrs.has(n); }
    getAttribute(n) { return n.startsWith("data-") ? this.dataset[camel(n)] ?? null : this.attrs.has(n) ? this.attrs.get(n) : null; }
    setAttribute(n, v) { if (n.startsWith("data-")) this.dataset[camel(n)] = String(v); else this.attrs.set(n, String(v)); }
    toggleAttribute(n, on) { if (on) this.setAttribute(n, ""); else if (n.startsWith("data-")) delete this.dataset[camel(n)]; else this.attrs.delete(n); }
    append(...k) { for (const c of k) { c.parentElement = this; this.children.push(c); } }
    replaceChildren(...k) { this.children = []; this.append(...k); }
    before(x) { const p = this.parentElement; x.parentElement = p; p.children.splice(p.children.indexOf(this), 0, x); }
    remove() { const p = this.parentElement; if (p) p.children.splice(p.children.indexOf(this), 1); }
    addEventListener(n, f) { (this.on = this.on || {})[n] = f; }
    click() { if (this.on && this.on.click) this.on.click(); }
    focus() { doc.activeElement = this; }
    scrollIntoView() {}
    all() { return this.children.flatMap((c) => [c, ...c.all()]); }
    // ".a", ".a.b", "[attr]" parts and :not([hidden]), enough for the pager's selectors
    matches(sel) { return sel.split(",").some((one) => { one = one.trim(); const not = /:not\(\[hidden\]\)/.test(one); one = one.replace(/:not\(\[hidden\]\)/, "");
      if (/^[a-z]+$/.test(one)) return this.tagName === one;
      const cls = [...one.matchAll(/\.([\w-]+)/g)].map((m) => m[1]), at = [...one.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)];
      return (!not || !this.hidden) && cls.every((c) => this.className.split(" ").includes(c)) && at.every(([, n, v]) => (v === undefined ? this.hasAttribute(n) : this.getAttribute(n) === v)) && (cls.length || at.length); }); }
    querySelector(sel) { return this.all().find((e) => e.matches(sel)) || null; }
    querySelectorAll(sel) { return this.all().filter((e) => e.matches(sel)); }
    contains(x) { return x === this || this.all().includes(x); }
    getClientRects() { for (let e = this; e; e = e.parentElement) if (e.hidden) return []; return [{}]; } // none under a hidden box, as display: none
    closest(sel) { for (let e = this; e; e = e.parentElement) if (e.matches && e.matches(sel)) return e; return null; }
  }
  const dirs = frames.map(([slug, name, group]) => new El("section", { ssId: `direction-${slug}`, ssLabel: name, line: name, ...(group ? { ssGroup: group } : {}) }));
  const bar = new El("nav"), row = new El(), tabs = new El();
  bar.className = "switcher"; row.className = "switcher-row"; tabs.className = "switcher-tabs";
  const back = new El("button"); back.className = "frame-back"; let backs = 0; back.addEventListener("click", () => backs++);
  bar.append(row); row.append(back, tabs);
  const location = { hash: "" };
  const doc = {
    activeElement: null, body: { getAttribute: () => null }, contains: () => true, getElementById: () => null, createElement: (t) => new El(t),
    querySelector: (s) => (s === "[data-ss-canvas-area]" ? {} : s === "section.direction" ? dirs[0] : dirs.find((d) => s === `[data-ss-id="${d.dataset.ssId}"]`) || bar.matches(s) && bar || bar.querySelector(s)),
    querySelectorAll: (s) => (s === "section.direction:not([data-view-of])" ? dirs : s.startsWith("section.direction") ? [] : bar.querySelectorAll(s)),
    addEventListener: (n, f) => (heard[n] = heard[n] || []).push(f),
  };
  const win = { document: doc, location, history: { replaceState: (a, b, h) => { location.hash = h; } }, matchMedia: () => ({ matches: false }), CSS: { escape: (s) => s },
    MutationObserver: class { constructor(f) { watchers.push(f); } observe() {} takeRecords() {} }, HashChangeEvent: class {}, addEventListener: (n, f) => (winHeard[n] = winHeard[n] || []).push(f), dispatchEvent() {} };
  win.window = win;
  const script = (src) => src.slice(src.indexOf("/* switcher: start */\n(() => {"), src.indexOf("/* switcher: end */\n/* controls"));
  vm.createContext(win);
  for (const src of older ? [older, BASE] : [BASE]) vm.runInContext(script(src), win); // a live update runs the newer script in the same tab
  const canvas = (open) => { win.ss = { canvas: { zoom: open ? 1 : 0.2, open } }; (heard["ss:canvas"] || []).forEach((f) => f()); };
  // The window's listeners first, as the capture phase reaches the window before the document.
  const fire = (n, target, key, mods = {}) => { let stop = false; const e = { target, key, detail: 1, ...mods, preventDefault() {}, stopPropagation() { stop = true; } };
    for (const f of [...(winHeard[n] || []), ...(heard[n] || [])]) if (!stop) f(e); };
  const pager = () => bar.querySelector(".pager");
  return { bar, tabs, dirs, pager, canvas, fire, location, doc, win, backs: () => backs, mutate: () => watchers.forEach((f) => f([])),
    says: () => pager().querySelector(".pager-name").textContent + pager().querySelector(".pager-of").textContent,
    menu: () => pager().querySelector(".pager-menu").children.filter((x) => !x.hidden).map((x) => (x.matches(".pager-group") ? `# ${x.textContent}` : x.matches(".pager-filter") ? "filter" : x.textContent)) };
}

const PAGER_FRAMES = [["library", "Library", "Today's screens"], ["search", "Search", "Today's screens"], ["import", "Import skill", "Today's screens"],
    ["docs", "Skill · Docs", "Today's screens"], ["reads", "Skill · What it reads", "Today's screens"], ["files", "Skill · Files", "Today's screens"],
    ["versions", "Skill · Versions", "Today's screens"], ["clear-shelf", "Clear Shelf", "Library: three directions"], ["ledger", "Ledger", "Library: three directions"],
    ["ask-first", "Ask First", "Library: three directions"], ["header-import", "Header Import"], ["search-fallback", "Search Fallback"], ["side-card", "Side Card"]];

test("over 3 frames one pager takes the tabs' place: name and place, the arrows step, and its menu holds every frame under its group, with a filter", () => {
  const frames = PAGER_FRAMES, page = pagerPage(frames);
  assert.ok(page.bar.hasAttribute("data-pager"), "the bar hides its tabs");
  assert.equal(page.tabs.children.length, 13, "which stay, one a frame, for the number keys");
  assert.deepEqual(page.pager().children.map((x) => x.className), ["pager-prev", "pager-now", "pager-next", "pager-menu menu"]);
  page.canvas(null);
  assert.equal(page.says(), "All 13 frames", "on the canvas, none open");
  assert.deepEqual(page.menu(), ["filter", "# Today's screens", "1Library", "2Search", "3Import skill", "4Skill · Docs", "5Skill · What it reads", "6Skill · Files", "7Skill · Versions",
    "# Library: three directions", "8Clear Shelf", "9Ledger", "10Ask First", "# Other frames", "11Header Import", "12Search Fallback", "13Side Card"], "the page's order, under its groups");
  page.pager().querySelector(".pager-next").click();
  assert.equal(page.location.hash, "#direction-library", "on the canvas › opens the first");
  page.location.hash = "#direction-ledger"; page.canvas("direction-ledger");
  page.win.dispatchEvent = () => {}; page.pager().querySelector(".pager-item[data-for=\"direction-ledger\"]").click();
  assert.equal(page.says(), "Ledger9 of 13", "a frame open: its name and place");
  assert.equal(page.pager().querySelector(".pager-item[aria-checked=\"true\"]").dataset.for, "direction-ledger", "its menu item is the checked one");
  page.pager().querySelector(".pager-next").click();
  assert.equal(page.location.hash, "#direction-ask-first", "› the next");
  page.pager().querySelector(".pager-prev").click(); page.pager().querySelector(".pager-prev").click();
  assert.equal(page.location.hash, "#direction-clear-shelf", "‹ the one before");
  // The menu: the name opens it, on its filter; the filter keeps what matches and its group's name; Esc closes it to the name.
  const now = page.pager().querySelector(".pager-now"), menu = page.pager().querySelector(".pager-menu");
  page.fire("click", now);
  assert.deepEqual([menu.hidden, now.getAttribute("aria-expanded"), page.doc.activeElement.className], [false, "true", "pager-filter"]);
  const filter = menu.querySelector(".pager-filter");
  filter.value = "led"; page.fire("input", filter);
  assert.deepEqual(page.menu(), ["filter", "# Library: three directions", "9Ledger"]);
  page.fire("keydown", filter, "Escape");
  assert.deepEqual([menu.hidden, now.getAttribute("aria-expanded"), page.doc.activeElement], [true, "false", now]);
  // Three frames keep their tabs.
  const few = pagerPage(frames.slice(0, 3));
  assert.ok(!few.bar.hasAttribute("data-pager") && !few.pager(), "three frames: tabs, no pager");
});

test("Esc in the pager's menu closes it, not the frame, even with an Esc listener from a script before the pager still in the tab", () => {
  // The listener a live update leaves behind: added once, by a script whose guard knew only the Export menu.
  const before = BASE.replace(".export .menu:not([hidden]), .pager-menu:not([hidden])')) return;", ".export .menu:not([hidden])')) return;");
  assert.notEqual(before, BASE, "the guard this test stands in for");
  for (const older of [undefined, before]) {
    const page = pagerPage(PAGER_FRAMES, older);
    page.location.hash = "#direction-ledger"; page.canvas("direction-ledger");
    page.pager().querySelector('.pager-item[data-for="direction-ledger"]').click();
    const now = page.pager().querySelector(".pager-now"), menu = page.pager().querySelector(".pager-menu");
    page.fire("click", now);
    const item = menu.querySelector('.pager-item[data-for="direction-search"]');
    assert.equal(item.tagName, "div", "an item is no button, so the older listener passes it by");
    item.focus(); page.fire("keydown", item, "Escape");
    assert.deepEqual([menu.hidden, page.doc.activeElement === now, page.backs()], [true, true, 0], older ? "after a live update" : "on a fresh load");
    page.fire("click", now); item.focus(); page.fire("keydown", item, "Enter");
    assert.deepEqual([menu.hidden, page.location.hash], [true, "#direction-search"], "Enter opens the focused item's frame");
  }
});

test("Esc on a control in the Prototype panel stays in the panel, with a frame open; on the panel's head it goes Back", () => {
  const page = pagerPage(PAGER_FRAMES), body = page.doc.createElement("div"), seg = page.doc.createElement("button"), head = page.doc.createElement("summary");
  body.className = "tweaks-body"; body.append(seg); page.bar.append(head, body);
  page.location.hash = "#direction-ledger"; page.canvas("direction-ledger");
  page.fire("keydown", seg, "Escape");
  assert.equal(page.backs(), 0, "a segment's Esc is the panel's");
  page.fire("keydown", head, "Escape");
  assert.equal(page.backs(), 1, "the head's Esc goes Back");
});

test("the pager's name and place keep one width, the longest they can say, so its arrows stay put; h k and l j step it, but not in a field or a menu, or with a modifier", () => {
  const page = pagerPage(PAGER_FRAMES), now = page.pager().querySelector(".pager-now");
  const cells = now.children.filter((x) => x.className === "pager-cell");
  assert.deepEqual(cells.map((c) => c.children.map((x) => x.className)), [["pager-name", "pager-fit"], ["pager-of", "pager-fit"]], "each cell has a hidden twin under it");
  assert.deepEqual(cells[0].children[1].textContent.split("\n"), ["All 13 frames", ...PAGER_FRAMES.map(([, name]) => name)], "which holds every name the pager can say");
  assert.equal(cells[1].children[1].textContent, "13 of 13", "and the longest place");
  assert.ok(cells.every((c) => c.children[1].getAttribute("aria-hidden") === "true"), "neither is read out");
  assert.match(BASE, /\.pager-cell > \* \{ grid-area: 1 \/ 1;[^}]*text-align: center; \}/, "laid over one another, the name centred in the widest");
  assert.match(BASE, /\.pager-cell:first-child \{ max-width: 24ch; \}/);
  assert.match(BASE, /\.pager-of, \.pager-of \+ \.pager-fit \{ font-variant-numeric: tabular-nums; \}/, "the place and its twin in even figures: 10 of 13 is as wide as 13 of 13");
  page.location.hash = "#direction-ledger"; page.canvas("direction-ledger");
  page.pager().querySelector('.pager-item[data-for="direction-ledger"]').click();
  assert.equal(now.title, "Ledger", "the name's title holds it whole");
  const next = page.pager().querySelector(".pager-next"), prev = page.pager().querySelector(".pager-prev");
  assert.deepEqual([prev.title, next.title], ["Previous frame (←, h or k)", "Next frame (→, l or j)"], "the arrows name their keys");
  const body = new next.constructor("main"), at = () => page.location.hash;
  page.fire("keydown", body, "l"); assert.equal(at(), "#direction-ask-first", "l: the next");
  page.fire("keydown", body, "j"); assert.equal(at(), "#direction-header-import", "j: the next");
  page.fire("keydown", body, "k"); page.fire("keydown", body, "h"); assert.equal(at(), "#direction-ledger", "k, h: the one before");
  page.fire("keydown", next, "l"); assert.equal(at(), "#direction-ask-first", "from the › just clicked too");
  for (const tag of ["input", "textarea", "select"]) { const f = new next.constructor(tag); page.fire("keydown", f, "l"); assert.equal(at(), "#direction-ask-first", `typing in a ${tag}`); }
  const tweaks = new next.constructor("details"), field = new next.constructor("button"); tweaks.className = "tweaks"; tweaks.append(field);
  page.fire("keydown", field, "l"); assert.equal(at(), "#direction-ask-first", "in the Prototype bar");
  for (const m of ["metaKey", "ctrlKey", "altKey", "shiftKey"]) { page.fire("keydown", body, "l", { [m]: true }); assert.equal(at(), "#direction-ask-first", m); }
  page.fire("keydown", body, "l", { defaultPrevented: true }); assert.equal(at(), "#direction-ask-first", "a key the frame took");
  // A frame's own menu, not [hidden] but in a box that is (a frame not shown): it shows nowhere, so l still steps.
  const box = new next.constructor("div"), its = new next.constructor("div"); box.hidden = true; its.className = "menu"; box.append(its); page.bar.append(box);
  page.fire("keydown", body, "l"); assert.equal(at(), "#direction-header-import", "a menu in a hidden box doesn't hold the keys");
  page.fire("keydown", body, "h"); box.hidden = false;
  page.fire("keydown", body, "l"); assert.equal(at(), "#direction-ask-first", "the same menu shown does");
  box.remove();
  page.fire("click", now); page.fire("keydown", body, "l"); assert.equal(at(), "#direction-ask-first", "with the pager's menu open");
});

test("a frame moved to another group redraws the pager's menu under it", () => {
  const page = pagerPage(PAGER_FRAMES);
  page.canvas(null);
  page.dirs[10].dataset.ssGroup = "Library: three directions"; page.mutate();
  const menu = page.pager().querySelector(".pager-menu").children.map((x) => x.textContent);
  assert.deepEqual(menu.slice(menu.indexOf("Library: three directions")), ["Library: three directions", "8Clear Shelf", "9Ledger", "10Ask First", "11Header Import", "Other frames", "12Search Fallback", "13Side Card"]);
});

test("while a direction is open full page the bar's line is its about block's intro, so a phone has it; else the direction's line", () => {
  const page = barPage({ intros: { second: "Second shows one\n   number.  Press Pay now to try it." } });
  assert.equal(page.line.textContent, "first", "the canvas: the line of the direction the address names");
  page.canvas("direction-second");
  assert.equal(page.line.textContent, "Second shows one number. Press Pay now to try it.", "open: its intro, on one line");
  page.canvas("direction-third");
  assert.equal(page.line.textContent, "first", "a direction with no about block keeps the line");
  page.canvas("direction-second");
  page.canvas(null);
  assert.equal(page.line.textContent, "first", "back on the canvas, the line again");
  page.observe();
  assert.equal(page.line.textContent, "first", "and a change to the page leaves it");
});

test("on the bar, which sits outside the canvas area, Esc on a tab goes Back and a tab's number opens its direction; inside the area the canvas keeps them", () => {
  const page = barPage();
  page.canvas("direction-second");
  assert.deepEqual(page.key("Escape", page.tab(false)), { taken: true, back: 1, hash: "" }, "Esc on a bar tab goes Back");
  assert.equal(page.key("Escape", page.tab(true)).back, 1, "a tab inside the area is the canvas's");
  page.canvas(null);
  assert.equal(page.key("Escape", page.tab(false)).back, 1, "with nothing open, Esc does nothing");
  assert.deepEqual(page.key("3", page.tab(false)), { taken: true, back: 1, hash: "#direction-third" }, "a bar tab's 3 opens the third direction");
  assert.equal(page.key("2", page.tab(true)).taken, false, "inside the area, a direction with no views is the canvas's to open");
});

test("a width rule on the window, or a size in vw, is flagged with the frame's way to say it", () => {
  const lines = withView({ css: "@media (min-width: 48rem) { .first-phone-top { padding: 2rem; } } @media screen and (max-width: 30rem) { .first-phone-top p { margin: 0; } } .first-phone-top h2 { font-size: clamp(2rem, 6vw, 3rem); }" });
  assert.equal(lines.length, 3, lines.join(" | "));
  assert.match(lines[0], /"@media \(min-width: 48rem\)" asks the window's width.*write it as @container \(min-width: 48rem\)/);
  assert.match(lines[1], /write it as @container \(max-width: 30rem\)/);
  assert.match(lines[2], /6vw.*use cqi/);
});

test("overflow or a height on a direction's own section is flagged: its frame couldn't scroll on the canvas", () => {
  const lines = withView({ css: '.direction { overflow: hidden; } [data-ss-id="direction-first-phone"][data-leads="2"] { max-height: 900px; } .first-phone-top { overflow: hidden; height: 4rem; } .direction-hero, .direction .first-phone-top { height: 2rem; }' });
  assert.equal(lines.length, 2, lines.join(" | "));
  assert.match(lines[0], /overflow: hidden on the direction's section \(".direction"\): its frame can't scroll on the canvas/);
  assert.match(lines[1], /max-height: 900px on the direction's section/);
});

test("the same rule is read in the page's own styles: the head, or a style between directions", () => {
  const run = (page) => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
    try {
      fs.mkdirSync(path.join(folder, "work"));
      fs.writeFileSync(path.join(folder, "work", "index.html"), page);
      const r = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 });
      assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
      return r.stdout.split("\n").filter((l) => l.includes("on the direction's section"));
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  };
  assert.deepEqual(run(BASE), [], "the starter sets neither");
  const head = run(BASE.replace("</head>", '<style>[data-ss-id="direction-first"] { overflow: hidden; height: 600px }</style>\n</head>'));
  assert.equal(head.length, 2, head.join(" | "));
  assert.match(head[0], /^page .*work\/index\.html:\d+.*overflow: hidden on the direction's section \("\[data-ss-id="direction-first"\]"\)/);
  assert.match(head[1], /height: 600px on the direction's section/);
  const between = run(BASE.replace(/<section class="direction"(?=[^>]*data-ss-id="direction-second")/, '<style>.direction { max-height: 100vh; }</style>\n$&'));
  assert.equal(between.length, 1, between.join(" | "));
  assert.match(between[0], /max-height: 100vh on the direction's section \("\.direction"\)/);
});

test("the starter's Export is last in the bar's row, its PDF items name sections by data-ss-id, and the end mark is the body's last node", () => {
  const row = BASE.slice(BASE.indexOf('<div class="switcher-row">'), BASE.indexOf("<!-- controls: the Prototype bar"));
  assert.match(row, /<div class="export no-print">[\s\S]*<\/p><\/div>\n  <\/div>\n  $/, "Export closes the row");
  for (const c of ["export-pdf", "export-pdf-all", "export-html", "export-prompt"]) assert.match(row, new RegExp(`class="${c}" role="menuitem"`), c);
  assert.equal((row.match(/data-ss-pdf=""/g) || []).length, 2, "both PDF items carry data-ss-pdf, filled in when the menu opens");
  assert.match(BASE, /dataset\.ssPdf = d \? d\.dataset\.ssId : ''/, "this direction: its section's data-ss-id");
  assert.match(BASE, /dataset\.ssPdf = dirs\.map\(\(v\) => v\.dataset\.ssId\)\.join\(' '\)/, "every direction: their data-ss-id, in page order");
  // The end mark: once, as the body's last node, and never inside another comment, which it would close.
  assert.equal(BASE.split("<!-- design: end -->").length, 2);
  assert.match(BASE, /<\/script>\n<!-- design: end -->\n<\/body>\n<\/html>\n?$/);
  const head = BASE.slice(BASE.indexOf("<!--"), BASE.indexOf("-->") + 3);
  assert.ok(BASE.indexOf("<html") > BASE.indexOf(head) + head.length - 1 && !/<!--[\s\S]*<!--/.test(head), "the page's opening comment holds no comment of its own");
});

// The controls' script run in a stand-in page with two controls, Accent and Density: on direction First, open, or on
// a canvas of First and Second, each with its own accent; framed by Spacesheep or not.
function tweaksPage(framed, canvas) {
  const vm = require("vm");
  const src = BASE.slice(BASE.indexOf("/* controls: the inputs"), BASE.indexOf("/* kit: the filters' fold button"));
  const listeners = [], copied = [];
  const sec = (label, accent) => { const vals = { "--brand-accent": accent, "--density": "1" }; return { dataset: { ssLabel: label }, vals, style: { setProperty: (k, v) => { vals[k] = v; } } }; };
  const first = sec("First", "#112233"), second = sec("Second", "#aa0000");
  first.dataset.ssId = "direction-first"; second.dataset.ssId = "direction-second";
  const now = { open: canvas ? null : first };
  const input = (label, attrs) => {
    const out = { isConnected: true, textContent: "" }, lab = { firstChild: { textContent: label + " " }, querySelector: () => out }, heard = [];
    return { ...attrs, heard, closest: (s) => (s === "label" ? lab : null), setAttribute() {}, addEventListener: (n, f) => n === "input" && heard.push(f) };
  };
  const controls = [input("Accent", { type: "color", value: "#112233", dataset: { var: "--brand-accent" } }), input("Density", { type: "range", value: "1", dataset: { var: "--density" } })];
  const keep = { dataset: { ssSay: "" }, title: "", textContent: "Keep these", disabled: false };
  keep.closest = (s) => (s === "[data-tweaks-keep]" ? keep : null);
  const document = {
    querySelector: (s) => (s === "section.direction.on" ? now.open : s === "[data-tweaks-keep]" ? keep
      : s === ".switcher[data-canvas-view]" ? (now.open ? null : {}) : s === "section.direction" ? first : null),
    querySelectorAll: (s) => (s === ".tweaks input[data-var]" ? controls : s === "section.direction" ? [first, second] : []),
    addEventListener: (n, f, capture) => listeners.push({ n, f, capture }), createElement: () => ({ isConnected: false }), documentElement: {},
  };
  const seen = [];
  const win = { document, getComputedStyle: (e) => ({ getPropertyValue: (v) => e.vals[v] }), MutationObserver: class { constructor(f) { seen.push(f); } observe() {} },
    navigator: { clipboard: { writeText: async (t) => { copied.push(t); } } }, prompt() {} };
  win.window = win;
  win.parent = framed ? {} : win;
  const run = () => vm.runInNewContext(src, win);
  run();
  // the person moves a control: a trusted input event, as the browser sends it, then the style it sets is seen
  const move = (i, v) => { controls[i].value = v; controls[i].heard.forEach((f) => f({ isTrusted: true })); seen.forEach((f) => f([])); };
  // a direction opened full page (First or Second), or the canvas again (null): the page changes, and the script sees it
  const view = (d) => { now.open = d && { First: first, Second: second }[d]; seen.forEach((f) => f([])); };
  return { run, listeners, copied, keep, controls, move, view, first, second, tap: () => Promise.all(listeners.filter((l) => l.n === "click").map((l) => l.f({ target: keep }))) };
}

test("Tweaks' Keep these carries its line in data-ss-say, current at the tap; with no frame around the page it copies the line", async () => {
  assert.match(BASE, /<button type="button" data-tweaks-keep data-ss-say="">Keep these<\/button>/);
  assert.doesNotMatch(BASE, /data-tweaks-copy|Copy for the chat/);
  const page = tweaksPage(true);
  assert.deepEqual([page.keep.dataset.ssSay, page.keep.disabled], ["", true], "nothing changed yet: no line, and the key is disabled");
  page.run();
  assert.deepEqual(page.listeners.map((l) => [l.n, l.capture]), [["click", true]], "one listener, in the capture phase, however often the script runs");
  page.move(1, "1.1");
  const line = "Keep these for First: Density 1.1";
  assert.deepEqual([page.keep.dataset.ssSay, page.keep.title, page.keep.disabled], [line, line, false], "the line names the value changed, as its title too");
  // A value changed with nothing seen yet: the tap's own first step brings the line up to date, before Spacesheep's listener reads it.
  page.controls[1].value = "1.2";
  await page.tap();
  assert.equal(page.keep.dataset.ssSay, "Keep these for First: Density 1.2");
  assert.deepEqual(page.copied, [], "in Spacesheep's frame the line goes through data-ss-say, nothing is copied");
  const alone = tweaksPage(false);
  alone.move(1, "1.1");
  await alone.tap();
  assert.deepEqual(alone.copied, [line], "a page opened outside Spacesheep copies the line");
  assert.equal(alone.keep.textContent, "Copied: paste it in the chat");
});

test("on the canvas, Keep these names only the values the person changed, so no direction's own value is sent for every direction", () => {
  const page = tweaksPage(true, true);
  assert.equal(page.controls[0].value, "#112233", "the bar shows the first direction's accent");
  page.move(1, "1.1");
  assert.equal(page.keep.dataset.ssSay, "Keep these for every direction: Density 1.1", "Accent, untouched, stays out: Second keeps #aa0000");
  assert.equal(page.controls[0].value, "#112233");
  page.move(0, "#00ff00");
  assert.equal(page.keep.dataset.ssSay, "Keep these for every direction: Accent #00ff00, Density 1.1");
});

test("Keep these names a change only where it was made: one direction's edit isn't offered for another, nor for every direction", () => {
  const page = tweaksPage(true, false);
  page.move(0, "#00ff00");
  assert.equal(page.keep.dataset.ssSay, "Keep these for First: Accent #00ff00");
  page.view("Second");
  assert.equal(page.controls[0].value, "#aa0000", "the bar shows Second's own accent");
  assert.deepEqual([page.keep.dataset.ssSay, page.keep.disabled], ["", true], "First's edit isn't offered for Second, and Second's accent is untouched");
  page.move(0, "#0000ff");
  assert.equal(page.keep.dataset.ssSay, "Keep these for Second: Accent #0000ff");
  page.view(null);
  assert.deepEqual([page.keep.dataset.ssSay, page.keep.disabled], ["", true], "back on the canvas, no direction's edit is offered for every direction");
  page.move(1, "1.1");
  assert.equal(page.keep.dataset.ssSay, "Keep these for every direction: Density 1.1");
  assert.deepEqual([page.first.vals["--brand-accent"], page.second.vals["--brand-accent"]], ["#00ff00", "#0000ff"], "each keeps its own accent");
});

// The Prototype bar's script with one choice (Viewer) and a named switch (Activity), on a canvas of two directions
// or with First open.
function barStates(canvas, swatches, width) {
  const vm = require("vm");
  const src = BASE.slice(BASE.indexOf("/* controls: the inputs"), BASE.indexOf("/* kit: the filters' fold button"));
  const el = (tag) => { const e = { tag, children: [], attrs: {}, on: {}, dataset: {}, isConnected: false, textContent: "" };
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); }; e.getAttribute = (k) => e.attrs[k] ?? null;
    e.addEventListener = (n, f) => { e.on[n] = f; }; e.append = (c) => e.children.push(c); e.prepend = (c) => e.children.unshift(c);
    // as a browser's style: a colour it can't read leaves backgroundColor empty
    let bg = ""; e.style = { get backgroundColor() { return bg; }, set backgroundColor(v) { bg = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(v) ? v : ""; } }; return e; };
  const attrs = (o) => Object.assign(o, { a: {}, getAttribute: (k) => o.a[k] ?? null, hasAttribute: (k) => k in o.a, setAttribute: (k, v) => { o.a[k] = String(v); }, removeAttribute: (k) => { delete o.a[k]; } });
  const dir = (name) => { const vals = {}; return attrs({ dataset: { ssLabel: name }, vals, style: { setProperty: (k, v) => { vals[k] = v; } } }); };
  const first = dir("First"), second = dir("Second");
  const input = (label, attrs) => { const lab = el("label"), out = el("output"); out.isConnected = true; lab.firstChild = { textContent: label + " " }; lab.querySelector = () => out;
    const i = { ...attrs, after: (n) => { i.seg = n; }, closest: (q) => (q === "label" ? lab : null), lab, setAttribute() {}, addEventListener: (n, f) => { i.on = f; },
      dispatchEvent: (ev) => i.on(ev) }; return i; };
  const controls = [input("Viewer", { type: "range", value: "0", dataset: { var: "--viewer", kind: "choice", options: "Someone else|The owner", ...(swatches && { swatches }) } }),
    input("Activity", { type: "range", value: "0", dataset: { var: "--activity", kind: "switch", options: "Shown|Hidden" } })];
  const keep = { dataset: { ssSay: "" }, title: "" };
  keep.closest = (q) => (q === "[data-tweaks-keep]" ? keep : null);
  const document = {
    querySelector: (q) => (q === ".tweaks" ? panel : q === "section.direction.on" ? first : q === "[data-tweaks-keep]" ? keep : q === ".switcher[data-canvas-view]" ? (canvas ? {} : null) : q === "section.direction" ? first : null),
    querySelectorAll: (q) => (q === ".tweaks input[data-var]" ? controls : q === "section.direction" ? [first, second] : []),
    addEventListener() {}, createElement: el, documentElement: attrs({}),
  };
  // the panel, when a test gives the window's width: closed, as the markup has it; (min-width: 41.51rem) is 664 px
  const panel = width ? { open: false, addEventListener() {} } : null;
  let changed = () => {};
  const win = { document, getComputedStyle: () => ({ getPropertyValue: () => "0" }), MutationObserver: class { constructor(f) { changed = f; } observe() {} }, Event: class { constructor(t) { this.type = t; } },
    matchMedia: (q) => ({ matches: q === "(min-width: 41.51rem)" && width >= 664.16 }) };
  win.window = win; win.parent = {};
  vm.runInNewContext(src, win);
  // the tap on Keep these brings its line up to date first, as on the page
  return { controls, first, second, keep, panel, changed: () => changed(), tap: () => win.ssKeep({ target: keep }) };
}

test("the Prototype panel draws a choice as labelled segments and a switch as a toggle, and a tap sets every direction on the canvas, or the open one", async () => {
  assert.match(BASE, /<details class="tweaks">\n    <summary>Prototype<\/summary>/, "the bar is titled Prototype, and its script opens it where there is room");
  assert.ok(BASE.indexOf('<details class="tweaks"') > BASE.indexOf('<div class="export no-print">'), "it sits under the tabs' row, after Export");
  const bar = barStates(true), [viewer, activity] = bar.controls;
  assert.deepEqual(viewer.seg.children.map((b) => b.textContent), ["Someone else", "The owner"]);
  assert.equal(activity.seg.tag, "button", "a switch is one toggle"); assert.equal(activity.seg.attrs.role, "switch"); assert.equal(activity.seg.attrs["aria-label"], "Activity");
  assert.equal(activity.seg.attrs["aria-checked"], "false");
  assert.equal(viewer.seg.attrs.role, "radiogroup"); assert.equal(viewer.seg.attrs["aria-label"], "Viewer");
  assert.equal(viewer.lab.attrs["data-seg"], "", "its label hides the slider and its number");
  assert.deepEqual(viewer.seg.children.map((b) => b.attrs["aria-checked"]), ["true", "false"]);
  viewer.seg.children[1].on.click();
  assert.deepEqual([bar.first.vals["--viewer"], bar.second.vals["--viewer"]], ["1", "1"], "on the canvas both directions take it");
  assert.deepEqual(viewer.seg.children.map((b) => b.attrs["aria-checked"]), ["false", "true"]);
  await bar.tap();
  assert.equal(bar.keep.dataset.ssSay, "Keep these for every direction: Viewer The owner", "Activity, untouched, isn't named");
  const open = barStates(false);
  open.controls[1].seg.on.click();
  assert.equal(open.controls[1].seg.attrs["aria-checked"], "true", "the toggle turns on");
  assert.deepEqual([open.first.vals["--activity"], open.second.vals["--activity"]], ["1", undefined], "with First open, only First");
  await open.tap();
  assert.equal(open.keep.dataset.ssSay, "Keep these for First: Activity Hidden");
});

test("the Prototype panel starts open at the side on a wide window and folded to its line on a phone, and a person's fold stays", () => {
  assert.equal(barStates(true, undefined, 1440).panel.open, true, "at 1440 it is open");
  assert.equal(barStates(true, undefined, 390).panel.open, false, "at 390 it is one line at the top, not 300 px of rows over the design");
  assert.equal(barStates(true, undefined, 664).panel.open, false, "at 41.5rem the bar is still a phone's");
  const wide = barStates(false, undefined, 1440);
  wide.panel.open = false; wide.changed();
  assert.equal(wide.panel.open, false, "folded by the person, it stays folded as the page changes");
  const phone = barStates(false, undefined, 390);
  phone.panel.open = true; phone.changed();
  assert.equal(phone.panel.open, true, "opened on a phone, it stays open");
});

test("a choice of colours shows each option's colour as a ringed swatch before its name, which stays its label", () => {
  const rule = BASE.match(/^  \.tweaks \.seg i \{[^}]*\}$/m);
  assert.ok(rule && /height: 32px/.test(rule[0]) && /box-shadow: inset 0 0 0 1px var\(--tw-off\)/.test(rule[0]), "a tile with a ring at 3:1, so white or near-black shows on the panel");
  const [viewer] = barStates(true, "#f8f7f4|#ffffff").controls;
  assert.deepEqual(viewer.seg.children.map((b) => [b.children[0].tag, b.children[0].style.backgroundColor, b.textContent]), [["i", "#f8f7f4", "Someone else"], ["i", "#ffffff", "The owner"]]);
  const [plain] = barStates(true).controls;
  assert.deepEqual(plain.seg.children.map((b) => b.children.length), [0, 0], "a choice with no data-swatches has words alone");
  for (const [sw, why] of [["#f8f7f4", "past the colours given"], ["#f8f7f4|", "given a blank"], ["#f8f7f4|nope", "given what isn't a colour"]])
    assert.deepEqual(barStates(true, sw).controls[0].seg.children.map((b) => b.children.length), [1, 0], `an option ${why} has no chip`);
});

function barLines(page, brief) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work")); fs.mkdirSync(path.join(folder, "draw"));
    fs.writeFileSync(path.join(folder, "work", "index.html"), page);
    fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), brief);
    const r = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 });
    return r.stdout.split("\n").filter((l) => /sample|Sample|states/.test(l)).map((l) => l.replace(/  [^ ]+:\d+  |  work\/index\.html  /, "  "));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
test("a choice's data-swatches gives one colour per option, and a choice of colours is told to give them", () => {
  const lines = (sw) => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
    try {
      fs.mkdirSync(path.join(folder, "work")); fs.mkdirSync(path.join(folder, "draw"));
      const choice = `<label>Background <input type="range" data-var="--bg" min="0" max="1" step="1" data-kind="choice" data-options="Beige|White" data-swatches="${sw}"></label>`;
      fs.writeFileSync(path.join(folder, "work", "index.html"), ABOUT_FILLED.replace('<div class="tweaks-body">', `<div class="tweaks-body">\n${choice}`));
      fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), "ask: x\n<!-- end brief -->\n");
      const r = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 });
      return r.stdout.split("\n").filter((l) => l.includes("data-swatches"));
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  };
  for (const sw of ["#f8f7f4", "#f8f7f4|", "|#ffffff", ""]) assert.match(lines(sw).join("\n"), /data-swatches gives each of the 2 options its colour, in order/, `"${sw}" is flagged`);
  assert.deepEqual(lines("#f8f7f4|#ffffff"), []);
  const nudge = (label, v) => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
    try {
      fs.mkdirSync(path.join(folder, "work")); fs.mkdirSync(path.join(folder, "draw"));
      const choice = `<label>${label} <input type="range" data-var="${v}" min="0" max="1" step="1" data-kind="choice" data-options="Beige|White"></label>`;
      fs.writeFileSync(path.join(folder, "work", "index.html"), ABOUT_FILLED.replace('<div class="tweaks-body">', `<div class="tweaks-body">\n${choice}`));
      fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), "ask: x\n<!-- end brief -->\n");
      return spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 }).stdout.includes("a choice of colours shows them as a palette");
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  };
  assert.equal(nudge("Background", "--bg"), true, "a Background choice with no data-swatches is told to add them");
  assert.equal(nudge("Accent", "--brand-accent"), true, "so is an accent");
  assert.equal(nudge("Viewer", "--viewer"), false, "a choice that isn't of colours isn't");
});

test("a sample: line needs a Sample tag in every direction and the bar's note naming it; the bar holds 8 states at most", () => {
  const brief = "ask: a profile\nsample: 41 actions in 20 weeks\n<!-- end brief -->\n";
  const bare = barLines(ABOUT_FILLED, brief);
  assert.deepEqual(bare.map((l) => l.split("  ")[0]), ["first", "second", "third", "controls"]);
  assert.match(bare[0], /no Sample tag: put <span class="k-sample">Sample<\/span> beside what the brief's sample: lines name/);
  assert.match(bare[3], /doesn't name "41 actions in 20 weeks"/);
  let marked = ABOUT_FILLED.replace('<button type="button" data-tweaks-keep data-ss-say="">Keep these</button>', '<button type="button" data-tweaks-keep data-ss-say="">Keep these</button>\n      <p class="sample-note"><b>Sample</b> 41 actions in 20 weeks</p>');
  for (const slug of ["first", "second", "third"]) marked = marked.replace(`data-ss-id="${slug}-about-drawing"`, `data-ss-id="${slug}-about-drawing"`).replace(new RegExp(`(<section class="direction"[^>]*data-ss-id="direction-${slug}"[^>]*>)`), `$1<span class="k-sample">Sample</span>`);
  assert.deepEqual(barLines(marked, brief), []);
  const nine = Array.from({ length: 9 }, (_, k) => `<label>S${k} <input type="range" data-var="--s${k}" min="0" max="1" step="1" data-kind="switch"></label>`).join("\n");
  assert.ok(barLines(ABOUT_FILLED.replace('<div class="tweaks-body">', `<div class="tweaks-body">\n${nine}`), "ask: x\n<!-- end brief -->\n").some((l) => /9 states: 8 at most/.test(l)));
});

// The switcher's script run in a stand-in page whose Spacesheep SDK is loaded, with a direction "second".
function switcherChat() {
  const vm = require("vm");
  const src = BASE.slice(BASE.indexOf("/* switcher: start */\n(() => {"), BASE.indexOf("/* switcher: end */\n/* controls"));
  const heard = [], el = () => ({ children: [], replaceChildren() {}, setAttribute() {}, classList: { toggle() {} }, dataset: {} });
  const tabs = el();
  const document = { readyState: "complete", querySelector: (s) => (s === ".switcher-tabs" ? tabs : s === 'section.direction[data-ss-id="direction-second"]' ? {} : null), querySelectorAll: () => [], addEventListener() {} };
  const win = { document, location: { hash: "" }, history: { replaceState() {} }, matchMedia: () => ({ matches: false }), CSS: { escape: (s) => s },
    MutationObserver: class { observe() {} takeRecords() {} }, HashChangeEvent: class {}, addEventListener() {}, dispatchEvent() {}, ss: { on: (n, f) => heard.push([n, f]) } };
  win.window = win;
  const run = () => vm.runInNewContext(src, win);
  run();
  return { run, heard, win };
}

test("a chat button's show-direction opens the direction its id names, as its #direction link does, heard once however often the switcher runs", () => {
  const page = switcherChat();
  page.run();
  assert.deepEqual(page.heard.map((h) => h[0]), ["chat-action"]);
  const act = page.heard[0][1];
  act({ name: "show-direction", data: { id: "direction-nope" } });
  act({ name: "another", data: { id: "direction-second" } });
  assert.equal(page.win.location.hash, "", "an id the page hasn't got, or another action, changes nothing");
  act({ name: "show-direction", data: { id: "direction-second" } });
  assert.equal(page.win.location.hash, "direction-second");
});

test("the starter's kit lays out at its frame's width, and its switcher makes no tab of a view", () => {
  // The Prototype panel is the page's own, beside the frames, so the room it takes follows the window: only its block may ask.
  const head = BASE.slice(0, BASE.indexOf("</head>")).replace(/\/\* controls: the Prototype panel[\s\S]*?\/\* shared:/, "");
  assert.doesNotMatch(head, /@media[^{]*width/, "a kit rule still asks the window's width");
  assert.match(head, /\.direction, \[data-ss-frame\] \{ container-type: inline-size; \}/);
  assert.match(BASE, /<div class="switcher-views" role="group" aria-label="Device views"><\/div>/);
});

// check.js's lines about the canvas area, for this page.
function areaLines(page) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"));
    fs.writeFileSync(path.join(folder, "work", "index.html"), page);
    const r = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
    return r.stdout.split("\n").filter((l) => l.includes("canvas area"));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
test("a direction outside the canvas area is flagged with its line; the starter, and a page from before the area, are not", () => {
  assert.deepEqual(areaLines(BASE), []);
  assert.deepEqual(areaLines(BASE.replace('<meta name="ss-canvas-focus"', '<meta name="ss-canvas" content="on">\n<meta name="ss-canvas-focus"')
    .replace("<div data-ss-canvas-area>\n\n", "").replace("</section>\n\n</div>\n", "</section>\n")), [], "the save gives an older page its area");
  const out = BASE.replace(/\n(<section class="direction"[^>]*data-ss-id="direction-third"[\s\S]*?<\/section>)\n\n<\/div>\n/, "\n</div>\n\n$1\n");
  const lines = areaLines(out);
  assert.equal(lines.length, 1, lines.join("\n"));
  assert.match(lines[0], new RegExp(`work/index\\.html:${out.split("\n").findIndex((l) => l.startsWith("<section") && l.includes('data-ss-id="direction-third"')) + 1}\\b.*direction-third is outside the canvas area`));
  assert.match(areaLines(BASE.replace("</section>\n\n</div>\n", "</section>\n"))[0] || "", /never closed/);
});

// Each direction's about block: what it is for and how to try it, its spec row, and a caption per frame with its size.
// The starter's placeholders are named; a filled block passes; each fault is named on its own line.
const ABOUT_FILLED = (() => {
  const about = (slug, name, extra) => `<p class="about-intro" data-ss-id="${slug}-about-intro">${name} puts every bill on one ledger, due date first, for owners who check once a month. Tap a bill to open it, or press N to add one.</p>
  <dl class="about-spec" data-ss-id="${slug}-about-spec"><div><dt>Type</dt><dd>Iowan Old Style headings, Avenir Next text</dd></div><div><dt>Colour</dt><dd>Pale sea ground, pine accent</dd></div><div><dt>Density</dt><dd>Roomy</dd></div><div><dt>Modes</dt><dd>Light</dd></div></dl>
  <ol class="about-frames" data-ss-id="${slug}-about-frames"><li data-frame="direction-${slug}">Ledger, light · Desktop 1280 × 800 · six bills, the next one due on top</li>${extra}</ol>`;
  let page = BASE.replace('[data-ss-id="direction-first"]  {', '[data-ss-id="direction-first"], [data-view-of="first"] {');
  for (const [slug, name] of [["first", "First"], ["second", "Second"], ["third", "Third"]])
    page = page.replace(new RegExp(`<p data-ss-id="${slug}-about-drawing">[^<]*</p>`), () => about(slug, name, slug === "first" ? '<li data-frame="direction-first-phone">Ledger in a hand · Phone 390 × 844 · one column, pay within reach</li>' : ""));
  return page.replace("</section>\n\n</div>", '</section>\n\n<section class="direction" data-view-of="first" data-ss-frame="phone" data-ss-section data-ss-id="direction-first-phone" data-ss-thing="direction/first/phone" data-ss-label="First · Phone" data-ss-x="0" data-ss-y="896">\n  <h2 data-ss-id="first-phone-title">Bills</h2>\n</section>\n\n</div>');
})();
function aboutLines(page, brief) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"));
    fs.writeFileSync(path.join(folder, "work", "index.html"), page);
    if (brief) { fs.mkdirSync(path.join(folder, "draw")); fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), brief); }
    const r = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.error, undefined, `check.js didn't finish: ${r.error}`);
    return r.stdout.split("\n").filter((l) => /about|caption/.test(l));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
test("each direction's about block has an intro of 2 or 3 sentences, a spec row and a caption with its size for each of its frames, where its direction is", () => {
  assert.deepEqual(aboutLines(BASE).map((l) => l.split("  ")[0]), ["first", "second", "third"], "the starter's placeholders are named");
  assert.match(aboutLines(BASE)[0], /^first  work\/index\.html:\d+  its about block still says it is being drawn: write its about block, draw\/first-about\/01\.html/);
  assert.deepEqual(aboutLines(ABOUT_FILLED), [], "a filled block, with its view's caption, passes");
  const broken = ABOUT_FILLED.replace("<div><dt>Density</dt><dd>Roomy</dd></div>", "")
    .replace('<li data-frame="direction-first-phone">Ledger in a hand · Phone 390 × 844 · one column, pay within reach</li>', "")
    .replace("Desktop 1280 × 800 · six bills", "Desktop 1440 × 900 · six bills")
    .replace('data-about-of="third" data-ss-id="third-about" data-ss-x="3200"', 'data-about-of="third" data-ss-id="third-about" data-ss-x="3000"')
    .replace("Third puts every bill on one ledger, due date first, for owners who check once a month. Tap a bill to open it, or press N to add one.", "Third puts every bill on one ledger.");
  const lines = aboutLines(broken).map((l) => l.replace(/  work\/index\.html:\d+  /, "  "));
  assert.deepEqual(lines, [
    'first  its about spec row lacks Density: a <dl class="about-spec" data-ss-id="first-about-spec"> with a <div><dt>…</dt><dd>…</dd></div> for each of Type, Colour, Density and Modes',
    "first  the caption for direction-first doesn't give its size: say Desktop 1280 × 800, then what it shows",
    'first  no caption for the frame direction-first-phone: an <li data-frame="direction-first-phone"> in its about block\'s <ol class="about-frames">, what it shows and its size (Phone 390 × 844)',
    'third  its about block stands apart from it: give it data-ss-x="3200" data-ss-y="-680", 680 px above its direction',
    "third  its about intro is 1 sentence and 7 words: 2 or 3 sentences, at most 60 words, what it is for and how to try it",
  ]);
  // A block a save fitted to its words carries its height, and stands that plus 120 px above its direction.
  const fitted = ABOUT_FILLED.replace('data-about-of="third" data-ss-id="third-about" data-ss-x="3200" data-ss-y="-680" style="width:1280px"', 'data-about-of="third" data-ss-id="third-about" data-ss-x="3200" data-ss-y="-440" style="width:1280px;height:320px"');
  assert.notEqual(fitted, ABOUT_FILLED);
  assert.deepEqual(aboutLines(fitted), [], "a fitted block at its own height over its direction passes");
  assert.deepEqual(aboutLines(fitted.replace('data-ss-y="-440" style="width:1280px;height:320px"', 'data-ss-y="-680" style="width:1280px;height:320px"')).map((l) => l.replace(/  work\/index\.html:\d+  /, "  ")),
    ['third  its about block stands apart from it: give it data-ss-x="3200" data-ss-y="-440", 440 px above its direction']);
  const noBlock = ABOUT_FILLED.replace(/<aside class="about no-print" data-about-of="second"[\s\S]*?<\/aside>\n\n/, "");
  assert.match(aboutLines(noBlock).join("\n"), /^second  work\/index\.html  no about block: add <aside class="about no-print" data-about-of="second" data-ss-id="second-about">/m);
  const quoted = aboutLines(ABOUT_FILLED.replace("for owners who check once a month", "so owners never miss a mooring fee"), "ask: Make sure owners never miss a mooring fee again\n<!-- end brief -->\n");
  assert.deepEqual(quoted.map((l) => l.split("  ")[0]), ["first"], quoted.join("\n"));
  assert.match(quoted[0], /its about block quotes the request \("owners never miss a mooring fee"\): say what the direction does in your own words$/);
  // A page made before about blocks has neither the blocks nor the script that numbers them.
  const older = BASE.replace(/<aside class="about[\s\S]*?<\/aside>\n\n/g, "").replace(/\/\* about: each[\s\S]*?\/\* about: done \*\/\n/, "");
  assert.deepEqual(aboutLines(older), [], "a page made before about blocks isn't asked for them");
  const none = ABOUT_FILLED.replace(/<aside class="about[\s\S]*?<\/aside>\n\n/g, "");
  assert.deepEqual(aboutLines(none).map((l) => l.split("  ").filter((x, i) => i !== 1).join("  ").replace(/:.*/, "")), ["first  no about block", "second  no about block", "third  no about block"], "a page whose script stays but whose blocks are all gone");
  const second = ABOUT_FILLED.match(/<aside class="about no-print" data-about-of="second"[\s\S]*?<\/aside>\n\n/)[0];
  const outside = ABOUT_FILLED.replace(second, "").replace("</section>\n\n</div>\n", `</section>\n\n</div>\n\n${second}`);
  assert.match(aboutLines(outside).join("\n"), /^second  work\/index\.html:\d+  its about block is outside the canvas area, where it doesn't show: move it to the start of <div data-ss-canvas-area>$/m);
  const loose = ABOUT_FILLED.replace('<ol class="about-frames" data-ss-id="third-about-frames">', '<ol data-ss-id="third-about-frames">');
  assert.deepEqual(aboutLines(loose).map((l) => l.replace(/  work\/index\.html:\d+  /, "  ").replace(/:.*/, "")), ["third  no caption for the frame direction-third"], "a caption outside the numbered list isn't one");
  const clash = ABOUT_FILLED.replaceAll("second", "first-about");
  assert.match(aboutLines(clash).join("\n"), /^first-about  work\/index\.html  its slug is first's about block's part name: give it another slug$/m);
});

test("an image comes from work/assets/, has an alt and a Generated mark; one over 1 MB is named", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work", "assets"), { recursive: true });
    fs.mkdirSync(path.join(folder, "draw", "first"), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE);
    fs.writeFileSync(path.join(folder, "work", "assets", "first-1.jpg"), Buffer.alloc(2048));
    const part = (body) => fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), `<!-- status: First: top -->\n${body}\n`);
    const lines = () => spawnSync(process.execPath, [CHECK, "-C", folder, "first"], { encoding: "utf8" }).stdout.split("\n").filter((l) => /img|image|alt/.test(l));
    part('<img src="assets/first-1.jpg" alt="A bike under palms" data-ss-id="first-image"><span class="k-sample">Generated photograph</span>');
    assert.deepEqual(lines(), []);
    part('<img src="assets/first-1.jpg" alt="A bike"><span class="k-sample">Sample</span>');
    assert.match(lines().join("\n"), /an image made for it has no mark/);
    part('<img src="https://example.com/bike.jpg" alt="A bike"><img src="assets/first-9.jpg" alt="x"><img src="assets/first-1.jpg"><span class="k-sample">Generated photograph</span>');
    const said = lines().join("\n");
    assert.match(said, /comes from another host/);
    assert.match(said, /work\/assets\/first-9\.jpg isn't there/);
    assert.match(said, /has no alt/);
    fs.writeFileSync(path.join(folder, "work", "assets", "big.png"), Buffer.alloc(1100 * 1024));
    const all = spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8" }).stdout;
    assert.match(all, /work\/assets\/big\.png +1100 KB: a revision's read can't bring back a file over 1 MB/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("a heading said twice in one direction is named; the same heading in two directions is not", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"), { recursive: true });
    for (const d of ["first", "second"]) fs.mkdirSync(path.join(folder, "draw", d), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE);
    const said = () => spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8" }).stdout.split("\n").filter((l) => /said twice/.test(l));
    fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), "<!-- status: First: top -->\n<h2>Less admin. More time afloat.</h2>\n");
    fs.writeFileSync(path.join(folder, "draw", "second", "01.html"), "<!-- status: Second: top -->\n<h2>Less admin. More time afloat.</h2>\n");
    assert.deepEqual(said(), []);
    fs.writeFileSync(path.join(folder, "draw", "first", "02.html"), "<!-- status: First: sign up -->\n<h3>Less admin. <em>More time afloat.</em></h3>\n");
    const lines = said();
    assert.equal(lines.length, 1, lines.join(" | "));
    assert.match(lines[0], /^first +draw\/first\/02\.html:2 +the heading "Less admin. More time afloat." is said twice \(also draw\/first\/01\.html:2\)/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("a prototype's phone screens are one flow: facts across the flow, one Sample tag, no about blocks, a state a script reads", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"), { recursive: true });
    const screen = (slug, x) => `<section class="direction" data-ss-frame="phone" data-ss-section data-ss-id="direction-${slug}" data-ss-thing="direction/${slug}" data-ss-label="${slug}" data-line="One step of the booking." data-ss-x="${x}" data-ss-y="0"><!-- part:${slug} --><!-- /part:${slug} --></section>`;
    const flow = BASE.replace(/<section class="direction"[\s\S]*?<\/section>\n*/g, "").replace(/<aside class="about[\s\S]*?<\/aside>\n*/g, "")
      .replace(/(<div data-ss-canvas-area[^>]*>)/, `$1\n${screen("dates", 0)}\n${screen("bike", 470)}`);
    fs.writeFileSync(path.join(folder, "work", "index.html"), flow);
    fs.mkdirSync(path.join(folder, "draw", "dates"), { recursive: true });
    fs.mkdirSync(path.join(folder, "draw", "bike"), { recursive: true });
    fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), "ask: A booking flow for Dune Rider.\nfact: Dune Rider\nfact: Fat-tyre\nfact: deposit\nsample: the deposit amount\n<!-- end brief -->\n");
    fs.writeFileSync(path.join(folder, "draw", "dates", "01.html"), '<!-- status: Dates: top -->\n<h1 data-ss-id="dates-title">Dune Rider: pick your dates</h1>\n');
    fs.writeFileSync(path.join(folder, "draw", "bike", "01.html"), '<!-- status: Bike: top -->\n<h1 data-ss-id="bike-title">City or Fat-tyre</h1><p data-ss-id="bike-deposit">A deposit holds it <span class="k-sample">Sample</span></p>\n');
    const run = () => spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8" }).stdout;
    const out = run();
    assert.doesNotMatch(out, /missing fact|no Sample tag|about block/, out);
    fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), "ask: A booking flow for Dune Rider.\nfact: Dune Rider\nfact: helmet included\n<!-- end brief -->\n");
    const lines = run().split("\n").filter((l) => /missing fact/.test(l));
    assert.equal(lines.length, 1, lines.join(" | "));
    assert.match(lines[0], /^flow +draw\/bike\/01\.html +missing fact: "helmet included": no screen shows it/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("CSS that breaks words anywhere is named; nowrap still is", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"), { recursive: true });
    fs.mkdirSync(path.join(folder, "draw", "first"), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE);
    fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), '<!-- status: First: notes -->\n<style>\n[data-ss-id="direction-first"] .note { overflow-wrap: anywhere; }\n[data-ss-id="direction-first"] .tag { word-break: break-all; }\n[data-ss-id="direction-first"] .ok { overflow-wrap: break-word; }\n</style>\n');
    const out = spawnSync(process.execPath, [CHECK, "-C", folder, "first"], { encoding: "utf8" }).stdout.split("\n").filter((l) => /mid-word/.test(l));
    assert.equal(out.length, 2, out.join(" | "));
    assert.match(out[0], /overflow-wrap: anywhere in "\[data-ss-id="direction-first"\] \.note" breaks words mid-word/);
    assert.match(out[1], /word-break: break-all/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("an app: line in the brief turns the app's own pair under 4.5:1 into a note; without it the pair fails", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"), { recursive: true });
    fs.mkdirSync(path.join(folder, "draw", "first"), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE.replace("</head>", '<style>[data-ss-id="direction-first"] { --brand-ground: #f1f5f9; --brand-muted: #64748b; }</style></head>'));
    fs.writeFileSync(path.join(folder, "draw", "DESIGN.md"), "Taken from styles/globals.css\n");
    fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), "<!-- status: First: top -->\n<p>Billing</p>\n");
    const run = () => spawnSync(process.execPath, [CHECK, "-C", folder, "first"], { encoding: "utf8" }).stdout;
    const failing = run().split("\n").filter((l) => /contrast/.test(l));
    assert.ok(failing.length >= 1, "the pair fails without the line");
    assert.match(failing[0], /^first +tokens +contrast 4\.\d:1 for muted text on the ground .*or, when these are the app's own values, add the brief line app: --brand-muted #64748b on --brand-ground #[0-9a-f]{6}/);
    const pairs = failing.map((l) => l.match(/add the brief line (app: --[a-z-]+ #[0-9a-f]+ on --[a-z-]+ #[0-9a-f]+)/)[1]);
    fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), `ask: Billing for taxonomy.\n${pairs.join("\n")}\n<!-- end brief -->\n`);
    const out = run();
    assert.doesNotMatch(out, /^first +tokens +contrast/m);
    assert.equal(out.split("\n").filter((l) => /^note: contrast .* in first: the app's own pair \(the brief's app: line\), kept as the app has it/.test(l)).length, pairs.length);
    // The design's colour, changed from the app's (here to 1.3:1): the line no longer covers it, and it fails.
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE.replace("</head>", '<style>[data-ss-id="direction-first"] { --brand-muted: #e2e8f0 !important; }</style></head>'));
    fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), '<!-- status: First: top -->\n<style>[data-ss-id="direction-first"] { --brand-muted: #e2e8f0; }</style><p>Billing</p>\n');
    assert.match(run(), /^first +tokens +contrast 1\.\d:1 for muted text on the ground/m);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("a part that changes the lead's tokens, or names a face the lead's stacks don't, is named once per part", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"), { recursive: true });
    fs.mkdirSync(path.join(folder, "draw", "first"), { recursive: true });
    fs.writeFileSync(path.join(folder, "work", "index.html"), BASE);
    const lead = BASE.match(/\[data-ss-id="direction-first"\]\s*\{[^}]*\}/)[0];
    const ground = lead.match(/--brand-ground:\s*([^;]+);/)[1].trim(), display = lead.match(/--font-display:\s*([^;]+);/)[1].trim();
    fs.writeFileSync(path.join(folder, "draw", "frame.html"), BASE);
    const said = (part) => { fs.writeFileSync(path.join(folder, "draw", "first", "01.html"), `<!-- status: First: top -->\n${part}\n`); return spawnSync(process.execPath, [CHECK, "-C", folder, "first"], { encoding: "utf8" }).stdout.split("\n").filter((l) => /a part sets/.test(l)); };
    // The lead's own values again, and its own faces by name: fine.
    assert.deepEqual(said(`<style>[data-ss-id="direction-first"] { --brand-ground: ${ground}; --font-display: ${display}; } .t { font-family: ${display.split(",")[0]}, serif; }</style>`), []);
    // A new ground and a new face: one line each, naming what changed.
    const lines = said('<style>[data-ss-id="direction-first"] { --brand-ground: #f4f1e8; --brand-ink: #111; } .first-title { font-family: Impact, sans-serif; } .first-note { font-family: "Impact"; }</style>');
    assert.equal(lines.length, 2, lines.join(" | "));
    assert.match(lines.join("\n"), /a part sets --brand-ground to #f4f1e8, --brand-ink to #111, not the lead's/);
    assert.match(lines.join("\n"), /a part sets font-family "impact", a face the lead's tokens don't name/);
    // A face alone (no token set), the lead's or a new one, and a new face in the font shorthand.
    assert.deepEqual(said(`<style>.t { font-family: ${display.split(",")[0]}, serif; }</style>`), []);
    assert.equal(said("<style>.t { font-family: Impact, sans-serif; }</style>").length, 1);
    assert.match(said("<style>.t { font: 700 32px/1.1 Impact, sans-serif; }</style>").join(""), /a part sets font-family "impact"/);
    assert.deepEqual(said("<style>.t { font: 700 32px/1.1 var(--font-display); }</style>"), []);
    assert.deepEqual(said("<style>.t { font-family: var(--font-body), Arial, sans-serif; }</style>"), []);
    assert.match(said("<style>.t { font-family: var(--hero-face, Impact), sans-serif; }</style>").join(""), /a part sets font-family "impact"/);
    assert.match(said("<style>.t { font: medium Impact, sans-serif; }</style>").join(""), /a part sets font-family "impact"/);
    assert.deepEqual(said("<style>.t { font-family: var(--font-display, Impact); }</style>"), []);
    assert.match(said("<style>.t { font: 700 clamp(2rem, 4vw, 3rem)/1 Impact; }</style>").join(""), /a part sets font-family "impact"/);
    assert.match(said("<style>.t { font: 700 calc(1rem + min(2vw, 12px))/1.1 Impact, sans-serif; }</style>").join(""), /a part sets font-family "impact"/);
    assert.deepEqual(said("<style>.t { font: 700 clamp(2rem, 4vw, 3rem)/1 var(--font-display); }</style>"), []);
    for (const size of ["8cqw", "6vmin", "10dvh", "3lh"]) assert.match(said(`<style>.t { font: 700 ${size}/1 Impact; }</style>`).join(""), /a part sets font-family "impact"/, size);
    assert.match(said(`<style>.t { font: italic 600 2rem/1 "Cal Sans", serif; }</style>`).join(""), /a part sets font-family "cal sans"/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("an object is marked data-object: its frames skip the phone's width rules, and its facts count across it and its views of any size", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "check-test-"));
  try {
    fs.mkdirSync(path.join(folder, "work"), { recursive: true });
    const sec = (slug, frame, y, of = "", object = false) => `<section class="direction"${object ? " data-object" : ""}${of ? ` data-view-of="${of}"` : ""} data-ss-frame="${frame}" data-ss-section data-ss-id="direction-${slug}" data-ss-thing="direction/${slug}" data-ss-label="${slug}" data-ss-x="0" data-ss-y="${y}"><!-- part:${slug} --><!-- /part:${slug} --></section>`;
    const page = (frame, object, label = "1320x440") => BASE.replace(/<section class="direction"[\s\S]*?<\/section>\n*/g, "").replace(/<aside class="about[\s\S]*?<\/aside>\n*/g, "")
      .replace(/(<div data-ss-canvas-area[^>]*>)/, `$1\n${sec("tub", frame, 0, "", object)}\n${sec("tub-label", label, 1096, "tub")}`);
    for (const slug of ["tub", "tub-label"]) fs.mkdirSync(path.join(folder, "draw", slug), { recursive: true });
    fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), "ask: A 500 g creatine tub.\nfact: Creapure\nfact: 500 g\nfact: Take 3 g daily\n<!-- end brief -->\n");
    fs.writeFileSync(path.join(folder, "draw", "tub", "01.html"), '<!-- status: Tub: front -->\n<style>.tub-body { width: 600px; }</style>\n<div class="tub-body" data-ss-id="tub-front"><h2>Creapure</h2><p>500 g</p></div>\n');
    fs.writeFileSync(path.join(folder, "draw", "tub-label", "01.html"), '<!-- status: Tub: label -->\n<style>.tub-label-wrap { width: 1320px; }</style>\n<div class="tub-label-wrap" data-ss-id="tub-label-back"><p>Take 3 g daily</p></div>\n');
    const run = (...a) => { fs.writeFileSync(path.join(folder, "work", "index.html"), page(...a)); return spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 }).stdout; };
    const object = run("1000x1000", true);
    assert.doesNotMatch(object, /missing fact|wider than a phone/, object);
    // A small flat label (60 x 40 mm is 240x160) is still the object's: its facts count with the rest.
    const small = run("1000x1000", true, "240x160");
    assert.doesNotMatch(small, /missing fact/, small);
    // The same parts unmarked are a web page, whatever the frame: a desktop frame, or a web screen of a set size
    // (800x600). The width rule holds, and each frame needs every fact.
    for (const frame of ["desktop", "800x600", "1000x1000"]) {
      const web = run(frame, false);
      assert.match(web, /^tub .*width: 600px in "\.tub-body" is wider than a phone/m, `${frame}\n${web}`);
      assert.match(web, /^tub .*missing fact: "Take 3 g daily"/m, `${frame}\n${web}`);
    }
    // A round's version of the object (fold.js round carries data-object) counts its facts with its parent's views.
    fs.mkdirSync(path.join(folder, "draw", "calmer"), { recursive: true });
    fs.writeFileSync(path.join(folder, "draw", "calmer", "01.html"), '<!-- status: Calmer: front -->\n<style>.calmer-body { width: 600px; }</style>\n<div class="calmer-body" data-ss-id="calmer-front"><h2>Creapure</h2><p>500 g</p></div>\n');
    const version = (object) => { fs.writeFileSync(path.join(folder, "work", "index.html"), page("1000x1000", true).replace('<section class="direction" data-view-of', () => `${sec("calmer", "1000x1000", 2000, "", false).replace('class="direction"', `class="direction"${object ? " data-object" : ""} data-version-of="tub"`)}\n<section class="direction" data-view-of`)); return spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 }).stdout; };
    const marked = version(true);
    assert.doesNotMatch(marked, /^calmer .*(missing fact|wider than a phone)/m, marked);
    assert.match(version(false), /^calmer .*missing fact: "Take 3 g daily"/m);
    // A round on that version (tub, then calmer, then bold) still finds tub's views; a chain that comes round on
    // itself (a and b each a version of the other) ends, with each fact asked of the frame alone.
    fs.mkdirSync(path.join(folder, "draw", "bold"), { recursive: true });
    fs.writeFileSync(path.join(folder, "draw", "bold", "01.html"), '<!-- status: Bold: front -->\n<div data-ss-id="bold-front"><h2>Creapure</h2><p>500 g</p></div>\n');
    const versioned = (slug, of) => sec(slug, "1000x1000", 2000, "", false).replace('class="direction"', `class="direction" data-object data-version-of="${of}"`);
    const third = (chain) => { fs.writeFileSync(path.join(folder, "work", "index.html"), page("1000x1000", true).replace('<section class="direction" data-view-of', () => `${chain.map(([s, o]) => versioned(s, o)).join("\n")}\n<section class="direction" data-view-of`)); return spawnSync(process.execPath, [CHECK, "-C", folder], { encoding: "utf8", timeout: 20000 }).stdout; };
    const out = third([["calmer", "tub"], ["bold", "calmer"]]);
    assert.doesNotMatch(out, /^(calmer|bold) .*missing fact/m, out);
    const loop = third([["calmer", "bold"], ["bold", "calmer"]]);
    assert.match(loop, /^bold .*missing fact: "Take 3 g daily"/m, loop);
    fs.rmSync(path.join(folder, "draw", "bold"), { recursive: true, force: true });
    fs.rmSync(path.join(folder, "draw", "calmer"), { recursive: true, force: true });
    fs.writeFileSync(path.join(folder, "draw", "BRIEF.md"), "ask: A 500 g creatine tub.\nfact: Creapure\nfact: 60 servings\n<!-- end brief -->\n");
    const lines = run("1000x1000", true).split("\n").filter((l) => /missing fact/.test(l));
    assert.equal(lines.length, 1, lines.join(" | "));
    assert.match(lines[0], /^tub .*missing fact: "60 servings"/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

// The layout check's cut fault: words past the box that hides them, unless the browser draws a sign of the cut.
test("words a box hides are a cut fault, unless they are a scroll away or the box draws an ellipsis or a clamp's marker there", () => {
  const src = BASE.slice(BASE.indexOf("      const cuts = ("), BASE.indexOf("      // A line clamp draws its marker"));
  const { cuts, marked } = require("vm").runInNewContext(`const k = 1;\n${src}\n({ cuts, marked })`);
  const box = { left: 0, right: 140, top: 0, bottom: 44 }, wide = [{ left: 0, right: 400, top: 0, bottom: 22 }], before = [{ left: -200, right: 120, top: 0, bottom: 22 }];
  const tall = [{ left: 0, right: 120, top: 0, bottom: 22 }, { left: 0, right: 120, top: 66, bottom: 88 }];
  const style = (o) => ({ overflowX: "hidden", overflowY: "hidden", textOverflow: "clip", display: "block", direction: "ltr", ...o });
  const dots = style({ textOverflow: "ellipsis" });
  assert.equal(cuts(style({}), box, wide, 5, {}, false), true, "one line past the side, no sign of it");
  assert.equal(cuts(dots, box, wide, 5, marked(dots, true), false), false, "an ellipsis at the lines' end");
  assert.equal(cuts(dots, box, before, 5, marked(dots, true), false), true, "but not at their start");
  assert.equal(cuts(dots, box, wide, 5, marked(dots, false), false), true, "nor on a block inside the box");
  for (const display of ["flex", "inline-flex", "grid"]) assert.equal(cuts(dots, box, wide, 5, marked({ ...dots, display }, true), false), true, `nor on a ${display} box, which draws none`);
  assert.equal(cuts(dots, box, before, 5, marked({ ...dots, direction: "rtl" }, true), false), false, "right to left, the end is the left");
  assert.equal(cuts(dots, box, before, 5, marked({ ...dots, textOverflow: "ellipsis clip" }, true), false), false, "two values: left, then right");
  assert.equal(cuts(style({}), box, tall, 5, {}, false), true, "lines past the end, no sign of it");
  assert.equal(cuts(style({}), box, tall, 5, {}, true), false, "a clamp's marker on the last line kept");
  assert.equal(cuts(style({}), box, [{ left: 0, right: 120, top: -30, bottom: -8 }], 5, {}, true), true, "a clamp says nothing of words above the box");
  assert.equal(cuts(style({ overflowX: "auto", overflowY: "auto" }), box, wide.concat(tall), 5, {}, false), false, "a box that scrolls: its words are a scroll away");
  assert.equal(cuts(style({ overflowX: "scroll", overflowY: "hidden" }), box, wide, 5, {}, false), false, "scrolled to at the side");
  assert.equal(cuts(style({ overflowX: "scroll", overflowY: "hidden" }), box, tall, 5, {}, false), true, "but hidden at the end");
  assert.equal(cuts(style({ overflowX: "clip", overflowY: "clip" }), box, wide, 5, {}, false), true, "clip loses them as hidden does");
  assert.equal(cuts(style({ overflowX: "visible", overflowY: "visible" }), box, wide.concat(tall), 5, {}, false), false, "a box that clips nothing");
  const STARTER = fs.readFileSync(path.join(__dirname, "..", "design", "assets", "starter.html"), "utf8");
  for (const page of [BASE, STARTER]) assert.ok(page.includes("if (cuts(o, c, spans, over, marked(o, own), clamps(x, o, c, spans, over))) fault('cut'"), "the check uses them, in base and starter");
});

// The same in a browser, as the save's pictures run it: a page of truncated and cut words, opened with ?ss-check.
test("in Chromium the check calls only the cuts with no sign of them cut off", { skip: !process.env.SS_PLAYWRIGHT && "set SS_PLAYWRIGHT to a playwright-core folder" }, async () => {
  const { chromium } = require(process.env.SS_PLAYWRIGHT);
  const T = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen";
  const one = "width:140px;white-space:nowrap;overflow:hidden", clamp = "width:200px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden";
  const rows = {
    dots: [`${one};text-overflow:ellipsis`, false], clamp: [clamp, false], "scroll-x": ["width:140px;white-space:nowrap;overflow-x:auto", false],
    "scroll-y": ["width:200px;height:40px;overflow-y:scroll", false], side: [one, true], clipped: ["width:140px;white-space:nowrap;overflow:clip", true],
    end: ["width:200px;height:40px;overflow:hidden", true], "flex-dots": [`${one};display:flex;text-overflow:ellipsis`, true],
    "idle-clamp": ["width:200px;height:40px;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2", true],
    "flow-clamp": ["width:200px;height:40px;display:flow-root;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2", true],
    "short-clamp": [`${clamp};height:20px`, true],
  };
  const body = Object.entries(rows).map(([id, [css]]) => `<p id="${id}" style="margin:0 0 20px;font:16px/20px sans-serif;${css}">${T}</p>`).join("\n")
    + `\n<span style="display:inline-block;max-width:90px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis"><b id="pill">Personal account of a long name</b></span>`;
  const STARTER = fs.readFileSync(path.join(__dirname, "..", "design", "assets", "starter.html"), "utf8"), at = "<div data-ss-canvas-area>\n\n";
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "ss-cut-")), file = path.join(dir, "index.html");
  fs.writeFileSync(file, STARTER.replace(at, `${at}<section class="direction" data-ss-id="direction-cuts" data-ss-label="Cuts"><div style="padding:24px">${body}</div></section>\n\n`));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), cut = new Set();
    page.on("request", (r) => { const m = decodeURIComponent(r.url()).match(/ss-fault\/cuts\/cut\/[a-z]+#([\w-]+)/); if (m) cut.add(m[1]); });
    await page.goto(require("url").pathToFileURL(file).href + "?ss-check");
    await page.waitForTimeout(3000);
    assert.deepEqual([...cut].sort(), Object.keys(rows).filter((id) => rows[id][1]).sort(), "cut: only words hidden with no sign");
  } finally { await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

test("each <style> in base.html closes every rule it opens, so no block swallows the rules after it", () => {
  for (const [, css] of BASE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.equal(bare.split("{").length, bare.split("}").length);
  }
});
