// The page a Shepherd turn copies (design/assets/shepherd.html): made from base.html, and still a starter page.
// Run with `node --test test/shepherd.test.js`.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { make } = require("../tools/shepherd.js");

const ASSETS = path.join(__dirname, "..", "design", "assets");
const BASE = fs.readFileSync(path.join(ASSETS, "base.html"), "utf8");
const PAGE = fs.readFileSync(path.join(ASSETS, "shepherd.html"), "utf8");
const scripts = (html) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

test("shepherd.html is what tools/shepherd.js makes from base.html", () => {
  assert.equal(PAGE, make(BASE), "run node tools/shepherd.js after changing base.html");
});

test("it fits in one use_skill read and keeps the starter's metas, with no ss-workspace and no Export", () => {
  assert.ok([...PAGE].length <= 37500, `${[...PAGE].length} characters`);
  for (const meta of ['<meta name="ss-chat" content="open">', '<meta name="ss-canvas-focus" content="all">'])
    assert.ok(PAGE.includes(meta), meta);
  assert.doesNotMatch(PAGE, /<meta name="ss-canvas"[ >]/, "no whole-page canvas meta");
  assert.match(PAGE, /\n<div data-ss-canvas-area>\n\n<aside class="about[\s\S]*<\/aside>\n\n<section class="direction"[\s\S]*<\/section>\n\n<\/div>\n/, "the directions are in the canvas area");
  assert.doesNotMatch(PAGE, /ss-workspace/);
  assert.doesNotMatch(PAGE, /class="export|switcher-views|ss-check/);
  assert.ok(PAGE.endsWith("<!-- design: end -->\n</body>\n</html>\n"));
});

test("its bar, tokens and sections are base.html's", () => {
  for (const cls of ["frame-back", "switcher-tabs", "tweaks-body", "data-tweaks-keep", "frame-use", "frame-round", "switcher-line", "switcher-answers"])
    assert.ok(PAGE.includes(cls), cls);
  const sections = (html) => [...html.matchAll(/^<section class="direction"[\s\S]*?^<\/section>$/gm)].map((m) => m[0]);
  assert.equal(sections(PAGE).length, 3);
  assert.deepEqual(sections(PAGE), sections(BASE));
  for (const slug of ["first", "second", "third"]) assert.ok(PAGE.includes(`<!-- part:${slug} -->`) && PAGE.includes(`<!-- /part:${slug} -->`), slug);
});

test("its scripts parse, declare nothing at their top, and keep the switcher's marks for fold.js kit", () => {
  const all = scripts(PAGE);
  assert.equal(all.length, 1);
  for (const src of all) {
    const tab = vm.createContext({});
    for (let n = 0; n < 2; n++) assert.throws(() => vm.runInContext(`throw 0;\n${src}`, tab), (e) => e === 0, "a second run declares a name again");
  }
  assert.equal(PAGE.split("/* switcher: start */").length, 3, "one span in the styles, one in the script");
  assert.match(all[0], /function ssControls\(\)/);
  assert.match(all[0], /function ssDraw\(fn\)/);
});

test("it keeps the rule that hides the card menu on the drawing, behind an open direction and for a single direction", () => {
  const rule = /section\.direction :is\(\.use-this,\.card-menu\),html:has\(\.frame-back:not\(\[hidden\]\)\) :is\(\.use-this,\.card-menu\),html:not\(:has\(section\.direction:not\(\[data-view-of\]\) ~ section\.direction:not\(\[data-view-of\]\)\)\) :is\(\.use-this,\.card-menu\)\{display:none;\}/;
  assert.match(PAGE, rule);
  assert.doesNotMatch(PAGE.slice(0, PAGE.indexOf("</style>")), /\.direction\[data-view-of\]/);
});

test("the questions card comes first in the body, within the first 4,000 characters, above the canvas area, with its button off", () => {
  const body = PAGE.indexOf("<body>"), card = PAGE.indexOf('<div class="ss-questions');
  assert.ok(body > 0 && card > body && PAGE.slice(body + 6, card).trim() === "", "the card is the body's first element");
  const end = PAGE.indexOf("</div>", card) + 6;
  assert.ok(end <= 4000, `the card ends at ${end}`);
  const tag = PAGE.slice(card, PAGE.indexOf(">", card));
  for (const a of ['data-ss-id="design-questions"', 'data-ss-comments="off"']) assert.ok(tag.includes(a), a);
  assert.ok(!tag.includes("data-ss-canvas"), "a block of the page, not of the canvas");
  assert.ok(card < PAGE.indexOf("<div data-ss-canvas-area>"), "above the canvas area");
  assert.match(PAGE.slice(card, end), /<button type="button" class="ss-start" data-ss-say="" disabled>Getting ready…<\/button>/);
  assert.ok(PAGE.indexOf(".ss-questions{") < card, "its styles come before it");
  assert.match(PAGE, /\.ss-questions\[hidden\]\{display:none;\}/);
});

// A small stand-in for the card's DOM: two fieldsets as the example has them, a button, and the card's listeners.
function cardTab() {
  const input = (type, name, value, checked) => ({ type, name, value, checked, disabled: false });
  const sets = [
    { legend: "How should it feel?", inputs: [input("radio", "look", "Warm and homely", true), input("radio", "look", "Clean and modern", false)] },
    { legend: "What must it show?", inputs: [input("checkbox", "must", "Opening hours", true), input("checkbox", "must", "Prices", true)], text: { type: "text", value: " Allergens ", disabled: false } },
  ];
  const attrs = {};
  let watch = null;
  const go = { dataset: { ssSay: "" }, disabled: true, textContent: "Getting ready…", title: "",
    getAttribute: (n) => (n === "title" ? go.title : n in attrs ? attrs[n] : null), hasAttribute: (n) => n === "title" || n in attrs,
    setAttribute: (n, v) => { if (n === "title") go.title = String(v); else attrs[n] = String(v); if (watch) watch(); },
    removeAttribute: (n) => { delete attrs[n]; }, before: (w) => { why = w; } };
  let why = null;
  const listeners = {};
  const fieldset = (f) => ({
    querySelector: (q) => (q === "legend" ? { textContent: f.legend } : q === 'input[type="text"]' ? f.text || null : null),
    querySelectorAll: (q) => (q === "input:checked" ? f.inputs.filter((i) => i.checked) : []),
  });
  const all = () => sets.flatMap((f) => [...f.inputs, ...(f.text ? [f.text] : [])]);
  const el = { dataset: {},
    querySelector: (q) => (q === ".ss-start" ? go : q === ".ss-why" ? why : null),
    querySelectorAll: (q) => (q === "fieldset" ? sets.map(fieldset) : q === "input, .ss-start" ? [...all(), go] : []),
    addEventListener: (t, fn) => { listeners[t] = fn; } };
  const document = { querySelector: (q) => (q === ".ss-questions" ? el : null),
    createElement: () => ({ textContent: "", className: "", setAttribute(n, v) { this[n] = v; } }) };
  // Timers: a tap's (0 ms) runs at once, longer ones wait for later().
  const waiting = [];
  const window = { parent: {}, MutationObserver: function (fn) { this.observe = () => { watch = fn; }; } };
  const tab = vm.createContext({ document, window, setTimeout: (fn, ms) => (ms ? waiting.push(fn) : fn()) });
  const js = scripts(PAGE)[0].match(/\/\* questions: start \*\/[\s\S]*?\/\* questions: end \*\//)[0];
  const run = () => vm.runInContext(js, tab);
  // A tap: the card's listener first, then the viewer's on the document, unless the card stopped it.
  const press = () => { let on = true; listeners.click({ target: { closest: (q) => (q === ".ss-start" ? go : null) }, stopPropagation: () => { on = false; } }); return on; };
  // The viewer's refusal (chat-actions.ts): the button's title is its reason for 1.5 s, its own kept in data-ss-title.
  const refuse = (text) => {
    if (!go.hasAttribute("data-ss-title")) go.setAttribute("data-ss-title", go.title);
    go.setAttribute("title", text);
    listeners["ss:say-refused"]({ detail: { why: text } });
  };
  const restore = () => { go.setAttribute("title", go.getAttribute("data-ss-title")); go.removeAttribute("data-ss-title"); };
  const later = () => waiting.splice(0).forEach((fn) => fn());
  return { sets, go, el, attrs, listeners, all, run, press, refuse, restore, later, why: () => why };
}

test("the page's script turns the button on and says every answer in one line, and the card hides on the turn's edit", () => {
  const card = PAGE.match(/<div class="ss-questions[\s\S]*?\n<\/div>/)[0];
  const t = cardTab();
  t.run();
  assert.equal(t.go.disabled, false);
  assert.equal(t.go.textContent, "Start designing");
  assert.equal(t.go.dataset.ssSay, "Start designing with my answers. How should it feel? Warm and homely · What must it show? Opening hours, Prices, Allergens");
  t.sets[0].inputs[0].checked = false; t.sets[0].inputs[1].checked = true; t.listeners.change();
  assert.match(t.go.dataset.ssSay, /How should it feel\? Clean and modern/);
  t.press();
  assert.ok("sent" in t.el.dataset);
  assert.equal(t.go.textContent, "Designing… the directions come next");
  assert.ok(t.all().every((i) => i.disabled), "every toggle and the button are off once sent");
  t.run();
  assert.equal(t.go.textContent, "Designing… the directions come next", "a second run leaves a sent card as it is");
  assert.match(card, /<div class="ss-questions no-print"/, "shepherd.md's turn 2 hides it by writing hidden before class");
});

test("a say the viewer refuses opens the card again with the picks kept and the reason shown, and a retry sends", () => {
  const t = cardTab();
  t.run();
  t.sets[0].inputs[0].checked = false; t.sets[0].inputs[1].checked = true; t.listeners.change();
  const line = t.go.dataset.ssSay;
  t.press();
  assert.ok("sent" in t.el.dataset);
  t.refuse("Not sent: you typed or clicked outside the page just now. Tap again in a few seconds.");
  assert.ok(!("sent" in t.el.dataset), "the card is open again");
  assert.ok(t.all().every((i) => i === t.go || !i.disabled), "the toggles are on");
  assert.equal(t.go.disabled, true, "the button waits while the viewer shows its reason in the title");
  assert.equal(t.go.textContent, "Start designing");
  assert.equal(t.press(), false, "a tap that gets through anyway never reaches the viewer, which would only fill the chat box");
  assert.ok(!("sent" in t.el.dataset), "and the card doesn't lock");
  t.restore();
  assert.equal(t.go.disabled, false, "the button is on once the title is the line again");
  assert.equal(t.why().textContent, "Not sent: you typed or clicked outside the page just now. Tap again in a few seconds.");
  assert.equal(t.why().role, "status");
  assert.equal(t.sets[0].inputs[1].checked, true, "the picks are kept");
  assert.equal(t.go.dataset.ssSay, line, "the button says the same answers");
  t.press();
  assert.ok("sent" in t.el.dataset, "a retry sends");
  assert.equal(t.why().textContent, "", "the reason goes once it's sent");
  assert.equal(t.go.textContent, "Designing… the directions come next");
});

test("answers changed while the viewer shows a refusal are what its title comes back to, so the retry sends them", () => {
  const t = cardTab();
  t.run();
  t.press();
  t.refuse("Not sent: you typed or clicked outside the page just now. Tap again in a few seconds.");
  t.sets[0].inputs[0].checked = false; t.sets[0].inputs[1].checked = true; t.listeners.change();
  assert.match(t.go.dataset.ssSay, /Clean and modern/);
  assert.equal(t.go.disabled, true);
  t.restore();
  assert.equal(t.go.title, t.go.dataset.ssSay, "the viewer puts back the new line, not the old one");
  assert.equal(t.go.disabled, false);
  assert.equal(t.press(), true);
  assert.ok("sent" in t.el.dataset);
});

test("with no observer, the button comes back on after the refusal's moment", () => {
  const t = cardTab();
  t.run();
  t.press();
  t.refuse("Not sent.");
  t.go.title = t.go.getAttribute("data-ss-title"); // put back without an attribute write
  assert.equal(t.go.disabled, true);
  t.later();
  assert.equal(t.go.disabled, false);
});

test("a tap the viewer greys (it can't take a say) leaves the card open with the viewer's reason", () => {
  const t = cardTab();
  t.run();
  t.attrs["aria-disabled"] = "true";
  t.go.title = "Turn on page actions to send";
  t.press();
  assert.ok(!("sent" in t.el.dataset));
  assert.ok(t.all().every((i) => !i.disabled));
  assert.equal(t.why().textContent, "Turn on page actions to send");
});

test("while the card shows, the bar and the canvas area (its frames and labels with it) are hidden; its styles come first", () => {
  const head = PAGE.slice(0, PAGE.indexOf('<div class="ss-questions'));
  const rule = head.match(/body:has\(>\.ss-questions:not\(\[hidden\]\)\)>:is\(([^)]*)\)\{display:none!important;\}/);
  assert.ok(rule, "the hiding rule is in the card's own styles");
  for (const s of [".switcher", "[data-ss-canvas-area]"]) assert.ok(rule[1].split(",").includes(s), s);
  assert.doesNotMatch(rule[1], /ss-questions/, "never the card itself");
});

test("each section runs from its opening tag to the </section> after its own part marker, as shepherd.md says to match it", () => {
  const md = fs.readFileSync(path.join(__dirname, "..", "design", "references", "shepherd.md"), "utf8");
  for (const n of ["first", "second", "third"]) {
    const whole = new RegExp(`<section class="direction"[^>]*data-ss-id="direction-${n}"[\\s\\S]*?<!-- /part:${n} -->\\n</section>`, "g");
    const found = PAGE.match(whole) || [];
    assert.equal(found.length, 1, n);
    assert.doesNotMatch(found[0].slice(1), /<section/, `${n} holds no other section`);
    assert.ok(md.includes(`<!-- /part:${n} -->`), `shepherd.md names ${n}'s own marker`);
  }
});

// 24 Dec 2026: "Another round of Warm Editorial" in a Shepherd turn redrew Warm Editorial in place, since shepherd.md
// had no round of its own and revise.md's is fold.js's.
test("a Shepherd turn's round adds a row where fold.js round puts one, and never touches the direction it came from", () => {
  const read = (p) => fs.readFileSync(path.join(__dirname, "..", "design", p), "utf8");
  const md = read("references/shepherd.md"), fold = read("assets/fold.js");
  const round = md.slice(md.indexOf("## Another round"), md.indexOf("## Through the MCP"));
  assert.match(round, /never redraw it in place/);
  assert.match(round, /Three, or the number they name \(1 to 5\)/);
  // The same places as fold.js: the gap under the lowest frame, the about block's lift, the gap between frames.
  const [, row, frame] = fold.match(/const ROW_GAP = (\d+), FRAME_GAP = (\d+);/).map(Number), lift = +fold.match(/const ABOUT_LIFT = (\d+);/)[1];
  assert.ok(round.includes(`plus ${row + lift}. On a page with no about blocks, plus ${row}.`), "the row's y");
  assert.ok(round.includes(`width + ${frame} (${1280 + frame} on desktop)`), "the step across");
  assert.ok(round.includes(`its y − ${lift}`), "the about block's y");
  assert.ok(round.includes(`at x 0, 1600 and 3200, y ${800 + row + lift}, and their about blocks at y ${800 + row}`), "the example");
  for (const mark of ["data-version-of=", "data-round=", "data-ss-canvas-area", "<!-- /part:"]) assert.ok(round.includes(mark), mark);
  // SKILL.md, the words every turn has, says it too, and sends a turn with no shell here.
  assert.match(read("SKILL.md"), /"Another round of Night Watch" draws three new versions in a row below it\. Never redraw Night Watch itself\.\*\* With no shell, follow only references\/shepherd\.md, Another round\./);
  assert.match(read("references/revise.md"), /With no shell: references\/shepherd\.md, Another round\./);
});

test("each design keeps the code the canvas shows, and the tabs say it before the name", () => {
  assert.deepEqual([...PAGE.matchAll(/data-ss-label="(\w+)" data-ss-code="(\w+)"/g)].map((m) => [m[1], m[2]]), [["First", "A"], ["Second", "B"], ["Third", "C"]]);
  assert.ok(PAGE.includes("b.textContent = called(d);") && PAGE.includes("textContent !== called(d)"), "drawn and compared the same way");
  const md = fs.readFileSync(path.join(__dirname, "..", "design", "references", "shepherd.md"), "utf8");
  assert.match(md, /Versions of B are B1, B2, B3, and the next round of B goes on at B4; versions of B2 are B2a, B2b, B2c\./);
});

test("Another round says what it does, on the button's title as in the chat, in every menu and on the bar", () => {
  const menus = [...PAGE.matchAll(/class="round" role="menuitem" data-ss-say="([^"]*)" title="([^"]*)"/g)];
  assert.deepEqual(menus.map((m) => m[1]), ["First", "Second", "Third"].map((n) => `Another round of ${n}: 3 more below it`));
  for (const m of menus) assert.equal(m[2], m[1], "the viewer sends only a line the button shows");
  assert.ok(PAGE.includes("round.dataset.ssSay = round.title = 'Another round of ' + label(d) + ': 3 more below it'"));
});

test("on the slim bar, which sits outside the canvas area, Esc on a tab goes Back and a tab's number opens its direction", () => {
  const js = scripts(PAGE)[0].match(/\/\* switcher: start \*\/[\s\S]*?\/\* switcher: end \*\//)[0];
  class El {
    constructor(is = [], data = {}) { this.is = is; this.dataset = data; this.children = []; this.attrs = {}; this.clicks = 0; this.classList = { toggle() {} }; }
    closest(sel) { return sel.split(",").some((p) => this.is.includes(p.trim())) ? this : null; }
    hasAttribute(n) { return n in this.attrs; }
    setAttribute(n, v) { this.attrs[n] = v; }
    toggleAttribute(n, on) { if (on) this.attrs[n] = ""; else delete this.attrs[n]; }
    replaceChildren(...k) { this.children = k; }
    addEventListener() {}
    contains(x) { return x === this; }
    click() { this.clicks++; }
  }
  const dirs = ["first", "second", "third"].map((s) => new El([], { ssId: `direction-${s}`, ssLabel: s }));
  const bar = { ".switcher-tabs": new El(), ".frame-back": new El(), ".switcher": new El(), "[data-ss-canvas-area]": new El() };
  const heard = {}, location = { hash: "" };
  const document = { querySelector: (s) => bar[s] || null, querySelectorAll: (s) => (s === "section.direction:not([data-view-of])" ? dirs : []),
    getElementById: () => null, createElement: () => new El(), addEventListener() {}, body: {} };
  const win = { document, location, history: { replaceState: (a, b, h) => { location.hash = h; } }, CSS: { escape: (s) => s }, HashChangeEvent: class {},
    MutationObserver: class { observe() {} }, addEventListener: (n, f) => (heard[n] = heard[n] || []).push(f), dispatchEvent() {} };
  win.window = win;
  vm.runInNewContext(js, win);
  const tab = new El(["button", "[role=tab]", ".switcher"]);
  const key = (k) => { let taken = false; (heard.keydown || []).forEach((f) => f({ key: k, target: tab, preventDefault: () => { taken = true; } })); return taken; };
  win.ss = { canvas: { open: "direction-second", zoom: 1 } };
  assert.ok(key("Escape"), "Esc is taken");
  assert.equal(bar[".frame-back"].clicks, 1, "and goes Back");
  win.ss = { canvas: { open: null, zoom: 0.3 } };
  assert.equal(key("Escape"), false, "with nothing open, Esc is left alone");
  assert.ok(key("3"));
  assert.equal(location.hash, "#direction-third", "a tab's 3 opens the third direction");
  assert.equal(key("7"), false, "a number with no direction is left alone");
});

test("on the slim bar, a direction open full page shows its about intro whole, every letter kept; on the canvas its line", () => {
  const js = scripts(PAGE)[0].match(/\/\* switcher: start \*\/[\s\S]*?\/\* switcher: end \*\//)[0];
  class El {
    constructor(data = {}) { this.dataset = data; this.children = []; this.attrs = {}; this.classList = { toggle() {} }; this.textContent = ""; }
    hasAttribute(n) { return n in this.attrs; }
    setAttribute(n, v) { this.attrs[n] = v; }
    toggleAttribute(n, on) { if (on) this.attrs[n] = ""; else delete this.attrs[n]; }
    replaceChildren(...k) { this.children = k; }
    addEventListener() {}
    contains(x) { return x === this; }
  }
  const dirs = ["first", "second"].map((s) => new El({ ssId: `direction-${s}`, ssLabel: s, line: `${s}'s line` }));
  const intro = Object.assign(new El(), { textContent: "Night Watch shows the next fee.\n   Press Pay now, or Remind me, to see it." });
  const bar = { ".switcher-tabs": new El(), ".switcher-line": new El(), ".frame-back": new El(), ".switcher": new El(), "[data-ss-canvas-area]": new El(),
    '.about[data-about-of="second"] .about-intro': intro };
  const heard = {}, location = { hash: "" };
  const document = { querySelector: (s) => bar[s] || dirs.find((d) => s === `[data-ss-id="${d.dataset.ssId}"]`) || null,
    querySelectorAll: (s) => (s === "section.direction:not([data-view-of])" ? dirs : []),
    getElementById: () => null, createElement: () => new El(), addEventListener: (n, f) => (heard[n] = heard[n] || []).push(f), body: {} };
  const win = { document, location, history: { replaceState: (a, b, h) => { location.hash = h; } }, CSS: { escape: (s) => s }, HashChangeEvent: class {},
    MutationObserver: class { observe() {} }, addEventListener() {}, dispatchEvent() {} };
  win.window = win;
  vm.runInNewContext(js, win);
  const canvas = (open) => { win.ss = { canvas: { open, zoom: open ? 1 : 0.3 } }; (heard["ss:canvas"] || []).forEach((f) => f()); };
  const line = bar[".switcher-line"];
  canvas(null);
  assert.equal(line.textContent, "first's line", "on the canvas, the line of the direction the address names");
  canvas("direction-second");
  assert.equal(line.textContent, "Night Watch shows the next fee. Press Pay now, or Remind me, to see it.", "open: its intro on one line, every s kept");
  canvas(null);
  assert.equal(line.textContent, "first's line");
});

test("Keep these hides on a bar of states only, and an about block's words take a smaller type rather than run past its foot", () => {
  const hide = '.switcher.switcher .tweaks.tweaks:not(:has(input[data-var]:not([data-kind="switch"], [data-kind="choice"]))) [data-tweaks-keep] { display: none; }';
  assert.ok(BASE.includes(hide), "base.html hides Keep these when every input is a switch or a choice");
  assert.ok(PAGE.includes('.switcher.switcher .tweaks.tweaks:not(:has(input[data-var]:not([data-kind="switch"],[data-kind="choice"]))) [data-tweaks-keep]{display:none;}'), "shepherd.html keeps the rule");
  assert.match(BASE, /\.about \{[^}]*height: 560px;[^}]*justify-content: flex-end;/, "an about block's words sit at its foot, just over its direction");
  assert.match(PAGE, /\.about\{[^}]*justify-content:flex-end;/, "shepherd.html too");
  const lift = ".about > :last-child { margin-bottom: calc(40px / var(--ss-cz, 1) - 120px); }";
  assert.ok(BASE.includes(lift), "the words end about 40 px on screen over the frame at any zoom");
  assert.ok(PAGE.includes(".about > :last-child{margin-bottom:calc(40px / var(--ss-cz,1) - 120px);}"), "shepherd.html too");
  assert.ok(BASE.includes(".about { opacity: clamp(0, calc((var(--ss-cz, 1) - .09) * 100), 1); }"), "under 10% zoom the blocks hide");
  assert.ok(PAGE.includes(".about{opacity:clamp(0,calc((var(--ss-cz,1) - .09) * 100),1);}"), "shepherd.html too");
  assert.match(BASE, /\.about \{[^}]*font: 400 calc\(clamp\(20px, calc\(13px \/ var\(--ss-cz, 1\)\), 36px\) \* var\(--about-fit, 1\)\)/);
  assert.match(BASE, /\/\* about: fit \*\/[\s\S]*adoptedStyleSheets[\s\S]*\/\* about: fit end \*\//, "the about script measures each block");
  assert.doesNotMatch(PAGE, /about: fit|adoptedStyleSheets/, "shepherd.html leaves the fitting out, for its size: fold.js kit brings it");
});

// base.html's about script on a stand-in layout: a block is 560 px tall, its words sit at its foot and are as tall
// as their type, so a long about text runs out of its top unless the script takes its type down.
test("a long about text taller than its block is fitted inside it; a short one is left at full size", () => {
  const js = BASE.match(/\/\* about: each about block[\s\S]*?\/\* about: done \*\//)[0];
  class Sheet { constructor() { this.text = ""; } replaceSync(t) { this.text = t; } }
  const document = { adoptedStyleSheets: [] };
  const fit = (id) => {
    let f = 1;
    for (const s of document.adoptedStyleSheets) for (const m of s.text.matchAll(/\.about\[data-ss-id="([^"]+)"\] \{ --about-fit: ([\d.]+); \}/g)) if (m[1] === id) f = +m[2];
    return f;
  };
  // words: their height at full size. Each block's last line ends at its foot; its first line starts that height
  // times the fit above it (above the block's top, at 0, when they don't fit).
  const block = (id, words) => {
    const first = { getBoundingClientRect: () => ({ top: 560 - words * fit(id) }) }, last = { getBoundingClientRect: () => ({ bottom: 560 }) };
    return { dataset: { ssId: id }, offsetHeight: 560, firstElementChild: first, lastElementChild: last, getBoundingClientRect: () => ({ top: 0, bottom: 560, height: 560 }) };
  };
  const blocks = [block("long-about", 800), block("short-about", 300), block("endless-about", 2000)];
  const area = { clientWidth: 1280, hasAttribute: () => false, toggleAttribute() {}, querySelector: () => null,
    querySelectorAll: (s) => (s === ".about[data-ss-id]" ? blocks : []) };
  document.querySelector = (s) => (s === "[data-ss-canvas-area]" ? area : null);
  const win = { document, CSSStyleSheet: Sheet, CSS: { escape: (s) => s }, MutationObserver: class { observe() {} },
    addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, getComputedStyle: () => ({ getPropertyValue: () => "" }) };
  win.window = win;
  const top = (b) => b.firstElementChild.getBoundingClientRect().top;
  assert.ok(top(blocks[0]) < 0, "without the fitting, the long text runs 240 px out of the top");
  vm.runInNewContext(js, win);
  assert.equal(fit("long-about"), 0.7, "its type steps down by 5% until it fits");
  assert.ok(top(blocks[0]) >= 0, `the long text now starts at ${top(blocks[0])} px, inside the block`);
  assert.equal(fit("short-about"), 1, "a text that fits keeps its size");
  assert.equal(fit("endless-about"), 0.6, "never under 60%");
  blocks.splice(0, 1, block("long-about", 500));
  win.ssAbout();
  assert.equal(fit("long-about"), 1, "measured again from full size: shorter words give the size back");
});

// A read after a write restyles the whole canvas, so the blocks are measured together: one write a step, however many.
test("fitting many long about texts writes the sheet once a step, not once a block", () => {
  const js = BASE.match(/\/\* about: each about block[\s\S]*?\/\* about: done \*\//)[0];
  let writes = 0;
  class Sheet { constructor() { this.text = ""; } replaceSync(t) { if (/--about-fit/.test(t)) writes++; this.text = t; } }
  const document = { adoptedStyleSheets: [] };
  const fit = (id) => +(document.adoptedStyleSheets.map((s) => s.text).join("").match(new RegExp(`"${id}"\\] \\{ --about-fit: ([\\d.]+)`)) || [0, 1])[1];
  const blocks = Array.from({ length: 30 }, (_, i) => ({ dataset: { ssId: `b${i}-about` }, offsetHeight: 560, lastElementChild: {},
    firstElementChild: { getBoundingClientRect: () => ({ top: 560 - 2000 * fit(`b${i}-about`) }) }, getBoundingClientRect: () => ({ top: 0 }) }));
  const area = { clientWidth: 1280, hasAttribute: () => false, toggleAttribute() {}, querySelector: () => null, querySelectorAll: (s) => (s === ".about[data-ss-id]" ? blocks : []) };
  document.querySelector = (s) => (s === "[data-ss-canvas-area]" ? area : null);
  const win = { document, CSSStyleSheet: Sheet, CSS: { escape: (s) => s }, MutationObserver: class { observe() {} },
    addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, getComputedStyle: () => ({ getPropertyValue: () => "" }) };
  win.window = win;
  vm.runInNewContext(js, win);
  assert.ok(blocks.every((b) => fit(b.dataset.ssId) === 0.6), "each goes down to 60%");
  assert.equal(writes, 8, "100% to 60% in steps of 5%");
});

// The same script at the canvas's zooms: the words end 40 px on screen over the frame (680 canvas px under the
// block's top, the CSS's margin taken from base.html), so their room is the block's 560 px plus or minus that lift.
test("at 15% and 10% zoom the words stay 40 px on screen over the frame and fit; zoomed in, they get the room below", () => {
  const js = BASE.match(/\/\* about: each about block[\s\S]*?\/\* about: done \*\//)[0];
  const rule = BASE.match(/\.about > :last-child \{ margin-bottom: calc\((\d+)px \/ var\(--ss-cz, 1\) - (\d+)px\); \}/);
  assert.ok(rule, "base.html lifts the words by the zoom");
  const margin = (cz) => +rule[1] / cz - +rule[2];
  for (const [cz, words, want] of [[1, 600, 1], [2, 600, 1], [0.15, 400, 1], [0.15, 500, 0.8], [0.1, 300, 0.9], [0.1, 450, 0.6]]) {
    class Sheet { constructor() { this.text = ""; } replaceSync(t) { this.text = t; } }
    const document = { adoptedStyleSheets: [] };
    const fit = () => { const m = document.adoptedStyleSheets.map((s) => s.text).join("").match(/--about-fit: ([\d.]+)/); return m ? +m[1] : 1; };
    const foot = 560 - margin(cz);
    assert.equal(Math.round((680 - foot) * cz), 40, `at ${cz * 100}% the words end 40 px on screen over the frame`);
    const first = { getBoundingClientRect: () => ({ top: foot - words * fit() }) }, last = { getBoundingClientRect: () => ({ bottom: foot }) };
    const a = { dataset: { ssId: "x-about" }, offsetHeight: 560, firstElementChild: first, lastElementChild: last, getBoundingClientRect: () => ({ top: 0, bottom: 560, height: 560 }) };
    const area = { clientWidth: 1280, hasAttribute: () => false, toggleAttribute() {}, querySelector: () => null, querySelectorAll: (s) => (s === ".about[data-ss-id]" ? [a] : []) };
    document.querySelector = (s) => (s === "[data-ss-canvas-area]" ? area : null);
    const win = { document, CSSStyleSheet: Sheet, CSS: { escape: (s) => s }, MutationObserver: class { observe() {} },
      addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, getComputedStyle: () => ({ getPropertyValue: () => "" }) };
    win.window = win;
    vm.runInNewContext(js, win);
    assert.equal(fit(), want, `${words} px of words at ${cz * 100}% take ${want} of their type`);
    assert.ok(first.getBoundingClientRect().top >= 0, `at ${cz * 100}% they start inside the block`);
  }
});

// A group's box comes down to 32 px over what its frames show at this zoom: the about block's words, else the
// label row 27 px on screen over the frame. It never goes up past where fold.js put it, and shepherd.html leaves it out.
test("a group's box starts 32 px over its about words or label row, at any zoom", () => {
  const js = BASE.match(/\/\* about: each about block[\s\S]*?\/\* about: done \*\//)[0];
  assert.doesNotMatch(PAGE, /groups: fit|ssGroupSheet/, "shepherd.html leaves the measure out");
  // Canvas px, the block at 0,0: "Screens" box top 0 over a frame at 616 whose words start at wordsTop (canvas px);
  // "Phone" box top 1700 over a frame at 1852 with no about block.
  for (const [cz, wordsTop] of [[1, 140], [0.39, 10]]) {
    class Sheet { constructor() { this.text = ""; } replaceSync(t) { this.text = t; } }
    const document = { adoptedStyleSheets: [] };
    const rect = (y, h = 0) => ({ getBoundingClientRect: () => ({ top: y * cz, bottom: (y + h) * cz, height: h * cz }) });
    const box = (name, top, h) => ({ dataset: { group: name }, style: { top: `${top}px`, height: `${h}px` } });
    const gb = { offsetHeight: 3000, children: [box("Screens", 0, 1448), box("Phone", 1700, 1028)], ...rect(0, 3000) };
    const words = rect(wordsTop), about = { offsetHeight: 464, firstElementChild: words, dataset: { aboutOf: "home" } };
    const sec = (slug, group, y) => ({ dataset: { ssId: `direction-${slug}`, ssGroup: group }, ...rect(y) });
    const secs = [sec("home", "Screens", 616), sec("home-phone", "Phone", 1852)];
    const area = { clientWidth: 1280, hasAttribute: () => false, toggleAttribute() {},
      querySelector: (s) => (s === "[data-ss-groups]" ? gb : s === '.about[data-about-of="home"]' ? about : null),
      querySelectorAll: (s) => (s === "section.direction[data-ss-group]" ? secs : []) };
    document.querySelector = (s) => (s === "[data-ss-canvas-area]" ? area : null);
    const win = { document, CSSStyleSheet: Sheet, CSS: { escape: (s) => s }, MutationObserver: class { observe() {} },
      addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, getComputedStyle: () => ({ getPropertyValue: () => "", opacity: "1" }) };
    win.window = win;
    vm.runInNewContext(js, win);
    const text = document.adoptedStyleSheets.map((s) => s.text).join("\n");
    const at = (n) => { const m = text.match(new RegExp(`nth-child\\(${n}\\) \\{ top: ([\\d.]+)px !important; height: ([\\d.]+)px`)); return m ? [+m[1], +m[2]] : null; };
    const screens = at(1), phone = at(2), labelTop = 1852 - 27 / cz - 32;
    if (cz === 1) {
      assert.deepEqual(screens, [108, 1448 - 108], "at 100% the box starts 32 px over the words, its foot where it was");
      assert.deepEqual(phone, [+labelTop.toFixed(1), +(2728 - labelTop).toFixed(1)], "a box over frames with no about starts 32 px over the label row");
    } else {
      assert.equal(screens, null, "at Fit the words fill the block: the box stays where fold.js put it");
      assert.deepEqual(phone, [+labelTop.toFixed(1), +(2728 - labelTop).toFixed(1)], "the label row is 27 px on screen, taller in canvas px at Fit");
    }
  }
});

test("a bar holding only a Sample note still shows, in base.html and shepherd.html", () => {
  assert.ok(BASE.includes("  .tweaks:not(:has(input[data-var], .sample-note)) { display: none; }"), "base.html hides the bar only with no input and no Sample note");
  assert.ok(PAGE.includes(".tweaks:not(:has(input[data-var],.sample-note)){display:none;}"), "shepherd.html keeps the rule");
  assert.doesNotMatch(BASE + PAGE, /\.tweaks:not\(:has\(input\[data-var\]\)\)/, "no older rule hides a Sample-only bar");
});

test("a screen in an existing product: build.md's step 2 puts the frame up first, then the look file and chrome, before the helpers or your own tops", () => {
  const SKILL = fs.readFileSync(path.join(__dirname, "..", "design", "SKILL.md"), "utf8");
  const build = fs.readFileSync(path.join(__dirname, "..", "design", "references", "build.md"), "utf8");
  const step2 = build.slice(build.indexOf("2. **Push the frame"), build.indexOf("3. **Start the page's only writer"));
  const at = step2.indexOf("A screen in an existing product goes in this order: the Edits, `fold.js push`, its look file and chrome (references/kinds/product-screen.md), then the helpers or your own tops");
  assert.ok(at > 0 && at < step2.indexOf("With helpers you can start"), "step 2 says it before the helpers start");
  assert.match(step2, /start one per direction in that same message, after the Edits \(a product screen: after its look file\)/);
  assert.match(SKILL, /`fold\.js start <link> "Reading <app>'s look"`/);
  const product = fs.readFileSync(path.join(__dirname, "..", "design", "references", "kinds", "product-screen.md"), "utf8");
  assert.match(product, /after the frame's push and before the helpers \(or, without helpers, before your own tops in step 4\)/);
});
