// fold.js against a stand-in spacesheep CLI: no network, no space. Run with `node --test test/fold.test.js`.
// The stand-in logs every call (one JSON array of its arguments a line) and answers as the CLI does.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

// start --new opens a new space in the person's browser: never from a test. Every fold.js these tests run
// gets SPACESHEEP_NO_OPEN, and a stand-in open and xdg-open on its PATH, which only log, catch any that slips by.
process.env.SPACESHEEP_NO_OPEN = "1";
const FOLD = path.join(__dirname, "..", "design", "assets", "fold.js");
const BASE = fs.readFileSync(path.join(__dirname, "..", "design", "assets", "base.html"), "utf8");
const SPACE = "11111111-2222-4333-8444-555555555555";
// The starter as start lays it: with the space's own title, never a new one.
const starterAs = (title) => BASE.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`);

const CLI = `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const a = process.argv.slice(2), dir = process.env.FAKE_DIR;
fs.appendFileSync(path.join(dir, "calls.log"), JSON.stringify(a) + "\\n");
// FAKE_REFUSE_LATE_PUSH: the page push after a save's pictures is refused (the pictures have been taken by then).
if (a[0] === "call" && a[1] === "push_live" && process.env.FAKE_REFUSE_LATE_PUSH && fs.readFileSync(path.join(dir, "calls.log"), "utf8").includes('"screenshot"')) { console.error("forbidden: This account may not do this here."); process.exit(1); }
if (a[0] === "call" && process.env.FAKE_TOO_BIG && (a[1] === "list_files" || a[1] === "get_file")) {
  const q = JSON.parse(fs.readFileSync(0, "utf8"));
  fs.appendFileSync(path.join(dir, "stdin.log"), JSON.stringify(q) + "\\n");
  // Two pages of files: the second only for the first's version.
  if (a[1] === "list_files" && !q.after) { console.log(JSON.stringify({ files: [{ path: "assets/big.png", staged_sha: "b" }, { path: "assets/lift-1.jpg", staged_sha: "a" }], version: { id: "7e57ed7e57ed" }, page: { next: "p2" } })); process.exit(0); }
  if (a[1] === "list_files") { if (q.version !== "7e57ed7e57ed" || q.after !== "p2") process.exit(1); console.log(JSON.stringify({ files: [{ path: "index.html", staged_sha: "c" }], version: { id: "7e57ed7e57ed" }, page: { next: "" } })); process.exit(0); }
  if (q.version !== "7e57ed7e57ed") { console.error("not pinned"); process.exit(1); }
  if (q.file === "assets/big.png") { console.error("  ✗ " + JSON.stringify({ code: "answer_too_large", message: "assets/big.png is 3786004 bytes, over the 1 MB an answer holds." })); process.exit(1); }
  if (q.file === "assets/lift-1.jpg") { console.log(JSON.stringify({ file: { path: q.file, data: Buffer.alloc(2048, 7).toString("base64") }, version: { id: q.version }, next_offset: 0 })); process.exit(0); }
  const html = fs.readFileSync(process.env.FAKE_PAGE, "utf8"), from = q.offset || 0, part = html.slice(from, from + 100);
  console.log(JSON.stringify({ file: { path: q.file, content: part }, version: { id: q.version }, next_offset: from + 100 < html.length ? from + 100 : 0 }));
  process.exit(0);
}
// A picture from words: FAKE_NO_KEY refuses as a server with no Gemini key does; else FAKE_IMAGE's bytes go to -o.
if (a[0] === "images" && a[1] === "generate") {
  if (process.env.FAKE_NO_KEY) { console.error("  ✗ failed_precondition: No Gemini key for this account: add one in Settings → Integrations."); process.exit(1); }
  fs.copyFileSync(process.env.FAKE_IMAGE, a[a.indexOf("-o") + 1]);
  console.log("image:\\n  path: images/f70b2f0fe842.jpg\\n  media_type: image/jpeg");
  process.exit(0);
}
if (a[0] === "call" && a[1] !== "get_file") { fs.appendFileSync(path.join(dir, "stdin.log"), JSON.stringify(JSON.parse(fs.readFileSync(0, "utf8"))) + "\\n"); process.exit(0); }
if (a[0] === "deploy" && a.includes("--json")) {
  fs.writeFileSync(path.join(dir, "first.html"), fs.readFileSync("work/index.html"));
  console.log(JSON.stringify({ space: { id: "${SPACE}", url: "https://stage.test/s" } }));
  process.exit(0);
}
// The space's history, newest first: one version with the message the tests save with, made 10 s ago.
// A version this stand-in makes keeps its page, which get_file gives back for that version.
const VERSIONS = path.join(dir, "versions.json");
const history = () => fs.existsSync(VERSIONS) ? JSON.parse(fs.readFileSync(VERSIONS, "utf8")) : [{ id: "a8a114a8aa44", label: "Big Day, red 18", created_at: new Date(Date.now() - 10000).toISOString() }];
const made = (id, html) => fs.writeFileSync(VERSIONS, JSON.stringify([{ id, label: a[a.indexOf("-m") + 1], created_at: new Date().toISOString(), html }, ...history()]));
const page = () => fs.readFileSync("work/index.html", "utf8");
const OTHER = "<!DOCTYPE html><title>Big Day</title><p>Another writer's page, saved with the same message.</p>";
if (a[0] === "call" && a[1] === "get_file") {
  const q = JSON.parse(fs.readFileSync(0, "utf8")), v = history().find((x) => x.id === q.version);
  // A page is bigger than a pipe holds: exit only once it's all written.
  process.stdout.write(JSON.stringify(v && v.html !== undefined ? { file: { path: q.file, content: v.html }, version: { id: v.id }, next_offset: 0 } : { error: "not_found", message: "No such version." }) + "\\n", () => process.exit(0));
  return;
}
// A refusal on purpose; with FAKE_OTHER, another writer saved a version with the same message and this very page meanwhile.
if (a[0] === "deploy" && process.env.FAKE_REFUSE) {
  if (process.env.FAKE_OTHER) made("f0e1d2c3b4a5", page());
  const n = fs.statSync("work/index.html").size;
  console.error("= index.html unchanged");
  console.error("↑ index.html (" + n + " bytes)");
  console.error("✗ index.html would shrink from 38318 to " + n + " bytes (90% smaller), which looks like a page lost rather than a page edited. Nothing was published; the space keeps its current version. To publish this smaller page on purpose, send the same call again with drop_files: true.");
  process.exit(1);
}
// A deploy the CLI calls failed (the tool's answer was plain text): with "landed" its version was made first;
// with "other", another writer's version with the same message and another page was.
if (a[0] === "deploy" && process.env.FAKE_FAIL) {
  if (process.env.FAKE_FAIL === "landed") made("e5f1a2b3c4d5", page());
  if (process.env.FAKE_FAIL === "other") made("b7c8d9e0f1a2", OTHER);
  console.error("deploy failed: Network connection lost.");
  process.exit(1);
}
// A deploy the server answers late: with "landed" its version goes on top first, with "other" another writer's
// with the same message; either way it never ends by itself.
if (a[0] === "deploy" && process.env.FAKE_HANG) {
  if (process.env.FAKE_HANG === "landed") made("d4c0834a3907", page());
  if (process.env.FAKE_HANG === "other") made("c9d0e1f2a3b4", OTHER);
  setTimeout(() => process.exit(0), 30000);
  return;
}
// The history refused: always, only before the deploy has made a version ("before"), or only after ("after").
if (a[0] === "versions") {
  const h = process.env.FAKE_HISTORY, made = fs.existsSync(VERSIONS);
  if (h === "refused" || (h === "before" && !made) || (h === "after" && made)) { console.error("forbidden: This account may not do this here."); process.exit(1); }
  const n = Number(a[a.indexOf("--limit") + 1]) || 50, all = history();
  console.log(JSON.stringify({ versions: all.slice(0, n).map(({ html, ...v }) => v), page: { next: all.length > n ? all[n - 1].id : "" } }));
  process.exit(0);
}
// FAKE_UNCHANGED: the same files as the newest version, as the CLI says it: nothing deployed.
if (a[0] === "deploy" && process.env.FAKE_UNCHANGED) { console.error("  = index.html unchanged"); console.error("  = Already live: these files are the live version of https://stage.test/s (a8a114a8aa44, published by james). Nothing was deployed; this folder now builds on that version."); process.exit(0); }
// What each save sent; FAKE_TOUCH changes work/ during the upload, as a writer's fold can.
if (a[0] === "deploy") {
  fs.copyFileSync("work/index.html", path.join(dir, "deployed.html"));
  if (process.env.FAKE_TOUCH) fs.appendFileSync("work/index.html", "\\n<!-- folded during the save -->");
  console.log("✓ Updated https://stage.test/s");
  process.exit(0);
}
// A picture: a whole 2 x 2 RGB PNG, as the renderer sends one.
if (a[0] === "spaces" && a[1] === "screenshot" && process.env.FAKE_SHOT) {
  const zlib = require("zlib");
  const chunk = (k, d) => { const l = Buffer.alloc(4), c = Buffer.alloc(4), kd = Buffer.concat([Buffer.from(k, "latin1"), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(kd) >>> 0); return Buffer.concat([l, kd, c]); };
  // FAKE_SHOT=tall: a phone's picture is one strip 3,000 px tall, as a long direction's is.
  const W = 2, H = process.env.FAKE_SHOT === "tall" && a[a.indexOf("--width") + 1] === "390" ? 3000 : 2;
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  const raw = Buffer.alloc(H * (W * 3 + 1), 255); for (let y = 0; y < H; y++) raw[y * (W * 3 + 1)] = 0;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
  console.log(JSON.stringify({ png: png.toString("base64"), resource_failures: JSON.parse(process.env.FAKE_FAILURES || "[]") }));
  process.exit(0);
}
// FAKE_SLOW_GET: the space's details take 1.5 s, and the times log says when each call started and ended.
if (process.env.FAKE_SLOW_GET) fs.appendFileSync(path.join(dir, "times.log"), JSON.stringify([a[0], "start", Date.now()]) + "\\n");
if (a[0] === "spaces" && a[1] === "get" && process.env.FAKE_GET_REFUSED) { console.error("not_found: Nothing by that name or id here."); process.exit(1); }
if (a[0] === "read" && process.env.FAKE_SLOW_READ) { setTimeout(() => { fs.mkdirSync("work", { recursive: true }); fs.writeFileSync("work/index.html", fs.readFileSync(process.env.FAKE_PAGE)); process.exit(0); }, 1000); return; }
if (a[0] === "spaces" && a[1] === "get") {
  const done = () => { if (process.env.FAKE_SLOW_GET) fs.appendFileSync(path.join(dir, "times.log"), JSON.stringify([a[0], "end", Date.now()]) + "\\n"); console.log("title: " + (process.env.FAKE_NO_TITLE ? "" : "Untitled") + "\\n  id: ${SPACE}\\n  owner: @james\\n  url: https://stage.test/@james/summer-street-party"); process.exit(0); };
  if (process.env.FAKE_SLOW_GET) setTimeout(done, 1500); else done();
  return;
}
// FAKE_TOO_BIG: the space (version 7e57ed7e57ed) holds index.html, a small image and one over 1 MB, too much to read at once.
if (a[0] === "read" && process.env.FAKE_TOO_BIG) { console.error("  ✗ " + JSON.stringify({ truncated: true, message: "3 files, 9.1 MB total — too much to return at once." })); process.exit(1); }
if (a[0] === "read") { fs.mkdirSync("work", { recursive: true }); fs.writeFileSync("work/index.html", fs.readFileSync(process.env.FAKE_PAGE)); console.log("↓ index.html"); process.exit(0); }
process.exit(0);
`;

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "fold-test-"));
  const bin = path.join(root, "bin"), folder = path.join(root, "folder");
  fs.mkdirSync(bin);
  fs.mkdirSync(folder);
  fs.writeFileSync(path.join(bin, "spacesheep"), CLI, { mode: 0o755 });
  for (const opener of ["open", "xdg-open"]) fs.writeFileSync(path.join(bin, opener), `#!/bin/sh\necho "$@" >> "${path.join(root, "opened.log")}"\n`, { mode: 0o755 });
  // No key of this machine's reaches a test: agent cursors are sent only where a test names its own key and door.
  const env = { ...process.env, SPACESHEEP_NO_OPEN: "1", PATH: `${bin}${path.delimiter}${process.env.PATH}`, FAKE_DIR: root,
    SPACESHEEP_CONFIG_DIR: root, SPACESHEEP_KEY: "", SPACESHEEP_APP_ORIGIN: "http://127.0.0.1:9" };
  const fold = (args, more = {}) => spawnSync(process.execPath, [FOLD, "-C", folder, ...args], { env: { ...env, ...more }, encoding: "utf8", timeout: 120000 });
  const calls = () => fs.readFileSync(path.join(root, "calls.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  // What each push_live call carried: the page, or an empty status (the work card down).
  const sent = () => { try { return fs.readFileSync(path.join(root, "stdin.log"), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  return { root, folder, fold, calls, sent };
}

test("a new space's first version is a page under 2 KB, and the starter waits in work/", () => {
  const { root, folder, fold } = setup();
  const r = fold(["start", "--new", "Lift <out of service>"]);
  assert.equal(r.status, 0, r.stderr);
  const first = fs.readFileSync(path.join(root, "first.html"), "utf8");
  assert.ok(Buffer.byteLength(first) < 2048, `first version is ${Buffer.byteLength(first)} bytes`);
  assert.match(first, /<title>Lift &lt;out of service&gt;<\/title>/);
  assert.match(first, /<meta name="ss-chat"/);
  assert.doesNotMatch(first, /ss-workspace/, "no workspace meta: Spacesheep no longer reads it");
  // Not a design, so `start <link>` on it later puts the starter in work/.
  assert.doesNotMatch(first, /data-ss-id|class="direction/);
  assert.equal(fs.readFileSync(path.join(folder, "work", "index.html"), "utf8"), starterAs("Lift &lt;out of service&gt;"));
  assert.equal(fs.readFileSync(path.join(folder, "draw", "space"), "utf8").trim(), SPACE);
});

// What the stand-in open logged, once a detached opener has had up to 2 s to run.
function openedLog(root, wait) {
  const f = path.join(root, "opened.log");
  for (let i = 0; wait && i < 40 && !fs.existsSync(f); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
}

test("start --new opens nothing with SPACESHEEP_NO_OPEN set, in CI, or over SSH", () => {
  for (const more of [{}, { SPACESHEEP_NO_OPEN: "", CI: "1" }, { SPACESHEEP_NO_OPEN: "", CI: "", SSH_CONNECTION: "1.2.3.4 5 6.7.8.9 22" }]) {
    const { root, fold } = setup();
    const r = fold(["start", "--new", "Poster"], more);
    assert.equal(r.status, 0, r.stderr);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
    assert.equal(openedLog(root, false), "", JSON.stringify(more));
  }
});

test("start --new opens the new space's link in the browser, on this test's stand-in open", { skip: process.platform === "win32" }, () => {
  const { root, fold } = setup();
  const r = fold(["start", "--new", "Poster"], { SPACESHEEP_NO_OPEN: "", CI: "", SSH_CONNECTION: "", SSH_TTY: "", DISPLAY: ":0" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(openedLog(root, true).trim(), "https://stage.test/s");
});

// A live link's page, as the MCP's live_link makes it before the first version (cut down: its styles, most of its
// sheep and clouds, and its script are left out). Another skill can make the space this way before Design starts.
const LIVE_LINK = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Summer street party poster</title>
<meta name="description" content="Spacesheep is working on it: A poster for the summer street party.">
<style>body{margin:0}</style>
</head>
<body>
<main data-ss-work>
<div class="ll-sky" aria-hidden="true"><i class="ll-cloud ll-c1"></i><div class="ll-sheep"><svg viewBox="0 0 16 13"><path class="ss-wool" d="M1 1h14v11H1z"/></svg></div></div>
<div class="ll-body">
<h1 data-ss-id="working" data-ss-react="off">Spacesheep is working on it</h1>
<p class="ll-what" data-ss-id="what" data-ss-react="off">🎉 Summer street party poster</p>
<p class="ll-desc" data-ss-id="desc" data-ss-react="off">A poster for the summer street party.</p>
<p class="ll-note" data-ss-id="note" data-ss-react="off">The finished page will appear right here, at this same link.</p>
<p class="ll-step" role="status" aria-live="polite" hidden><span class="ll-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ll-step-text"></span></p>
<details class="ll-log" hidden><summary class="ll-pill"><span class="ll-log-sum"></span><span class="ll-chev" aria-hidden="true">▾</span></summary><ol class="ll-steps" aria-label="Done so far"></ol></details>
<p class="ll-meta ll-pill" hidden></p>
</div>
</main>
<script>(function(){
var main=document.querySelector("[data-ss-work]");if(!main)return;
var n=0;for(var i=0;i<3;i++)n++;
})();</script>
</body>
</html>
`;

test("start on a live link's page builds from the starter and opens the page in the browser; a design opens nothing", { skip: process.platform === "win32" }, () => {
  const show = { SPACESHEEP_NO_OPEN: "", CI: "", SSH_CONNECTION: "", SSH_TTY: "", DISPLAY: ":0" };
  const live = setup();
  fs.writeFileSync(path.join(live.root, "page.html"), LIVE_LINK);
  // Started by the space's id: the page that opens is the url spaces get answers, not the id given.
  const r = live.fold(["start", SPACE], { ...show, FAKE_PAGE: path.join(live.root, "page.html") });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /work\/index\.html held no design: the starter is in its place/);
  assert.equal(live.sent().filter((x) => x.html).length, 1, "the empty canvas goes up over the live link's page");
  assert.equal(openedLog(live.root, true).trim(), "https://stage.test/@james/summer-street-party");
  const design = setup();
  fs.writeFileSync(path.join(design.root, "page.html"), '<!DOCTYPE html><title>Poster</title><meta name="description" content="Spacesheep is working on it: a line the person wrote"><section class="direction" data-ss-section data-ss-id="direction-bunting"><h1 data-ss-id="bunting-title">Summer Street Party</h1></section>');
  assert.equal(design.fold(["start", "https://stage.test/s"], { ...show, FAKE_PAGE: path.join(design.root, "page.html") }).status, 0);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
  assert.equal(openedLog(design.root, false), "", "a design is a revision: nothing opens");
});

test("a design written into a live link's page (its description and main kept) is a revision: no starter, nothing opened", { skip: process.platform === "win32" }, () => {
  const show = { SPACESHEEP_NO_OPEN: "", CI: "", SSH_CONNECTION: "", SSH_TTY: "", DISPLAY: ":0" };
  const written = LIVE_LINK.replace('<h1 data-ss-id="working" data-ss-react="off">Spacesheep is working on it</h1>', '<section class="direction"><h1>Summer Street Party</h1></section>');
  const kept = LIVE_LINK.replace("</main>", '</main>\n<section class="direction"><h1>Summer Street Party</h1></section>');
  const media = LIVE_LINK.replace('<p class="ll-meta ll-pill" hidden></p>', '<img src="poster.png" alt="">');
  const drawn = LIVE_LINK.replace("</main>", '<svg viewBox="0 0 160 90"><rect width="160" height="90" fill="#243b53"/></svg>\n</main>');
  const worded = LIVE_LINK.replace('<p class="ll-meta ll-pill" hidden></p>', '<p class="ll-meta ll-pill">Bunting, lanterns, a long table</p>');
  const scripted = LIVE_LINK.replace("</body>", '<script>document.body.append("Summer Street Party")</script>\n</body>');
  for (const page of [written, kept, media, drawn, worded, scripted]) {
    assert.notEqual(page, LIVE_LINK);
    const s = setup();
    fs.writeFileSync(path.join(s.root, "page.html"), page);
    const r = s.fold(["start", "https://stage.test/s"], { ...show, FAKE_PAGE: path.join(s.root, "page.html") });
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(r.stdout, /the starter is in its place/);
    assert.equal(s.sent().filter((x) => x.html).length, 0, "nothing pushed over the design");
    assert.equal(fs.readFileSync(path.join(s.folder, "work/index.html"), "utf8").trim(), page.trim(), "the design stays in work/index.html");
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
    assert.equal(openedLog(s.root, false), "");
  }
});

test("a refused save ends 'save refused' with the reason and the instruction to stop, not the refusal's advice", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), "<!DOCTYPE html><title>Notice</title><p>The lift is out of service.</p>");
  assert.equal(fold(["save", "Notice", "Saving the notice"], { FAKE_REFUSE: "1" }).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 1, "wait must fail on a refused save");
  const last = w.stdout.trim().split("\n").pop();
  assert.match(last, /^\d\d:\d\d:\d\d save refused: index\.html would shrink from 38318 to \d+ bytes/);
  assert.match(last, /Nothing was published; the space keeps its current version\./);
  assert.match(last, /Publish no other way \(no create_version, deploy or upload\).*Tell the person in one line why, and stop$/);
  assert.doesNotMatch(last, /drop_files|unchanged|↑/);
});

test("the writer sends a part's status before the page", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"),
    '<!DOCTYPE html><title>Notice</title><section class="direction" data-ss-id="direction-lift"><!-- part:lift --><p>Drawing</p><!-- /part:lift --></section>');
  fs.mkdirSync(path.join(folder, "draw", "lift"));
  fs.writeFileSync(path.join(folder, "draw", "lift", "01.html"), '<!-- status: Lift: the dates -->\n<p data-ss-id="lift-dates">The lift is out of service from 18 to 20 November.</p>\n');
  spawnSync("sleep", ["0.5"]); // older than the 300 ms a part waits, so the first pass folds it
  const started = calls().length; // start's own calls, its empty canvas among them, come before the writer's
  assert.equal(fold(["write"]).status, 0);
  const s = fold(["stop"]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  const log = calls();
  const status = log.findIndex((a) => a[0] === "live" && a.includes("Lift: the dates"));
  const page = log.findIndex((a, i) => i >= started && a[0] === "call" && a[1] === "push_live");
  assert.ok(status >= 0, "the part's status was pushed");
  assert.ok(page >= 0, "the page was pushed");
  assert.ok(status < page, `status was call ${status}, page call ${page}`);
});

// A stand-in agent door: a local server that logs each request's auth and body a line, and answers 200 (or `code`
// with `answer` as its body).
function door(root, code = 200, answer = '{"ok":true}') {
  const log = path.join(root, "door.log"), port = path.join(root, "door.port");
  const child = require("child_process").spawn(process.execPath, ["-e", `
    const fs = require("fs");
    require("http").createServer((q, s) => { let b = ""; q.on("data", (c) => (b += c)).on("end", () => {
      fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ url: q.url, auth: q.headers.authorization, body: JSON.parse(b) }) + "\\n");
      s.statusCode = ${code}; s.end(${JSON.stringify(answer)}); }); }).listen(0, "127.0.0.1", function () { fs.writeFileSync(${JSON.stringify(port)}, String(this.address().port)); });`], { stdio: "ignore" });
  for (let i = 0; i < 100 && !fs.existsSync(port); i++) spawnSync("sleep", ["0.05"]);
  const batches = () => { try { return fs.readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  return { origin: `http://127.0.0.1:${fs.readFileSync(port, "utf8")}`, batches, close: () => child.kill() };
}

test("the writer shows each helper drawing as a cursor on its newest block, saying its status, and takes them away when it stops", () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  const section = (slug) => `<section class="direction" data-ss-id="direction-${slug}"><!-- part:${slug} --><p>Drawing</p><!-- /part:${slug} --></section>`;
  fs.writeFileSync(path.join(folder, "work", "index.html"), `<!DOCTYPE html><title>Notice</title>${section("lift")}<aside class="about"><!-- part:lift-about --><!-- /part:lift-about --></aside>${section("stairs")}${section("ramp")}${section("lift-and-ramp")}`);
  const part = (slug, n, status, id, ago = 0) => {
    fs.mkdirSync(path.join(folder, "draw", slug), { recursive: true });
    const f = path.join(folder, "draw", slug, `0${n}.html`);
    fs.writeFileSync(f, `<!-- status: ${status} -->\n<p data-ss-id="${id}">The lift is out of service from 18 to 20 November, so take the stairs.</p>\n`);
    if (ago) { const t = (Date.now() - ago) / 1000; fs.utimesSync(f, t, t); }
  };
  part("lift", 1, "Lift: the dates", "lift-dates", 20000);
  part("lift-about", 1, "Lift: what it is", "lift-about-intro", 10000); // the lift helper's newest part
  part("stairs", 1, "Stairs: the route", "stairs-route", 5000);
  part("ramp", 1, "Ramp: the slope", "ramp-slope", 3 * 60 * 1000); // quiet for 3 minutes: no cursor
  part("lift-and-ramp", 1, "Both: the way round", "lift-and-ramp-way", 4000); // its own direction, not the lift's part
  const d = door(root);
  try {
    const more = { SPACESHEEP_KEY: "ss_test", SPACESHEEP_APP_ORIGIN: d.origin };
    assert.equal(fold(["write"], more).status, 0);
    spawnSync("sleep", ["1.5"]);
    const s = fold(["stop"], more);
    assert.equal(s.status, 0, s.stdout + s.stderr);
    const b = d.batches();
    assert.ok(b.length >= 2, `${b.length} batches`);
    assert.equal(b[0].url, `/api/space/${SPACE}/agents`);
    assert.equal(b[0].auth, "Bearer ss_test");
    assert.deepEqual(b[0].body.agents, [
      { id: "lift", name: "Lift", cur: { a: "lift-about-intro", x: 0, y: 0 }, say: { text: "what it is", id: "status", done: false } },
      { id: "lift-and-ramp", name: "Both", cur: { a: "lift-and-ramp-way", x: 0, y: 0 }, say: { text: "the way round", id: "status", done: false } },
      { id: "stairs", name: "Stairs", cur: { a: "stairs-route", x: 0, y: 0 }, say: { text: "the route", id: "status", done: false } },
    ]);
    assert.deepEqual(b[b.length - 1].body.agents, [{ id: "lift", name: "Lift", gone: true }, { id: "lift-and-ramp", name: "Both", gone: true }, { id: "stairs", name: "Stairs", gone: true }]);
  } finally { d.close(); }
});

test("a part with no status line clears the cursor's line, and a refused batch logs only its status", () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Notice</title><section class="direction" data-ss-id="direction-lift"><!-- part:lift --><p>Drawing</p><!-- /part:lift --></section>');
  fs.mkdirSync(path.join(folder, "draw", "lift"));
  fs.writeFileSync(path.join(folder, "draw", "lift", "01.html"), '<p data-ss-id="lift-dates">The lift is out of service from 18 to 20 November, so take the stairs.</p>\n');
  const d = door(root, 500, "upstream said Bearer ss_test and more");
  try {
    const more = { SPACESHEEP_KEY: "ss_test", SPACESHEEP_APP_ORIGIN: d.origin };
    assert.equal(fold(["write"], more).status, 0);
    spawnSync("sleep", ["1.5"]);
    assert.equal(fold(["stop"], more).status, 0);
    const b = d.batches();
    assert.ok(b.length >= 1, `${b.length} batches`);
    assert.deepEqual(b[0].body.agents, [{ id: "lift", name: "Lift", cur: { a: "lift-dates", x: 0, y: 0 }, say: null }]);
  } finally { d.close(); }
  const log = fs.readFileSync(path.join(folder, "draw", "fold.log"), "utf8");
  assert.match(log, /agent cursors not sent: 500$/m);
  assert.doesNotMatch(log, /upstream|ss_test/);
});

test("a batch the door never answers logs a fixed transport error", () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Notice</title><section class="direction" data-ss-id="direction-lift"><!-- part:lift --><p>Drawing</p><!-- /part:lift --></section>');
  fs.mkdirSync(path.join(folder, "draw", "lift"));
  fs.writeFileSync(path.join(folder, "draw", "lift", "01.html"), '<!-- status: Lift: the dates -->\n<p data-ss-id="lift-dates">The lift is out of service from 18 to 20 November, so take the stairs.</p>\n');
  const more = { SPACESHEEP_KEY: "ss_test", SPACESHEEP_APP_ORIGIN: "http://127.0.0.1:1" };
  assert.equal(fold(["write"], more).status, 0);
  spawnSync("sleep", ["1.5"]);
  assert.equal(fold(["stop"], more).status, 0);
  const log = fs.readFileSync(path.join(folder, "draw", "fold.log"), "utf8");
  assert.match(log, /agent cursors not sent: 0 transport error$/m);
  assert.doesNotMatch(log, /ECONNREFUSED|fetch failed|ss_test/);
});

test("with no spacesheep key the writer sends no cursors, and says so once in its log", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  assert.equal(fold(["write"]).status, 0);
  assert.equal(fold(["stop"]).status, 0);
  const log = fs.readFileSync(path.join(folder, "draw", "fold.log"), "utf8");
  assert.equal(log.match(/no agent cursors: no spacesheep key here/g).length, 1);
  assert.doesNotMatch(log, /agent cursors not sent/);
});

test("stop alone after a save takes the work card down with an empty status, and stop again sends nothing", () => {
  const { fold, calls, sent } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  assert.equal(fold(["save", "Three poster looks", "Checking details"]).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  const s = fold(["stop"]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  assert.match(s.stdout, /took the work card down/);
  const log = calls();
  const status = log.findIndex((a) => a[0] === "live" && a.includes("Checking details"));
  assert.ok(status > log.findIndex((a) => a[0] === "deploy" && a.includes("Three poster looks")), "the save's status came after its deploy");
  assert.deepEqual(sent().at(-1), { space: SPACE, status: "" });
  assert.deepEqual(log.at(-1), ["call", "push_live", "-"], "the empty status is the last call");
  const n = calls().length;
  assert.equal(fold(["stop"]).status, 0);
  assert.equal(calls().length, n, "a second stop sends nothing");
});

test("stop with a message saves, and that save takes the work card down: no empty status", () => {
  const { fold, calls, sent } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  assert.equal(fold(["save", "Frame", "Drawing three directions"]).status, 0);
  assert.equal(fold(["wait"]).status, 0);
  const s = fold(["stop", "Three poster looks"]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  const log = calls();
  assert.ok(log.at(-1)[0] === "deploy" && log.at(-1).includes("Three poster looks"), `last call: ${JSON.stringify(log.at(-1))}`);
  assert.ok(!sent().some((b) => b.status === ""), "no empty status");
});

test("every deploy names the skill, so the space counts as made with it: the new space and each save (a copy: below)", () => {
  const { fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  assert.equal(fold(["save", "Frame", "Drawing three directions"]).status, 0);
  assert.equal(fold(["wait"]).status, 0);
  assert.equal(fold(["stop", "Three poster looks"]).status, 0);
  const deploys = calls().filter((a) => a[0] === "deploy");
  assert.equal(deploys.length, 3, JSON.stringify(deploys));
  for (const d of deploys) assert.equal(d[d.indexOf("--skill") + 1], "@spacesheep/design", JSON.stringify(d));
});

test("start says the next step, and push names the starter's placeholders after their sections without touching the rest", () => {
  const { folder, fold, sent } = setup();
  const r = fold(["start", "--new", "Poster"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^next: .*leave every <!-- part:… --> placeholder as it is.*fold\.js save "Frame" "Drawing three directions", fold\.js write.*draw\/<slug>\/01\.html/m);
  const page = path.join(folder, "work", "index.html");
  // Step 2's Edits: the opening tags only. The placeholders keep the starter's names.
  const edited = BASE.replace('data-ss-id="direction-first" data-ss-thing="direction/first" data-ss-label="First"', 'data-ss-id="direction-night-watch" data-ss-thing="direction/night-watch" data-ss-label="Night &amp; Watch"');
  fs.writeFileSync(page, edited);
  assert.equal(fold(["push"]).status, 0);
  const named = fs.readFileSync(page, "utf8");
  // Only the first section and its about block change: its menu's name and lines, and its placeholders' markers, ids and
  // words. "second" keeps its names.
  const expected = edited.replace('aria-label="Menu for First"', 'aria-label="Menu for Night &amp; Watch"').replace('data-ss-say="Use First" title="Use First">', 'data-ss-say="Use Night &amp; Watch" title="Use Night &amp; Watch">')
    .replace('data-ss-say="Another round of First: 3 more below it" title="Another round of First: 3 more below it">', 'data-ss-say="Another round of Night &amp; Watch: 3 more below it" title="Another round of Night &amp; Watch: 3 more below it">')
    .replace('data-ss-say="Design review of First" title="Design review of First">', 'data-ss-say="Design review of Night &amp; Watch" title="Design review of Night &amp; Watch">').replace('<!-- part:first --><div class="drawing" data-ss-id="first-drawing"><h2>First</h2>', '<!-- part:night-watch --><div class="drawing" data-ss-id="night-watch-drawing"><h2>Night &amp; Watch</h2>').replace("<!-- /part:first -->", "<!-- /part:night-watch -->")
    // and its about block, which follows its slug and name
    .replace('data-about-of="first" data-ss-id="first-about"', 'data-about-of="night-watch" data-ss-id="night-watch-about"')
    .replace('<!-- part:first-about --><p data-ss-id="first-about-drawing">What First is', '<!-- part:night-watch-about --><p data-ss-id="night-watch-about-drawing">What Night &amp; Watch is')
    .replace("<!-- /part:first-about -->", "<!-- /part:night-watch-about -->");
  assert.notEqual(expected, edited);
  assert.equal(named, expected);
  assert.equal(sent().at(-1).html, named, "the named page is the one pushed");
});

test("push keeps one design's about block, follows its name, puts it above its section, and drops the starter's others", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const page = path.join(folder, "work", "index.html");
  // One design: the first section kept as a flyer, moved, the other two removed.
  const one = BASE.replace('data-ss-id="direction-first" data-ss-thing="direction/first" data-ss-label="First"', 'data-ss-id="direction-flyer" data-ss-thing="direction/flyer" data-ss-label="Flyer"')
    .replace(/data-ss-id="direction-flyer"([^>]*) data-ss-x="0" data-ss-y="0"/, 'data-ss-id="direction-flyer"$1 data-ss-x="200" data-ss-y="100"')
    .replace(/\n<section class="direction"[^>]*data-ss-id="direction-(second|third)"[\s\S]*?<\/section>\n/g, "");
  fs.writeFileSync(page, one);
  assert.equal(fold(["push"]).status, 0);
  const named = fs.readFileSync(page, "utf8"), abouts = [...named.matchAll(/<aside class="about[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(abouts, ['<aside class="about no-print" data-about-of="flyer" data-ss-id="flyer-about" data-ss-x="200" data-ss-y="-580" style="width:1280px">']);
  assert.ok(named.includes('<!-- part:flyer-about --><p data-ss-id="flyer-about-drawing">What Flyer is for and how to try it, once it is drawn.</p><!-- /part:flyer-about -->'));
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(page, "utf8"), named, "a second push changes nothing");
});

test("push names each pill after its section word for word, a name with $&, $` or $' too", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const page = path.join(folder, "work", "index.html");
  const names = { first: ["cash-flow", "Cash $& Flow"], second: ["price-tag", "Price $` Tag"], third: ["tip-jar", "Tip $' Jar"] };
  let edited = BASE;
  for (const [old, [slug, name]] of Object.entries(names))
    edited = edited.replace(`data-ss-id="direction-${old}" data-ss-thing="direction/${old}" data-ss-label="${old[0].toUpperCase() + old.slice(1)}"`, () => `data-ss-id="direction-${slug}" data-ss-thing="direction/${slug}" data-ss-label="${name}"`);
  fs.writeFileSync(page, edited);
  assert.equal(fold(["push"]).status, 0);
  const named = fs.readFileSync(page, "utf8");
  for (const [slug, name] of Object.values(names)) {
    const section = named.match(new RegExp(`<section\\b[^>]*data-ss-id="direction-${slug}"[\\s\\S]*?</section>`));
    assert.ok(section, `section ${slug}`);
    assert.ok(section[0].includes(`data-ss-say="Use ${name}" title="Use ${name}">`), `Use this of ${slug}: ${section[0].match(/<button[^>]*class="use-this[^>]*>/)}`);
    assert.ok(section[0].includes(`data-ss-say="Another round of ${name}: 3 more below it" title="Another round of ${name}: 3 more below it">`) && section[0].includes(`aria-label="Menu for ${name}"`), `menu of ${slug}`);
    assert.ok(section[0].includes(`<h2>${name}</h2>`), `heading of ${slug}`);
  }
});

test("push still names an older page's lone Use this design pill, and puts no menu in its place", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const page = path.join(folder, "work", "index.html");
  const pill = (n) => `<button type="button" class="use-this no-print" data-ss-canvas="label" data-ss-say="Use ${n}" title="Use ${n}"><span class="use">Use this design</span><span class="chosen">✓ Chosen</span></button>`;
  const old = BASE.replace(/<div class="card-menu no-print"[\s\S]*?<\/div><\/div>/g, (m) => pill(m.match(/aria-label="Menu for ([^"]*)"/)[1]))
    .replace('data-ss-id="direction-first" data-ss-thing="direction/first" data-ss-label="First"', 'data-ss-id="direction-first" data-ss-thing="direction/first" data-ss-label="Night Watch"');
  fs.writeFileSync(page, old);
  assert.equal(fold(["push"]).status, 0);
  const named = fs.readFileSync(page, "utf8");
  assert.ok(named.includes(pill("Night Watch")) && named.includes(pill("Second")), "each pill says its section's name");
  assert.ok(!named.includes('<div class="card-menu no-print"'), "no menu put in");
});

test("a new build saved with no part marker left gets a status naming its directions, and the log says why", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Poster</title>' +
    ['sunny-bunting" data-ss-label="Sunny Bunting', 'stacked-type" data-ss-label="Stacked Type', 'long-table" data-ss-label="Long Table']
      .map((a) => `<section class="direction" data-ss-id="direction-${a}"><h1>Summer Street Party</h1></section>`).join(""));
  assert.equal(fold(["save", "Three poster looks", "Checking details"]).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  assert.match(w.stdout, /no part's status reached the person: the directions were drawn in work\/index\.html, not as parts/);
  assert.ok(calls().some((a) => a[0] === "live" && a.includes("Sunny Bunting, Stacked Type and Long Table are up. Checking details")), "the status names the three");
});

test("a page drawn as parts, or a revision of a space that held a design, keeps the save's own status", () => {
  for (const revision of [false, true]) {
    const { folder, fold, calls } = setup();
    assert.equal(fold(["start", "--new", "Poster"]).status, 0);
    const marker = revision ? "" : "<!-- part:bunting --><p>Drawn</p><!-- /part:bunting -->";
    if (revision) fs.rmSync(path.join(folder, "draw", "starter")); // as start <link> does on a space with a design
    fs.writeFileSync(path.join(folder, "work", "index.html"), `<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-id="direction-bunting" data-ss-label="Bunting">${marker}</section>`);
    assert.equal(fold(["save", "Three directions", "Checking details"]).status, 0);
    const w = fold(["wait"]);
    assert.equal(w.status, 0, w.stdout + w.stderr);
    assert.doesNotMatch(w.stdout, /no part's status/);
    assert.ok(calls().some((a) => a[0] === "live" && a.at(-1) === "Checking details"), `revision ${revision}: the save's own status`);
  }
});

// The page sheep.new (and a space made empty) starts as: spacesheep's starterHtml("Untitled"), as it is.
const PLATFORM_BLANK = `<!doctype html>
<html lang="en" data-ss-id="root">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Untitled</title>
<style>
  html{background:#fff}
  body{margin:0;min-height:100vh;box-sizing:border-box;padding:48px clamp(20px,7vw,96px) 40vh;background:#fff;color:#1a1a1f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:18px;line-height:1.6}
  body:not(:has(> :not(script,style,link,template,[class^="ss-"]))){background-image:radial-gradient(circle,#dcdfe5 1px,transparent 1.3px);background-size:22px 22px}
  h1{font-size:2rem;line-height:1.2;margin:0 0 .5em}
  h2{font-size:1.4rem;margin:1.2em 0 .4em}
  p,li{max-width:40em;margin:0 0 .7em}
</style>
</head>
<body data-ss-id="body"></body>
</html>`;

// start <link> on a page in the space: what it leaves in work/, and whether it laid the starter.
function startOn(page) {
  const { root, folder, fold } = setup();
  fs.writeFileSync(path.join(root, "page.html"), page);
  const r = fold(["start", "https://stage.test/s"], { FAKE_PAGE: path.join(root, "page.html") });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return { r, work: fs.readFileSync(path.join(folder, "work", "index.html"), "utf8"), starter: fs.existsSync(path.join(folder, "draw", "starter")) };
}

test("start on a known empty page lays down the starter: an empty file, sheep.new's page whatever its title, and start --new's first version", () => {
  const { root, fold } = setup();
  assert.equal(fold(["start", "--new", "Lift <notice>"]).status, 0);
  const pages = {
    "an empty file": "",
    "sheep.new": PLATFORM_BLANK,
    "sheep.new, another title": PLATFORM_BLANK.replace("<title>Untitled</title>", "<title>Summer party &amp; street fair</title>"),
    "start --new": fs.readFileSync(path.join(root, "first.html"), "utf8"),
    // A first version from before v1.2.22 also carried the workspace meta, which Spacesheep no longer reads.
    "start --new, before v1.2.22": fs.readFileSync(path.join(root, "first.html"), "utf8").replace(/(<meta name="ss-chat"[^>]*>)/, '$1\n<meta name="ss-workspace" content="design">'),
  };
  for (const [name, page] of Object.entries(pages)) {
    const { r, work, starter } = startOn(page);
    assert.equal(work, starterAs("Untitled"), `${name}: the starter is in work/, with the space's own title`);
    assert.ok(starter, `${name}: draw/starter is written`);
    assert.match(r.stdout, /held no design: the starter is in its place\nnext: /, name);
  }
});

// start waits on nothing it doesn't need: in a new folder the page is read while the space's details come,
// and in a folder kept for another space nothing is read at all.
test("start reads the page beside the space's details in a new folder, and reads nothing in a folder kept for another space", () => {
  const { root, folder, fold, calls, sent } = setup();
  fs.writeFileSync(path.join(root, "page.html"), "");
  const r = fold(["start", "https://stage.test/s"], { FAKE_PAGE: path.join(root, "page.html"), FAKE_SLOW_GET: "1" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const times = fs.readFileSync(path.join(root, "times.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const at = (name, when) => (times.find((t) => t[0] === name && t[1] === when) || [])[2];
  assert.ok(at("read", "start") < at("spaces", "end"), "the read began before the space's details came back");
  assert.ok(sent().some((s) => s.html), "the empty canvas went up");
  assert.match(r.stdout, /^status: Reading your brief$/m);

  // spaces get refused while the page is still being read: start ends only once the read has landed, so
  // nothing reaches work/ after it has said it failed (a retry can't race a late write).
  const refused = setup();
  fs.writeFileSync(path.join(refused.root, "page.html"), "<!DOCTYPE html><title>late</title>");
  const g = refused.fold(["start", "https://stage.test/s"], { FAKE_PAGE: path.join(refused.root, "page.html"), FAKE_GET_REFUSED: "1", FAKE_SLOW_READ: "1" });
  assert.equal(g.status, 1, g.stdout + g.stderr);
  assert.match(g.stderr, /^start: spaces get https:\/\/stage\.test\/s refused: not_found/m);
  const late = path.join(refused.folder, "work", "index.html"), landed = fs.existsSync(late) && fs.statSync(late).mtimeMs;
  assert.ok(landed, "the read had landed when start ended");
  const until = Date.now() + 1500; while (Date.now() < until);
  assert.equal(fs.statSync(late).mtimeMs, landed, "nothing written after start ended");
  assert.ok(!fs.existsSync(path.join(refused.folder, "draw", "space")), "no space kept");

  const other = setup();
  fs.mkdirSync(path.join(other.folder, "draw"), { recursive: true });
  fs.writeFileSync(path.join(other.folder, "draw", "space"), "99999999-2222-4333-8444-555555555555");
  fs.writeFileSync(path.join(other.root, "page.html"), "");
  const o = other.fold(["start", "https://stage.test/s"], { FAKE_PAGE: path.join(other.root, "page.html") });
  assert.equal(o.status, 2, o.stdout + o.stderr);
  assert.match(o.stderr, /this folder is for space 99999999/);
  assert.ok(!other.calls().some((c) => c[0] === "read"), "nothing read into a folder kept for another space");
  assert.ok(!fs.existsSync(path.join(other.folder, "work", "index.html")), "work/ untouched");
});

const STARTER = fs.readFileSync(path.join(__dirname, "..", "design", "assets", "starter.html"), "utf8");
const looksEmpty = (html, name = "the starter") => {
  assert.match(html, /\n<div data-ss-canvas-area>\n\n<\/div>\n/, `${name}: the canvas area is there, empty`);
  assert.doesNotMatch(html, /<meta name="ss-canvas"/, `${name}: no whole-page canvas meta`);
  assert.doesNotMatch(html, /ss-workspace/, `${name}: no workspace meta`);
  assert.match(html, /class="frame-back" data-ss-canvas-back/, `${name}: the frame is there`);
  assert.doesNotMatch(html, /^<section class="direction"/m, `${name}: no direction yet`);
  assert.match(html, /device views: a direction's phone or tablet view/, `${name}: the starter's styles are whole`);
};
// The page is there at once: the canvas and its frame, no direction yet, beside the first status.
test("start puts the starter's empty canvas up at once, on a new space and on a blank page, and never over a design", () => {
  const emptyOf = (sent) => sent.filter((s) => s.html).map((s) => s.html);
  const looks = looksEmpty;
  const made = setup();
  assert.equal(made.fold(["start", "--new", "Poster $& sale"]).status, 0);
  const pushed = emptyOf(made.sent());
  assert.equal(pushed.length, 1, "start --new pushes one page");
  looks(pushed[0], "start --new");
  assert.equal(pushed[0].match(/<title>[^<]*<\/title>/g).join(), "<title>Poster $&amp; sale</title>", "the canvas carries the new space's title, $ and all");
  // The status and the canvas go up side by side, once the space exists: neither waits for the other.
  const log = made.calls(), made_ = log.findIndex((a) => a[0] === "deploy");
  const status = log.findIndex((a) => a[0] === "live" && a.includes("Reading your brief")), canvas = log.findIndex((a) => a[0] === "call" && a[1] === "push_live");
  assert.ok(made_ >= 0 && status > made_ && canvas > made_, "the status and the canvas go up after the space is made");
  for (const [name, page] of Object.entries({ blank: PLATFORM_BLANK, design: '<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-section data-ss-id="direction-bunting"><h1 data-ss-id="bunting-title">Summer Street Party</h1></section>' })) {
    const one = setup();
    fs.writeFileSync(path.join(one.root, "page.html"), page);
    assert.equal(one.fold(["start", "https://stage.test/s"], { FAKE_PAGE: path.join(one.root, "page.html") }).status, 0);
    const sent = emptyOf(one.sent());
    if (name === "design") assert.equal(sent.length, 0, "a design gets no empty canvas over it");
    else {
      assert.equal(sent.length, 1, name); looks(sent[0], name); assert.match(sent[0], /<title>Untitled<\/title>/, `${name}: the canvas keeps the space's title`);
      // Spacesheep shows the skill's starter (spacesheep.yaml's starter:) on a blank page before the session is up,
      // with the space's title: start's empty canvas is the same page, so pushing it again changes nothing.
      assert.equal(sent[0], STARTER.replace(/<title>[^<]*<\/title>/, "<title>Untitled</title>"),
        "assets/starter.html is base.html without its directions, as start pushes it: after a change to base.html, write it again from base.html");
    }
  }
});

test("a space with no title gets Untitled in its page, as Spacesheep's starter does, so start's push is the same bytes", () => {
  const one = setup();
  fs.writeFileSync(path.join(one.root, "page.html"), PLATFORM_BLANK);
  assert.equal(one.fold(["start", "https://stage.test/s"], { FAKE_PAGE: path.join(one.root, "page.html"), FAKE_NO_TITLE: "1" }).status, 0);
  const sent = one.sent().filter((x) => x.html).map((x) => x.html);
  assert.equal(sent.length, 1);
  assert.equal(sent[0], STARTER.replace(/<title>[^<]*<\/title>/, "<title>Untitled</title>"));
});

test("spacesheep.yaml names the starter Spacesheep shows on a blank page, and it is the empty canvas", () => {
  const yaml = fs.readFileSync(path.join(__dirname, "..", "design", "spacesheep.yaml"), "utf8");
  assert.match(yaml, /^starter: assets\/starter\.html$/m);
  looksEmpty(STARTER);
});

// The space's title is the person's: start keeps it, and only `title`, on their pick, changes it.
test("start keeps the space's own title in the page and says so; title renames the space and the page, and nothing else", () => {
  const { root, folder, fold, calls } = setup();
  fs.writeFileSync(path.join(root, "page.html"), "");
  const r = fold(["start", "https://stage.test/s"], { FAKE_PAGE: path.join(root, "page.html") });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^title: Untitled \(the person's: keep it\)$/m);
  const page = path.join(folder, "work", "index.html"), before = fs.readFileSync(page, "utf8");
  assert.equal(before, starterAs("Untitled"));
  assert.ok(!calls().some((a) => a[0] === "spaces" && a[1] === "update"), "start renames nothing");
  const t = fold(["title", "Winter Talks <2026> $& $' $`"]);
  assert.equal(t.status, 0, t.stderr);
  assert.deepEqual(calls().filter((a) => a[0] === "spaces" && a[1] === "update"), [["spaces", "update", SPACE, "--title", "Winter Talks <2026> $& $' $`"]]);
  assert.equal(fs.readFileSync(page, "utf8"), before.replace("<title>Untitled</title>", () => "<title>Winter Talks &lt;2026&gt; $&amp; $' $`</title>"));
  assert.equal(fold(["title"]).status, 2, "a title is needed");
});

test("start keeps every other page, however empty it looks: a design, words, a picture, a script, CSS that draws, any mark added to sheep.new's page", () => {
  const body = (inner, attrs = "") => PLATFORM_BLANK.replace('<body data-ss-id="body"></body>', `<body data-ss-id="body"${attrs}>${inner}</body>`);
  const pages = {
    design: '<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-section data-ss-id="direction-bunting"><h1 data-ss-id="bunting-title">Summer Street Party</h1></section>',
    "no data-ss-id": "<!DOCTYPE html><title>Notice</title><p>The lift is out of service.</p>",
    "words on sheep.new's page": body("<p>Poster for the street party, 18 July</p>"),
    "an image": body('<img src="photo.jpg" alt="">'),
    "drawn by a script": body('<script>document.body.append("Open daily")</script>'),
    "a script in the head": PLATFORM_BLANK.replace("</head>", '<script>addEventListener("load", () => document.body.append("Open daily"))</script>\n</head>'),
    "words from CSS": PLATFORM_BLANK.replace("</style>", '  body::before { content: "Open daily" }\n</style>'),
    "a picture from CSS": body("", ' style="background: url(photo.jpg) center / cover"'),
    "a picture from CSS, unquoted": body("", " style=background:url(poster.png)"),
    "a picture from an attribute": body("", ' background="poster.png"'),
    "an outside stylesheet": PLATFORM_BLANK.replace("</head>", '<link rel="stylesheet" href="https://example.com/poster.css">\n</head>'),
    "words in a .ss- mark": body('<p class="ss-note">Keep me</p>'),
    "an empty .ss- mark that draws": body('<div class="ss-poster" style="width:200px;height:200px;background:red"></div>'),
    "the platform's own marks": body('\n<style data-ss-id="ss-style">p{color:red}</style>\n<div class="ss-mark"></div>\n'),
    "words after </body>": PLATFORM_BLANK.replace("</html>", "<p>Open daily</p>\n</html>"),
  };
  for (const [name, page] of Object.entries(pages)) {
    const { r, work, starter } = startOn(page);
    assert.equal(work, page, `${name}: work/ holds the page as it was`);
    assert.ok(!starter, `${name}: no draw/starter`);
    assert.doesNotMatch(r.stdout, /starter/, name);
  }
});

// fold.js keeps a copy of Spacesheep's new page. Run with SPACESHEEP_SRC=<the spacesheep repo> to check the copy
// against the platform's starterHtml: if they drift, start reads a new page as a design, the agent lays the
// starter by hand, and this test says so.
test("fold.js's copy of Spacesheep's new page matches starterHtml", { skip: !process.env.SPACESHEEP_SRC && "set SPACESHEEP_SRC to the spacesheep repo" }, () => {
  const src = fs.readFileSync(path.join(process.env.SPACESHEEP_SRC, "packages", "app", "src", "index.ts"), "utf8");
  const theirs = /function starterHtml\(title: string\): string \{\n  return `([\s\S]*?)`;\n\}/.exec(src);
  assert.ok(theirs, "starterHtml not found in packages/app/src/index.ts");
  const ours = /const platformBlank = \(title\) => `([\s\S]*?)`;/.exec(fs.readFileSync(FOLD, "utf8"));
  assert.equal(ours[1], theirs[1].replace("${escapeHtml(title)}", "${title}"));
  assert.equal(PLATFORM_BLANK, theirs[1].replace("${escapeHtml(title)}", "Untitled"));
});

test("focus sets the canvas's focus meta, and nothing else, then pushes the page; all puts it back", () => {
  const { folder, fold, sent } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const page = path.join(folder, "work", "index.html");
  const edited = BASE.replace('data-ss-id="direction-first" data-ss-thing="direction/first"', 'data-ss-id="direction-night-watch" data-ss-thing="direction/night-watch"');
  fs.writeFileSync(page, edited);
  assert.match(edited, /<meta name="ss-canvas-focus" content="all">/);
  const r = fold(["focus", "night-watch"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^focus: direction-night-watch, pushed$/m);
  const focused = edited.replace('<meta name="ss-canvas-focus" content="all">', '<meta name="ss-canvas-focus" content="direction-night-watch">');
  assert.equal(fs.readFileSync(page, "utf8"), focused);
  assert.equal(sent().at(-1).html, focused, "the focused page is the one pushed");
  assert.equal(fold(["focus", "all"]).status, 0);
  assert.equal(fs.readFileSync(page, "utf8"), edited);
});

test("focus refuses a direction the page doesn't have, and changes and pushes nothing", () => {
  const { folder, fold, sent } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const before = sent().length;
  const r = fold(["focus", "night-watch"]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /focus: give all or a direction on the page \(first, second, third\)/);
  assert.equal(fs.readFileSync(path.join(folder, "work", "index.html"), "utf8"), starterAs("Poster"));
  assert.equal(sent().length, before, "nothing pushed");
});

test("focus gives a page from before the meta its focus before </head>, in the writer's frame too", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const old = BASE.replace('<meta name="ss-canvas-focus" content="all">\n', "");
  for (const f of [["work", "index.html"], ["draw", "frame.html"]]) fs.writeFileSync(path.join(folder, ...f), old);
  assert.equal(fold(["focus", "second"]).status, 0);
  for (const f of [["work", "index.html"], ["draw", "frame.html"]])
    assert.equal(fs.readFileSync(path.join(folder, ...f), "utf8"), old.replace('</head>', '<meta name="ss-canvas-focus" content="direction-second">\n</head>'), f.join("/"));
});

test("a revision's first status: read's words (Reading your design unless given) go up before it reads; start's, when given, go up beside its read, and start pushes no page over the design", () => {
  const { root, folder, fold, calls } = setup();
  const design = BASE.replace("<title>", "<title>Street party · ");
  fs.writeFileSync(path.join(root, "page.html"), design);
  const env = { FAKE_PAGE: path.join(root, "page.html") };
  const r = fold(["start", "https://stage.test/s", "Making Big Day's 18 red"], env);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^status: Making Big Day's 18 red$/m);
  let log = calls();
  // start's calls run side by side, so its status isn't ordered against its read; it goes up, and no page does.
  assert.ok(log.some((a) => a[0] === "live" && a.includes("Making Big Day's 18 red")), "start's status went up");
  assert.ok(!log.some((a) => a[0] === "call" && a[1] === "push_live"), "start pushed nothing over the design");
  assert.ok(!log.some((a) => a.includes("Reading your brief")), "no brief status on a revision given its own words");
  for (const [args, words] of [[["read", "Making the 18 red"], "Making the 18 red"], [["read"], "Reading your design"]]) {
    const n = calls().length;
    const s = fold(args, env);
    assert.equal(s.status, 0, s.stdout + s.stderr);
    assert.match(s.stdout, new RegExp(`^status: ${words}$`, "m"));
    log = calls().slice(n);
    const at = log.findIndex((a) => a[0] === "live" && a.includes("--status") && a.includes(words));
    assert.ok(at >= 0, `${words}: pushed`);
    assert.ok(at < log.findIndex((a) => a[0] === "read"), `${words}: before the read`);
  }
  assert.equal(fs.readFileSync(path.join(folder, "draw", "card"), "utf8").trim(), "up", "the work card is up until a save");
  assert.equal(fold(["read", "-x"], env).status, 2, "a status can't start with -");
});

test("a save stopped at its time limit is saved only when a version with its message is newer than the space's newest before it", () => {
  const limit = { FOLD_SAVE_MS: "1500" };
  const again = "save again: if it landed after all, that save makes no second version";
  // The version landed before the CLI was stopped: a save, which goes on to its status and push.
  let { fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  assert.equal(fold(["save", "Big Day, red 18", "Checking details"], { ...limit, FAKE_HANG: "landed" }).status, 0);
  let w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  assert.match(w.stdout, /saved: Saved as version 2\. The server answered late: fold\.js stopped the CLI at 2 s, after the version was made\./);
  assert.match(w.stdout.trim().split("\n").pop(), /save done$/);
  let log = calls();
  const deployed = log.findIndex((a) => a[0] === "deploy" && a.includes("Big Day, red 18"));
  const reads = log.map((a, i) => (a[0] === "versions" && a.includes("--space-id") && a.includes(SPACE) ? i : -1)).filter((i) => i >= 0);
  assert.equal(reads.length, 2, "the history was read twice");
  assert.ok(reads[0] < deployed && log[reads[0]].includes("1"), "its newest version was read before the deploy");
  assert.ok(reads[1] > deployed, "and the history again after it");
  assert.ok(log.findIndex((a) => a[0] === "live" && a.includes("Checking details")) > reads[1], "the save went on to its status");
  // No version from this save: the only one with its message was made 10 s before it, or by another writer
  // with another page, so it isn't this save's. Or a history that can't be read, before or after: a failure
  // that says so, even when it landed.
  const before = "the space's history couldn't be read before the save (forbidden: This account may not do this here.)";
  for (const [more, said] of [
    [{ FAKE_HANG: "lost" }, `no answer from the server in 2 s, and the space has no version "Big Day, red 18" newer than its newest before this save; ${again}`],
    [{ FAKE_HANG: "other" }, `no answer from the server in 2 s, and the space has a version "Big Day, red 18" newer than its newest before this save, but not with the page this save sent; ${again}`],
    [{ FAKE_HANG: "lost", FAKE_HISTORY: "refused" }, `no answer from the server in 2 s, and ${before}; ${again}`],
    [{ FAKE_HANG: "landed", FAKE_HISTORY: "before" }, `no answer from the server in 2 s, and ${before}; ${again}`],
    [{ FAKE_HANG: "landed", FAKE_HISTORY: "after" }, `no answer from the server in 2 s, and the space's history can't be read (forbidden: This account may not do this here.); ${again}`],
  ]) {
    ({ fold, calls } = setup());
    assert.equal(fold(["start", "--new", "Poster"]).status, 0);
    assert.equal(fold(["save", "Big Day, red 18", "Checking details"], { ...limit, ...more }).status, 0);
    w = fold(["wait"]);
    assert.equal(w.status, 1, `wait must fail on a save that didn't land or can't be shown to (${JSON.stringify(more)})`);
    assert.equal(w.stdout.trim().split("\n").pop().slice(9), `save failed: ${said}`);
    assert.ok(!calls().some((a) => a[0] === "live" && a.includes("Checking details")), "a failed save puts no status back");
  }
});

test("a save the CLI calls failed is saved when a version with its message and its page is newer than the space's newest before it", () => {
  // The version was made, then the CLI said "deploy failed": a save, with no word of failure.
  let { fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  assert.equal(fold(["save", "Big Day, red 18", "Checking details"], { FAKE_FAIL: "landed" }).status, 0);
  let w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  assert.match(w.stdout, /saved: Saved as version 2\. The version was made, though the CLI didn't get the server's usual answer\./);
  assert.match(w.stdout.trim().split("\n").pop(), /save done$/);
  assert.doesNotMatch(w.stdout, /fail/i);
  const log = calls(), deployed = log.findIndex((a) => a[0] === "deploy" && a.includes("Big Day, red 18"));
  const read = log.findIndex((a, i) => i > deployed && a[0] === "versions");
  assert.ok(read > deployed, "the history was read after the deploy");
  assert.ok(log.findIndex((a, i) => i > read && a[0] === "call" && a[1] === "get_file") > read, "and then the new version's page");
  assert.ok(log.findIndex((a) => a[0] === "live" && a.includes("Checking details")) > deployed, "the save went on to its status");
  // No version from this save, or only another writer's with the same message and another page: the CLI's words, as before.
  for (const fail of ["lost", "other"]) {
    ({ fold, calls } = setup());
    assert.equal(fold(["start", "--new", "Poster"]).status, 0);
    assert.equal(fold(["save", "Big Day, red 18", "Checking details"], { FAKE_FAIL: fail }).status, 0);
    w = fold(["wait"]);
    assert.equal(w.status, 1, `wait must fail on a save that didn't land (${fail})`);
    assert.equal(w.stdout.trim().split("\n").pop().slice(9), "save failed: deploy failed: Network connection lost.");
    assert.ok(!calls().some((a) => a[0] === "live" && a.includes("Checking details")), "a failed save puts no status back");
  }
});

test("a save refused on purpose stays refused, even when a version with its message and its page lands meanwhile", () => {
  // Another writer saved the same page under the same message while this save was refused: the refusal
  // stands, and the history isn't read after it.
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), "<!DOCTYPE html><title>Notice</title><p>The lift is out of service.</p>");
  assert.equal(fold(["save", "Notice", "Saving the notice"], { FAKE_REFUSE: "1", FAKE_OTHER: "1" }).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 1, "wait must fail on a refused save");
  assert.match(w.stdout.trim().split("\n").pop(), /^\d\d:\d\d:\d\d save refused: index\.html would shrink from 38318 to \d+ bytes/);
  assert.doesNotMatch(w.stdout, /Saved as version/);
  const log = calls(), deployed = log.findIndex((a) => a[0] === "deploy" && a.includes("-m"));
  assert.ok(deployed >= 0, "the save was sent");
  assert.ok(!log.some((a, i) => i > deployed && (a[0] === "versions" || (a[0] === "call" && a[1] === "get_file"))), "no history or page read after the refusal");
  assert.ok(!log.some((a) => a[0] === "live" && a.includes("Saving the notice")), "a refused save puts no status back");
});

// A build drawn as parts and saved: the Programme starts at 2pm, and the writer's frame and part stay in draw/.
function built() {
  const t = setup();
  const { root, folder, fold } = t;
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"),
    '<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-id="direction-programme" data-ss-label="Programme"><!-- part:programme --><p>Drawing</p><!-- /part:programme --></section>');
  fs.mkdirSync(path.join(folder, "draw", "programme"));
  fs.writeFileSync(path.join(folder, "draw", "programme", "01.html"), '<!-- status: Programme: the times -->\n<p data-ss-id="programme-times">Music from 2pm, food from 3pm, dancing from 5pm</p>\n');
  spawnSync("sleep", ["0.5"]);
  assert.equal(fold(["write"]).status, 0);
  const s = fold(["stop", "Programme poster"]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  const saved = fs.readFileSync(path.join(root, "deployed.html"), "utf8");
  assert.match(saved, /Music from 2pm/);
  return { ...t, saved };
}

test("a revision's save sends the page as read and edited: the last build's frame and parts are put aside, never folded back over it", () => {
  const { root, folder, fold, calls, saved } = built();
  fs.writeFileSync(path.join(root, "page.html"), saved);
  const r = fold(["read", "Making the Programme start at 3pm"], { FAKE_PAGE: path.join(root, "page.html") });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /the last build's frame and parts are put aside in draw\/_old\/[^:]+: edit work\/index\.html/);
  assert.ok(!fs.existsSync(path.join(folder, "draw", "frame.html")) && !fs.existsSync(path.join(folder, "draw", "programme")), "nothing left to fold");
  const [old] = fs.readdirSync(path.join(folder, "draw", "_old"));
  assert.ok(fs.existsSync(path.join(folder, "draw", "_old", old, "frame.html")), "the frame is kept aside");
  assert.match(fs.readFileSync(path.join(folder, "draw", "_old", old, "programme", "01.html"), "utf8"), /Music from 2pm/, "and the part");
  // The session's edit, in work/index.html, as section 7 says.
  const page = path.join(folder, "work", "index.html");
  fs.writeFileSync(page, fs.readFileSync(page, "utf8").replace("Music from 2pm, food from 3pm, dancing from 5pm", "Music from 3pm, food from 4pm, dancing from 6pm"));
  assert.equal(fold(["save", "Programme starts at 3pm", "Programme now starts at 3pm"]).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  assert.doesNotMatch(w.stdout, /folded/);
  const sent = fs.readFileSync(path.join(root, "deployed.html"), "utf8");
  assert.match(sent, /Music from 3pm/, "the save carries the edit");
  assert.doesNotMatch(sent, /Music from 2pm/);
  // A later writer takes its frame from that page, and no old part folds back in.
  const n = calls().length;
  assert.equal(fold(["write"]).status, 0);
  const s = fold(["stop", "Programme, again"]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  assert.ok(calls().slice(n).some((a) => a[0] === "deploy"), "stop saved");
  assert.match(fs.readFileSync(path.join(root, "deployed.html"), "utf8"), /Music from 3pm/);
});

test("a revision's read moves only a part's own files: a part named after fold.js's files (space, card, stop, starter, old, _old) leaves those files where they are", () => {
  const t = setup();
  const { root, folder, fold, calls } = t;
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const names = ["space", "card", "stop", "starter", "old", "programme"];
  const parts = names.map((n) => `<!-- part:${n} --><p>Drawing</p><!-- /part:${n} -->`).join("") + "<!-- part:_old --><!-- /part:_old -->";
  fs.writeFileSync(path.join(folder, "work", "index.html"), `<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-id="direction-programme" data-ss-label="Programme">${parts}</section>`);
  fs.writeFileSync(path.join(folder, "draw", "frame.html"), fs.readFileSync(path.join(folder, "work", "index.html")));
  // The parts a writer would read: a folder for "old" and "programme".
  for (const d of ["old", "programme"]) { fs.mkdirSync(path.join(folder, "draw", d)); fs.writeFileSync(path.join(folder, "draw", d, "01.html"), `<p>${d}: the times</p>\n`); }
  const own = ["space", "starter"].map((f) => [f, fs.readFileSync(path.join(folder, "draw", f), "utf8")]);
  fs.writeFileSync(path.join(root, "page.html"), fs.readFileSync(path.join(folder, "work", "index.html")));
  for (const round of [1, 2]) { // twice: the second read finds the first one's draw/_old/ and the part "old" already moved
    if (round === 2) { fs.writeFileSync(path.join(folder, "draw", "frame.html"), "<!-- part:old --><!-- /part:old --><!-- part:_old --><!-- /part:_old -->"); spawnSync("sleep", ["0.01"]); }
    const r = fold(["read", "Moving the Programme"], { FAKE_PAGE: path.join(root, "page.html") });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
  for (const [f, text] of own) assert.equal(fs.readFileSync(path.join(folder, "draw", f), "utf8"), text, `draw/${f} stays`);
  assert.equal(fs.readFileSync(path.join(folder, "draw", "card"), "utf8").trim(), "up", "draw/card stays, as read's status left it");
  assert.ok(!fs.existsSync(path.join(folder, "draw", "stop")), "no draw/stop appears");
  const kept = fs.readdirSync(path.join(folder, "draw", "_old")).sort();
  assert.equal(kept.length, 2, "one folder per read, and draw/_old/ itself never moved");
  const first = path.join(folder, "draw", "_old", kept[0]);
  assert.deepEqual(fs.readdirSync(first).sort(), ["frame.html", "old", "programme"]);
  assert.equal(fs.readFileSync(path.join(first, "old", "01.html"), "utf8"), "<p>old: the times</p>\n");
  assert.deepEqual(fs.readdirSync(path.join(folder, "draw", "_old", kept[1])), ["frame.html"]);
  // The folder still saves: draw/space is still its space.
  const n = calls().length;
  assert.equal(fold(["save", "Programme moved", "Programme moved"]).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  assert.ok(calls().slice(n).some((a) => a[0] === "deploy"), "the save deployed");
});

test("a save or stop never folds draw/ over an edit made in work/index.html since fold.js wrote it: it fails, says where to edit, and saves nothing", () => {
  const { root, folder, fold, calls } = built();
  const page = path.join(folder, "work", "index.html");
  fs.writeFileSync(page, fs.readFileSync(page, "utf8").replace("Music from 2pm", "Music from 3pm"));
  // The frame has moved on since (a renamed heading), so folding would undo the edit.
  const frame = path.join(folder, "draw", "frame.html");
  fs.writeFileSync(frame, fs.readFileSync(frame, "utf8").replace("<title>Poster</title>", "<title>Street party poster</title>"));
  const n = calls().length;
  assert.equal(fold(["save", "Programme starts at 3pm", "Checking"]).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 1, "wait must fail");
  assert.equal(w.stdout.trim().split("\n").pop().slice(9), "save failed: work/index.html was changed after fold.js last wrote it, and folding draw/ (the frame and its parts) over it would undo that change. Make the change in draw/frame.html, or in the part it belongs to (draw/<slug>/NN.html), then save again");
  const s = fold(["stop", "Programme starts at 3pm"]);
  assert.equal(s.status, 1);
  assert.match(s.stderr, /^stop: work\/index\.html was changed after fold\.js last wrote it.*; nothing saved$/m);
  assert.ok(!calls().slice(n).some((a) => a[0] === "deploy" || (a[0] === "call" && a[1] === "push_live")), "no save and no page push");
  assert.match(fs.readFileSync(page, "utf8"), /Music from 3pm/, "the edit is still there");
  assert.match(fs.readFileSync(path.join(root, "deployed.html"), "utf8"), /Music from 2pm/, "the space keeps its version");
});

test("a save pushes the page after its upload only when it changed during it, so the saved version isn't marked live again", () => {
  for (const touch of [false, true]) {
    const { folder, fold, calls, sent } = setup();
    assert.equal(fold(["start", "--new", "Poster"]).status, 0);
    fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-id="direction-bunting" data-ss-label="Bunting"><p>Street party</p></section>');
    assert.equal(fold(["save", "Bunting", "Checking details"], touch ? { FAKE_TOUCH: "1" } : {}).status, 0);
    const w = fold(["wait"]);
    assert.equal(w.status, 0, w.stdout + w.stderr);
    const log = calls(), deployed = log.findIndex((a) => a[0] === "deploy" && a.includes("Bunting"));
    const k = log.slice(0, deployed).filter((a) => a[0] === "call").length; // push_live calls before the deploy
    const after = sent().slice(k).filter((x) => "html" in x);
    assert.ok(log.slice(deployed).some((a) => a[0] === "live" && String(a.at(-1)).endsWith("Checking details")), "the status still goes after the save");
    if (!touch) {
      assert.deepEqual(after, [], "no page push after an unchanged save");
      assert.doesNotMatch(w.stdout, /pushed the page again/);
    } else {
      assert.equal(after.length, 1);
      assert.match(after[0].html, /folded during the save -->$/, "the newer page is pushed");
      assert.match(w.stdout, /pushed the page again: it changed during the save/);
    }
  }
});

test("SKILL.md's fetch command writes a file whole, asking page by page as the store serves it", () => {
  // A stand-in npx that answers `skills get … --path <file> --offset <n> --json` as the store does: a page of the file
  // counted in code points, and next_offset, 0 once the file has ended.
  const SKILL = path.join(__dirname, "..", "design");
  const line = fs.readFileSync(path.join(SKILL, "SKILL.md"), "utf8").split("\n").find((l) => l.startsWith("**Getting this skill:**"));
  const cmd = line.match(/a file is fetched with `(.+? > <where>)`/)[1];
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "fetch-test-")), bin = path.join(root, "bin");
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, "npx"), `#!/usr/bin/env node
const fs = require("fs"), path = require("path"), a = process.argv.slice(2);
fs.appendFileSync(path.join(process.env.FAKE_DIR, "calls.log"), JSON.stringify(a) + "\\n");
const file = a[a.indexOf("--path") + 1], o = a.indexOf("--offset"), at = o < 0 ? 0 : Number(a[o + 1]), page = Number(process.env.FAKE_PAGE);
const all = Array.from(fs.readFileSync(path.join(process.env.FAKE_SKILL, file), "utf8")), end = Math.min(at + page, all.length);
console.log(JSON.stringify({ file: { path: file, text: all.slice(at, end).join(""), media_type: "text/plain" }, next_offset: end < all.length ? end : 0 }));
`, { mode: 0o755 });
  const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, FAKE_DIR: root, FAKE_SKILL: SKILL, FAKE_PAGE: "20000" };
  for (const file of ["assets/fold.js", "assets/base.html", "SKILL.md"]) {
    fs.rmSync(path.join(root, "calls.log"), { force: true });
    const out = path.join(root, path.basename(file));
    const r = spawnSync("sh", ["-c", cmd.replace("<file>", file).replace("<where>", out)], { env, encoding: "utf8", timeout: 60000 });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(fs.readFileSync(out).equals(fs.readFileSync(path.join(SKILL, file))), `${file} is written whole`);
    const n = Array.from(fs.readFileSync(path.join(SKILL, file), "utf8")).length;
    const offsets = fs.readFileSync(path.join(root, "calls.log"), "utf8").trim().split("\n").map((l) => { const a = JSON.parse(l), o = a.indexOf("--offset"); return o < 0 ? 0 : Number(a[o + 1]); });
    assert.deepEqual(offsets, Array.from({ length: Math.ceil(n / 20000) }, (_, i) => i * 20000), `${file}: one call a page, each from the last answer's next_offset`);
  }
  // fold.js and base.html are each more than one page at the store's size, so one call would cut them.
  for (const file of ["assets/fold.js", "assets/base.html"]) assert.ok(fs.statSync(path.join(SKILL, file)).size > 36000, file);
});

test("SKILL.md puts up a status naming the fetch before the first file is fetched", () => {
  // The fetch is the run's longest quiet stretch before fold.js's first status: the line says so on the page first.
  const line = fs.readFileSync(path.join(__dirname, "..", "design", "SKILL.md"), "utf8").split("\n").find((l) => l.startsWith("**Getting this skill:**"));
  const cmd = line.match(/`(npx -y spacesheep@latest live push [^`]+)`/)[1];
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "fetch-status-test-")), bin = path.join(root, "bin");
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, "npx"), `#!/usr/bin/env node
require("fs").appendFileSync(require("path").join(process.env.FAKE_DIR, "calls.log"), JSON.stringify(process.argv.slice(2)) + "\\n");
`, { mode: 0o755 });
  const link = "https://spacesheep.dev/@someone/poster";
  const r = spawnSync("sh", ["-c", cmd.replace("<link>", link)], { env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, FAKE_DIR: root }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, "calls.log"), "utf8")), ["-y", "spacesheep@latest", "live", "push", "--space", link, "--status", "Fetching the Design skill"]);
  assert.ok(line.indexOf(cmd) < line.indexOf("Read a reference only"), "said in the fetch's own paragraph");
});

test("a save with pictures takes a direction at 1440 and 390, and each of its device views once, at its frame's width", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Poster</title>'
    + '<section class="direction" data-ss-frame="desktop" data-ss-id="direction-bunting" data-ss-label="Bunting"><p>Street party</p></section>'
    + '<section class="direction" data-view-of="bunting" data-ss-frame="phone" data-ss-id="direction-bunting-phone" data-ss-label="Bunting · Phone"><p>Street party</p></section>'
    + '<section class="direction" data-view-of="bunting" data-ss-frame="tablet" data-ss-id="direction-bunting-tablet" data-ss-label="Bunting · Tablet"><p>Street party</p></section>');
  assert.equal(fold(["save", "Bunting", "Checking details", "pictures"], { FAKE_SHOT: "1" }).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  const at = (a, k) => a[a.indexOf(k) + 1];
  const shots = calls().filter((a) => a[0] === "spaces" && a[1] === "screenshot").map((a) => `${at(a, "--section")} ${at(a, "--width")}x${at(a, "--height")}`).sort();
  assert.deepEqual(shots, ["direction-bunting 1440x1000", "direction-bunting 390x844", "direction-bunting-phone 390x844", "direction-bunting-tablet 820x1180"]);
  assert.match(w.stdout, /pictures done: 4 pictures, no layout faults/);
  for (const f of ["bunting-1440.png", "bunting-390.png", "bunting-phone-390.png", "bunting-tablet-820.png"]) assert.ok(fs.existsSync(path.join(folder, f)), f);
});

test("kit brings a page made before device views up to the starter's switcher and container rules, and changes nothing else", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  // The starter as it was: a switcher that tabs every section, no device row, kit rules on the window's width.
  const span = /\/\* switcher: start \*\/[\s\S]*?\/\* switcher: end \*\//g;
  const was = ["/* switcher: start */\n  .switcher { position: sticky; }\n  /* switcher: end */",
    "/* switcher: start */\n(() => { const all = () => [...document.querySelectorAll('section.direction')]; })();\n/* switcher: end */"];
  let i = 0;
  const old = BASE.replace(span, () => was[i++]).replace(/\n *<div class="switcher-views"[^>]*><\/div>/, "")
    .replace(/@container \(max-width: 40rem\)/g, "@media (max-width: 40rem)").replace("5cqi", "5vw")
    .replace(/\n *<div class="export no-print">.*/, "").replace("<!-- design: end -->\n", "")
    .replace(".k-stats > :nth-child(3):last-child {", ".k-stats:has(> :nth-child(3):last-child) > :last-child {");
  assert.equal(i, 2);
  assert.match(old, /\.k-stats:has\(> :nth-child\(3\):last-child\) > :last-child/, "the page as it was has the stat row's :has rule, which restyled every block on a canvas drag");
  assert.doesNotMatch(old, /class="export|<!-- design: end -->/, "the page as it was has no Export and no end mark");
  assert.notEqual(old, BASE);
  const page = path.join(folder, "work", "index.html");
  fs.writeFileSync(page, old);
  const n = calls().length;
  const r = fold(["kit"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^kit: the canvas area, the switcher, Export, the device buttons' row, the kit's phone rules and the layout check are now the starter's; nothing pushed$/m);
  assert.equal(fs.readFileSync(page, "utf8"), BASE);
  assert.match(fold(["kit"]).stdout, /^kit: already current$/m);
  assert.equal(calls().length, n, "kit pushes nothing");
  fs.writeFileSync(page, "<!DOCTYPE html><title>Poster</title><section class=\"direction\" data-ss-id=\"direction-bunting\"></section>");
  const bare = fold(["kit"]);
  assert.equal(bare.status, 2);
  assert.match(bare.stderr, /^kit: work\/index\.html has no starter switcher/m);
});

test("kit gives a page with no layout check the starter's, so the save's pictures are measured; a marked one becomes the starter's", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const check = /\/\* check: start \*\/[\s\S]*?\/\* check: end \*\//;
  const [mark] = BASE.match(check);
  const page = path.join(folder, "work", "index.html");
  // A page from before the check: nothing in it asks for ss-fault/, so a save could measure nothing.
  const old = BASE.replace(check, "");
  assert.doesNotMatch(old, /ss-fault\//);
  fs.writeFileSync(page, old);
  const n = calls().length;
  const r = fold(["kit"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^kit: the canvas area, the switcher, Export, the device buttons' row, the kit's phone rules and the layout check are now the starter's; nothing pushed$/m);
  const out = fs.readFileSync(page, "utf8");
  assert.equal(out.split(mark).length, 2, "the starter's check, once");
  assert.ok(out.includes(`<script>\n${mark}\n</script>\n<!-- design: end -->\n</body>`), "in a <script> of its own, at the page's end");
  assert.match(fold(["kit"]).stdout, /^kit: already current$/m);
  // A marked check from an earlier starter is replaced by the starter's, in place.
  fs.writeFileSync(page, BASE.replace(check, "/* check: start */\nif (false) {}\n/* check: end */"));
  assert.equal(fold(["kit"]).status, 0);
  assert.equal(fs.readFileSync(page, "utf8"), BASE);
  // An unmarked check measures already: it stays as it is, and no second one is added.
  const unmarked = BASE.replace("/* check: start */\n", "").replace("/* check: end */\n", "");
  fs.writeFileSync(page, unmarked);
  assert.match(fold(["kit"]).stdout, /^kit: already current$/m);
  assert.equal(fs.readFileSync(page, "utf8"), unmarked);
  assert.equal(calls().length, n, "kit pushes nothing");
});

test("a folder from before run records gets them, as none, from the next command once no save or writer runs in it", async () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  const rec = (n) => path.join(folder, "draw", `${n}.run`);
  for (const n of ["writer", "save"]) fs.rmSync(rec(n));
  // A process that looks like a save, working in this folder: the records stay missing and nothing starts.
  const hold = (cwd) => require("child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)", "fold.js", "save", "Frame"], { cwd, stdio: "ignore" });
  const end = (p) => { const gone = new Promise((ok) => p.once("exit", ok)); p.kill("SIGKILL"); return gone; };
  const here = hold(folder);
  try {
    const r = fold(["save", "Frame"]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp(`^draw/writer\\.run and draw/save\\.run missing, and a run may be going in this folder \\(process ${here.pid}: .*fold\\.js save Frame\\)`, "m"));
    assert.match(r.stderr, /^save: draw\/save\.run is missing, so fold\.js can't tell whether a save is still running here; it may be\. Nothing started/m);
    assert.ok(!fs.existsSync(rec("save")) && !fs.existsSync(rec("writer")));
  } finally { await end(here); }
  // The same process in another folder doesn't hold this one; with this one's gone, the records are set up.
  const there = hold(root);
  try {
    const r = fold(["wait"]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^set up draw\/writer\.run and draw\/save\.run as none: this folder is from before fold\.js kept run records, and no save or writer is running in it$/m);
    assert.match(r.stdout, /^no save has run$/m);
  } finally { await end(there); }
  for (const n of ["writer", "save"]) assert.equal(fs.readFileSync(rec(n), "utf8"), "none\n");
  assert.doesNotMatch(fold(["wait"]).stdout, /set up/, "once only");
  // A record that is there but holds no run is still unknown: only a missing one is set up.
  fs.writeFileSync(rec("save"), "garbage\n");
  const g = fold(["wait"]);
  assert.equal(g.status, 1);
  assert.match(g.stdout, /^can't tell whether a save is running or how it went: draw\/save\.run doesn't hold a run/m);
});

test("a run's record written by another command while an older folder's processes are listed is never replaced by none", () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Notice"]).status, 0);
  const rec = (n) => path.join(folder, "draw", `${n}.run`);
  for (const n of ["writer", "save"]) fs.rmSync(rec(n));
  // A stand-in ps: as fold.js lists the processes, another command writes its save's record (begin's first write,
  // no process group yet), then the list shows nothing that runs here. Its folder is fold.js's.
  const run = `0123456789abcdef ${Date.now() + 600000} -\n`;
  fs.writeFileSync(path.join(root, "bin", "ps"), `#!/bin/sh\nprintf '%s\\n' '${run.trim()}' > draw/save.run\necho "    1     0 /sbin/launchd"\n`, { mode: 0o755 });
  const r = fold(["kit"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.readFileSync(rec("save"), "utf8"), run, "the run's record stays");
  assert.equal(fs.readFileSync(rec("writer"), "utf8"), "none\n", "the record nobody wrote is set up");
  assert.match(r.stdout, /^set up draw\/writer\.run as none: /m);
  assert.match(r.stdout, /^draw\/save\.run appeared while the processes were checked \(another fold\.js command wrote it\): left as it is$/m);
  assert.deepEqual(fs.readdirSync(path.join(folder, "draw")).filter((f) => f.endsWith(".new")), [], "no copy left behind");
});

test("kit brings a page a Shepherd turn made from shepherd.html up to the starter: its switcher, Export, device row and layout check", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const span = /\/\* switcher: start \*\/[\s\S]*?\/\* switcher: end \*\//g;
  const shepherd = fs.readFileSync(path.join(__dirname, "..", "design", "assets", "shepherd.html"), "utf8");
  const page = path.join(folder, "work", "index.html");
  // A page from an older shepherd.html still has the bar's zoom figure, which the canvas area now draws itself.
  const zoom = '    <output class="frame-zoom" aria-label="Zoom" hidden></output>\n';
  fs.writeFileSync(page, shepherd.replace(/(?=    <button type="button" class="frame-use")/, zoom));
  assert.ok(fs.readFileSync(page, "utf8").includes(zoom));
  const n = calls().length;
  const r = fold(["kit"]);
  assert.equal(r.status, 0, r.stderr);
  const out = fs.readFileSync(page, "utf8");
  assert.deepEqual(out.match(span), BASE.match(span), "the starter's switcher styles and script");
  assert.ok(out.includes(BASE.match(/<div class="export no-print">.*<\/p><\/div>/)[0]), "Export in the bar");
  assert.match(out, /class="switcher-views"/);
  assert.doesNotMatch(out, /frame-zoom/, "the old zoom figure goes");
  assert.equal(out.split(BASE.match(/\/\* check: start \*\/[\s\S]*?\/\* check: end \*\//)[0]).length, 2, "the layout check, once");
  assert.ok(out.endsWith("<!-- design: end -->\n</body>\n</html>\n"));
  assert.match(fold(["kit"]).stdout, /^kit: already current$/m);
  assert.equal(calls().length, n, "kit pushes nothing");
});

test("kit gives a one-design page that dropped the switcher's tabs, script and nav the script and a device row", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  // One design as the starter said before views: one section, no tabs, no switcher script, no nav.
  const span = /\/\* switcher: start \*\/[\s\S]*?\/\* switcher: end \*\//g;
  const [styles, script] = BASE.match(span);
  const old = BASE.replace(styles, "/* switcher: start */\n  .switcher { position: sticky; }\n  /* switcher: end */").replace(script, "")
    .replace(/\n<nav\b[\s\S]*?<\/nav>\n/, "\n")
    .replace(/\n<section class="direction"[^>]*data-ss-id="direction-second"[\s\S]*?<\/section>\n/, "\n")
    .replace(/\n<section class="direction"[^>]*data-ss-id="direction-third"[\s\S]*?<\/section>\n/, "\n")
    .replace(/@container \(max-width: 40rem\)/g, "@media (max-width: 40rem)").replace("5cqi", "5vw");
  assert.equal((old.match(span) || []).length, 1);
  assert.doesNotMatch(old, /<nav\b|class="switcher-tabs"|<section[^>]*direction-second/);
  const page = path.join(folder, "work", "index.html");
  fs.writeFileSync(page, old);
  const n = calls().length;
  const r = fold(["kit"]);
  assert.equal(r.status, 0, r.stderr);
  const out = fs.readFileSync(page, "utf8");
  assert.deepEqual(out.match(span), [styles, script], "the starter's styles and script, each once");
  assert.match(out, /<script>\n\/\* switcher: start \*\/[\s\S]*?\/\* switcher: end \*\/\n<\/script>\n<!-- design: end -->\n<\/body>/, "the script in a <script> of its own, at the page's end, before its end mark");
  // Its nav: a row holding Export alone, and the device row.
  const exp = BASE.match(/<div class="export no-print">.*<\/p><\/div>/)[0];
  assert.ok(out.includes(`<body>\n<nav class="switcher no-print" aria-label="Design views" data-ss-react="off">\n  <div class="switcher-row">\n    ${exp}\n  </div>\n  <div class="switcher-views" role="group" aria-label="Device views"></div>\n</nav>`), "a nav with Export and the device row");
  assert.doesNotMatch(out, /@media \(max-width: 40rem\)|5vw/);
  // The script runs without tabs, and the nav that holds only the device row shows only with buttons.
  assert.doesNotMatch(script, /if \(!tabsNow\(\)\) return;/);
  assert.match(styles, /\.switcher:has\(> \.switcher-views:only-child:empty\)/);
  assert.match(fold(["kit"]).stdout, /^kit: already current$/m);
  assert.equal(calls().length, n, "kit pushes nothing");
});

test("copy puts one direction alone, its views with it, in a new space named after it, and leaves this space as it was", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  assert.equal(fold(["round", "second", "Bolder"]).status, 0);
  const file = path.join(folder, "work", "index.html"), rounded = fs.readFileSync(file, "utf8"), end = rounded.lastIndexOf("</section>") + 11;
  const view = (of) => `<section class="direction" data-view-of="${of}" data-ss-frame="phone" data-ss-section data-ss-id="${of}-phone" data-ss-label="Phone"><p>${of} on a phone</p></section>\n`;
  fs.writeFileSync(file, rounded.slice(0, end) + view("first") + view("second") + rounded.slice(end));
  const before = fs.readFileSync(file, "utf8"), n = calls().length;
  const r = fold(["copy", "second"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^copy: Second alone in a new space, private: https:\/\/stage\.test\/s; this space is as it was$/m);
  assert.deepEqual(calls().slice(n), [["deploy", "draw/_copy/second", "--title", "Second", "--skill", "@spacesheep/design", "--json"]], "one deploy, of the copy, as a new space, naming the skill");
  assert.equal(fs.readFileSync(file, "utf8"), before, "work/index.html as it was");
  const copy = fs.readFileSync(path.join(folder, "draw", "_copy", "second", "index.html"), "utf8");
  assert.deepEqual([...copy.matchAll(/<section class="direction"[^>]*data-ss-id="([a-z-]+)"/g)].map((m) => m[1]), ["direction-second", "second-phone"]);
  assert.match(copy, /<title>Second<\/title>/);
  assert.match(copy, /<meta name="ss-canvas-focus" content="direction-second">/);
  assert.ok(before.includes("data-round-lines data-ss-id") && !copy.includes("data-round-lines data-ss-id"), "no lines to directions that aren't there");
  assert.deepEqual([...copy.matchAll(/<aside class="about[^>]*data-about-of="([a-z-]+)"/g)].map((m) => m[1]), ["second"], "its own about block, and no other");
  const wrong = fold(["copy", "fourth"]);
  assert.equal(wrong.status, 2);
  assert.match(wrong.stderr, /^copy: give a direction on the page \(first, second, third, bolder\)$/m);
});

// A round's sections, lines and token rules, read back from the page.
const sectionsOf = (page) => [...page.matchAll(/^<section class="direction"[^>]*>[\s\S]*?^<\/section>/gm)].map((m) => m[0]);
const attr = (html, name) => (html.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];

// The round lines' block alone: the paths in it are its lines (the bar's Export icon has one of its own).
const linesOf = (page) => page.match(/<div class="no-print" data-round-lines[\s\S]*?<\/div>/)[0];
test("round puts each version in a row of its own below everything, joined to its parent by a line, with its tokens, and changes nothing earlier", () => {
  const { folder, fold, sent } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), before = fs.readFileSync(file, "utf8"), pushes = sent().length;
  const r = fold(["round", "second", "Bolder", "Quieter", "Wider"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^round: B1 Bolder, B2 Quieter and B3 Wider under B Second, in a new row joined to it by lines \(bolder, quieter, wider\), each with its tokens; the canvas shows every direction; nothing pushed$/m);
  const page = fs.readFileSync(file, "utf8"), all = sectionsOf(page);
  assert.deepEqual(all.slice(0, 3), sectionsOf(before), "the first round's sections are as they were");
  const versions = all.slice(3);
  assert.deepEqual(versions.map((s) => [attr(s, "data-ss-id"), attr(s, "data-version-of"), attr(s, "data-ss-frame"), attr(s, "data-ss-label"), attr(s, "data-ss-x"), attr(s, "data-ss-y")]), [
    ["direction-bolder", "second", "desktop", "Bolder", "0", "1800"],
    ["direction-quieter", "second", "desktop", "Quieter", "1600", "1800"],
    ["direction-wider", "second", "desktop", "Wider", "3200", "1800"],
  ], "a row under the first, centred under Second, 320 px below its bottom to the top of its about blocks, which stand 680 px above it");
  for (const v of ["bolder", "quieter", "wider"]) {
    const s = versions.find((x) => attr(x, "data-ss-id") === `direction-${v}`);
    const n = v[0].toUpperCase() + v.slice(1);
    assert.ok(s.includes(`<div class="card-menu no-print" data-ss-canvas="label"><button type="button" class="menu-open" aria-haspopup="menu" aria-expanded="false" aria-label="Menu for ${n}">⋯</button>`) &&
      s.includes(`data-ss-say="Use ${n}" title="Use ${n}"><span class="use">Use this</span>`) && s.includes(`data-ss-say="Another round of ${n}: 3 more below it" title="Another round of ${n}: 3 more below it">Another round</button>`), `${v} has its menu`);
    assert.match(s, new RegExp(`<!-- part:${v} --><div class="drawing" data-ss-id="${v}-drawing">[\\s\\S]*<!-- /part:${v} -->`), `${v} has its empty part`);
    assert.ok(page.includes(`  [data-ss-id="direction-${v}"] { --brand-ink: #f2efe8; --brand-ground: #15171c; --brand-accent: #ffb703; --font-display: "Avenir Next", Futura, "Gill Sans", sans-serif; --font-body: "Avenir Next", "Segoe UI", sans-serif; }\n`), `${v} starts from Second's tokens`);
  }
  const lines = page.match(/<div class="no-print" data-round-lines data-ss-id="round-lines" aria-hidden="true" data-ss-x="([-\d.]+)" data-ss-y="([-\d.]+)" style="width:([\d.]+)px!important;height:([\d.]+)px!important"><svg[^>]*>((?:<path d="[^"]*"\/>)*)<\/svg><\/div>/);
  assert.ok(lines, "one lines block");
  assert.deepEqual(lines.slice(1, 5), ["638", "800", "3204", "320"], "from Second's bottom to the tops of the versions' about blocks");
  assert.deepEqual([...lines[5].matchAll(/d="([^"]*)"/g)].map((m) => m[1]), [
    "M2 320V112Q2 96 18 96H1586Q1602 96 1602 80V0", "M1602 320V0", "M3202 320V112Q3202 96 3186 96H1618Q1602 96 1602 80V0",
  ], "each line from its version's top middle up, across 96 px under Second, and up to Second's bottom middle");
  assert.ok(sectionsOf(page.slice(page.indexOf(lines[0]))).length === 0, "the lines come after the last direction");
  const abouts = [...page.matchAll(/<aside class="about no-print" data-about-of="([a-z-]+)" data-ss-id="\1-about" data-ss-x="(-?\d+)" data-ss-y="(-?\d+)" style="width:(\d+)px">\n  <!-- part:\1-about -->/g)].map((m) => m.slice(1));
  assert.deepEqual(abouts.slice(3), [["bolder", "0", "1120", "1280"], ["quieter", "1600", "1120", "1280"], ["wider", "3200", "1120", "1280"]], "each version's about block, 640 px above it, after the page's others");
  assert.ok(page.indexOf('data-about-of="wider"') < page.indexOf('<section class="direction"', page.indexOf("\n<div data-ss-canvas-area>")), "the about blocks come before the directions");
  assert.equal(page.match(/\/\* rounds: start \*\//g).length, 1, "the lines' rules once");
  assert.match(page, /<meta name="ss-canvas-focus" content="all">/);
  assert.equal(sent().length, pushes, "nothing pushed");
  // A round from a version: a row below that one, and every line drawn again in the one block.
  assert.equal(fold(["round", "bolder", "Bolder Still", "Plain"]).status, 0);
  const again = fs.readFileSync(file, "utf8"), next = sectionsOf(again);
  assert.deepEqual(next.slice(0, 6), all, "the first two rounds are as they were");
  assert.deepEqual(next.slice(6).map((s) => [attr(s, "data-version-of"), attr(s, "data-ss-x"), attr(s, "data-ss-y")]), [["bolder", "-800", "3600"], ["bolder", "800", "3600"]]);
  assert.deepEqual(next.map((s) => attr(s, "data-round") || null), [null, null, null, "2", "2", "2", "3", "3"], "the directions are round 1, and each round takes the next number");
  assert.equal(again.match(/<div class="no-print" data-round-lines data-ss-id="round-lines" /g).length, 1);
  assert.equal(linesOf(again).match(/<path /g).length, 5);
});

// The straight runs of the one round line on a page, in the page's place, and where it ends.
function roundRuns(out) {
  const block = out.match(/<div class="no-print" data-round-lines[^>]*data-ss-x="([-\d.]+)" data-ss-y="([-\d.]+)"[^>]*><svg[^>]*>(.*?)<\/svg>/);
  assert.ok(block, "one lines block");
  const [ox, oy] = [+block[1], +block[2]], d = block[3].match(/d="([^"]*)"/)[1];
  assert.match(d, /^M[\d.]+ [\d.]+(?:[VH][\d.]+(?:Q[\d.]+ [\d.]+ [\d.]+ [\d.]+)?)+$/, "straight runs and rounded turns");
  const runs = [];
  let at = null;
  for (const [, c, a, b, e, f] of d.matchAll(/([MVHQ])([\d.]+)(?: ([\d.]+))?(?: ([\d.]+) ([\d.]+))?/g)) {
    const to = c === "M" ? [+a + ox, +b + oy] : c === "V" ? [at[0], +a + oy] : c === "H" ? [+a + ox, at[1]] : [+e + ox, +f + oy];
    if (c !== "M") runs.push([at, to]);
    at = to;
  }
  return { runs, end: at };
}
const keepsOff = (runs, boxes) => {
  for (const [[x1, y1], [x2, y2]] of runs)
    for (const [x, y, w, h] of boxes)
      assert.ok(Math.max(x1, x2) <= x || Math.min(x1, x2) >= x + w || Math.max(y1, y2) <= y || Math.min(y1, y2) >= y + h,
        `the run ${[x1, y1, x2, y2]} keeps off the box at ${[x, y]}`);
};
// 24 Dec 2026: the person asked for a letter on each design, A, B, C, and A1, A2, A3 for a round of A.
test("every design has a code that stays its own: A, B, C, a round's from its parent's, and none moves when one goes", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), html = () => fs.readFileSync(file, "utf8");
  const codes = () => Object.fromEntries([...html().replace(/<!--[\s\S]*?-->/g, "").matchAll(/<section class="direction"[^>]*data-ss-id="[^>]*>/g)].map(([t]) => [t.match(/data-ss-id="direction-([^"]*)"/)[1], (t.match(/data-ss-code="([^"]*)"/) || [])[1]]));
  // A page from before codes: the next push gives them, in page order, and a view its direction's.
  const view = '<section class="direction" data-view-of="second" data-ss-frame="phone" data-ss-section data-ss-id="direction-second-phone" data-ss-label="Second · Phone" data-ss-x="1600" data-ss-y="1120"><!-- part:second-phone --><!-- /part:second-phone --></section>\n';
  fs.writeFileSync(file, BASE.replace(/ data-ss-code="[^"]*"/g, "").replace("</section>\n\n</div>", () => `</section>\n\n${view}</div>`));
  assert.ok(html().includes(view), "the view is in the page");
  assert.equal(fold(["push"]).status, 0);
  assert.deepEqual(codes(), { first: "A", second: "B", third: "C", "second-phone": "B" });
  const once = html();
  assert.equal(fold(["push"]).status, 0);
  assert.equal(html(), once, "a second push changes nothing");
  // Rounds count on from their parent's: B1, B2, B3, then B4; and of B2, B2a, B2b.
  assert.match(fold(["round", "second", "Bolder", "Quieter", "Wider"]).stdout, /B1 Bolder, B2 Quieter and B3 Wider under B Second/);
  assert.match(fold(["round", "second", "Taller"]).stdout, /B4 Taller under B Second/);
  assert.match(fold(["round", "quieter", "Calm", "Still"]).stdout, /B2a Calm and B2b Still under B2 Quieter/);
  assert.match(fold(["round", "calm", "Hush"]).stdout, /B2a1 Hush under B2a Calm/);
  // One taken off the page leaves the others' as they are; a copy with its code, and a new direction, get their own.
  const third = html().match(/<section class="direction"[^>]*data-ss-id="direction-third"[\s\S]*?<\/section>\n/)[0];
  fs.writeFileSync(file, html().replace(/<section class="direction"[^>]*data-ss-id="direction-first"[\s\S]*?<\/section>\n/, "").replace(third, () => third + third.replace(/third/g, "fourth").replace(/Third/g, "Fourth").replace('data-ss-x="3200"', 'data-ss-x="4800"')));
  assert.equal(fold(["push"]).status, 0);
  assert.deepEqual(codes(), { second: "B", third: "C", fourth: "D", bolder: "B1", quieter: "B2", wider: "B3", taller: "B4", calm: "B2a", still: "B2b", hush: "B2a1", "second-phone": "B" });
});

test("a round's line goes round the frames and about blocks between a parent and its version, through the gap between columns", () => {
  const { withLines } = foldFns(["GROUPS", "GROUP_PAD", "placed", "footprints", "groupsOf", "meet", "arrange", "moved", "grouped", "FRAME_SIZES", "ABOUT_LIFT", "ABOUT_H", "aboutH", "liftOf", "ABOUT", "aboutsOf", "ROW_GAP", "attrOf", "num", "blanked", "directionsOf", "LINES", "LINE_CLEAR", "crosses", "detour", "route", "bends", "withLines", "afterLast"]);
  const sec = (slug, x, y, more = "") => `<section class="direction" data-ss-id="direction-${slug}" data-ss-frame="desktop" data-ss-x="${x}" data-ss-y="${y}"${more}><p>${slug}</p></section>\n`;
  const about = (slug, x, y) => `<aside class="about no-print" data-about-of="${slug}" data-ss-id="${slug}-about" data-ss-x="${x}" data-ss-y="${y}" style="width:1280px"><p>About</p></aside>\n`;
  // Task's version sits two rows below it, and Public stands between them in Task's column, as on a real page.
  const page = `<div data-ss-canvas-area>\n${about("public", 1600, 1120)}${about("panel", 1600, 3020)}` +
    sec("home", 0, 0) + sec("task", 1600, 0) + sec("list", 3200, 0) + sec("cmd", 0, 1800) + sec("public", 1600, 1800) + sec("empty", 3200, 1800) +
    sec("panel", 1600, 3700, ' data-version-of="task" data-round="2"') + `</div>\n`;
  const out = withLines(page), { runs, end } = roundRuns(out);
  keepsOff(runs, [[1600, 1800, 1280, 800], [1600, 1120, 1280, 560], [0, 1800, 1280, 800], [3200, 1800, 1280, 800]]);
  assert.deepEqual(end, [2240, 800], "it ends at Task's bottom middle");
  assert.ok(runs.some(([[x1], [x2]]) => x1 === x2 && x1 > 1280 && x1 < 1600), "it runs down the gap between Command's and Public's columns");
  assert.equal(withLines(out), out, "drawn again, the same");
  // A row only 50 px (or 36 px) under the parent: its label rows fill the gap under Task, so the line leaves by
  // Task's side and comes down the gap between columns to the version's side, off every frame and label row.
  for (const [row, version] of [[850, 2400], [836, 1672]]) {
    const near = `<div data-ss-canvas-area>\n` + sec("home", 0, 0) + sec("task", 1600, 0) + sec("cmd", 0, row) + sec("public", 1600, row) + sec("empty", 3200, row) +
      sec("panel", 1600, version, ' data-version-of="task" data-round="2"') + `</div>\n`;
    const close = roundRuns(withLines(near));
    keepsOff(close.runs, [0, 1600, 3200].map((x) => [x - 24, row - 270 - 24, 1280 + 48, 800 + 270 + 48]));
    assert.deepEqual([close.runs[0][0], close.end], [[2880, version + 400], [2880, 400]], `a row ${row - 800} px under: from the version's side to Task's`);
    assert.ok(close.runs.some(([[x1], [x2]]) => x1 === x2 && x1 > 2880 && x1 < 3200), `a row ${row - 800} px under: down the gap between Public's and Empty's columns`);
  }
});

test("a round's line never crosses a frame or an about block's words, its version beside its parent's row or over it", () => {
  const { withLines } = foldFns(["GROUPS", "GROUP_PAD", "placed", "footprints", "groupsOf", "meet", "arrange", "moved", "grouped", "FRAME_SIZES", "ABOUT_LIFT", "ABOUT_H", "aboutH", "liftOf", "ABOUT", "aboutsOf", "ROW_GAP", "attrOf", "num", "blanked", "directionsOf", "LINES", "LINE_CLEAR", "crosses", "detour", "route", "bends", "withLines", "afterLast"]);
  const sec = (slug, x, y, more = "") => `<section class="direction" data-ss-id="direction-${slug}" data-ss-frame="desktop" data-ss-x="${x}" data-ss-y="${y}"${more}><p>${slug}</p></section>\n`;
  const about = (slug, x, y, h) => `<aside class="about no-print" data-about-of="${slug}" data-ss-id="${slug}-about" data-ss-x="${x}" data-ss-y="${y}" style="width:1280px;height:${h}px"><p>About</p></aside>\n`;
  // As on a real page: two rows of today's screens, and the first one's version moved up beside the first row.
  const today = about("home", 0, -320, 200) + about("task", 1600, -320, 200) + about("list", 3200, -320, 200) + about("cmd", 0, 848, 200) + about("public", 1600, 848, 200) +
    sec("home", 0, 0) + sec("task", 1600, 0) + sec("list", 3200, 0) + sec("cmd", 0, 1168) + sec("public", 1600, 1168);
  const all = [[0, 0], [1600, 0], [3200, 0], [0, 1168], [1600, 1168]].map(([x, y]) => [x, y, 1280, 800])
    .concat([[0, -320], [1600, -320], [3200, -320], [0, 848], [1600, 848]].map(([x, y]) => [x, y, 1280, 200]));
  for (const [where, x, y] of [["beside the first row", 5120, 0], ["over the first row", 1600, -2000]]) {
    const page = `<div data-ss-canvas-area>\n${today}${about("panel", x, y - 680, 560)}${sec("panel", x, y, ' data-version-of="home" data-round="2"')}</div>\n`;
    const out = withLines(page), { runs, end } = roundRuns(out);
    keepsOff(runs, all.concat([[x, y, 1280, 800], [x, y - 680, 1280, 440]]));
    const [sx, sy] = runs[0][0];
    assert.ok((sx === x || sx === x + 1280) && sy === y + 400 || sx === x + 640 && sy === y - 680, `${where}: it starts at the version's side or its about block's top`);
    assert.ok(end[0] === 0 || end[0] === 1280 || end[1] === 800 && end[0] === 640, `${where}: it ends at Home's side or bottom middle`);
    assert.equal(withLines(out), out, `${where}: drawn again, the same`);
  }
});

test("a round's line to a version below its parent keeps off a third frame's label row", () => {
  const { withLines } = foldFns(["GROUPS", "GROUP_PAD", "placed", "footprints", "groupsOf", "meet", "arrange", "moved", "grouped", "FRAME_SIZES", "ABOUT_LIFT", "ABOUT_H", "aboutH", "liftOf", "ABOUT", "aboutsOf", "ROW_GAP", "attrOf", "num", "blanked", "directionsOf", "LINES", "LINE_CLEAR", "crosses", "detour", "route", "bends", "withLines", "afterLast"]);
  const sec = (slug, x, y, more = "") => `<section class="direction" data-ss-id="direction-${slug}" data-ss-frame="desktop" data-ss-x="${x}" data-ss-y="${y}"${more}><p>${slug}</p></section>\n`;
  // No about blocks: the version under Home, two columns over, and Task in the column between, on its row or above it.
  for (const [task, version] of [[1120, 1120], [2050, 2244]]) {
    const page = `<div data-ss-canvas-area>\n${sec("home", 0, 0)}${sec("task", 1600, task)}${sec("panel", 3200, version, ' data-version-of="home" data-round="2"')}</div>\n`;
    const out = withLines(page), { runs, end } = roundRuns(out);
    keepsOff(runs, [[0, 0, 1280, 800], [1600, task - 270, 1280, 800 + 270], [3200, version, 1280, 800]]);
    assert.deepEqual(runs[0][0], [3840, version], `Task at ${task}: it starts at the version's top middle`);
    assert.deepEqual(end, [640, 800], `Task at ${task}: and ends at Home's bottom middle`);
    assert.equal(withLines(out), out, `Task at ${task}: drawn again, the same`);
  }
});

test("the starter carries the lines' rules as round adds them to an older page, shown only on the canvas", () => {
  const css = BASE.match(/  \/\* rounds: start \*\/[\s\S]*?\/\* rounds: end \*\//)[0];
  assert.match(css, /html:not\(:has\(\[data-ss-canvas-area\]\)\) \[data-round-lines\] \{ display: none; \}/);
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  // An older starter: no lines' rules, and a switcher script that knows nothing of rounds.
  const file = path.join(folder, "work", "index.html");
  const old = BASE.replace(`${css}\n`, "").replace(/  \/\* on a phone, once a page has rounds[\s\S]*?\n  \}\n/, "")
    .replace(/(<script>[\s\S]*?\/\* switcher: start \*\/)[\s\S]*?(\/\* switcher: end \*\/)/, "$1\n(() => {})();\n$2");
  assert.ok(!old.includes("function newest()") && !old.includes("[data-older]"), "the older starter's tabs know nothing of rounds");
  fs.writeFileSync(file, old);
  assert.equal(fold(["round", "first", "Lighter"]).status, 0);
  const page = fs.readFileSync(file, "utf8");
  assert.equal(page.match(/\/\* rounds: start \*\//g).length, 1);
  assert.ok(page.indexOf(css) < page.indexOf("</style>"), "in the page's first <style>");
  assert.ok(page.includes("function newest()") && page.includes(".switcher-tabs button[data-older] { display: none; }"), "round brings in the starter's switcher, so the phone tabs follow the rounds");
  assert.match(fold(["kit"]).stdout, /^kit: already current$/m);
});

test("a page whose lines carry an older starter's round ends takes the starter's rules, so no line starts with a dot", () => {
  const css = BASE.match(/  \/\* rounds: start \*\/[\s\S]*?\/\* rounds: end \*\//)[0];
  assert.match(css, /\[data-round-lines\] path \{[^}]*stroke-linecap: butt;/, "square ends: a round end draws the dash of no length at the start as a dot");
  const src = fs.readFileSync(FOLD, "utf8"), at = src.indexOf("function roundKit(");
  const ctx = { baseHtml: () => BASE };
  require("vm").runInNewContext(`${src.slice(at, src.indexOf("\n}\n", at) + 2)}\nthis.roundKit = roundKit;`, ctx);
  const { roundKit } = ctx;
  const old = css.replace("stroke-linecap: butt;", "stroke-linecap: round;"), page = `<style>\n${old}\n</style>`;
  const out = roundKit(page);
  assert.equal(out, `<style>\n${css}\n</style>`);
  assert.equal(roundKit(out), out, "the same once it has them");
  assert.equal(roundKit("<style>p{}</style>"), "<style>p{}</style>", "a page without lines is left as it is");
});

test("round replaces only its own lines block, never an element of the page's whose class or id starts the same, and gives the block an id no other element has", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  const note = '<div class="rounds-summary" data-ss-id="first-rounds-summary"><p>Keep this note</p></div>';
  const mine = '<div class="rounds" data-ss-id="rounds"><p>Round one</p></div><p data-ss-id="round-lines">Lines</p>';
  const page = fs.readFileSync(file, "utf8").replace("<!-- /part:first -->", () => `${note}${mine}<!-- /part:first -->`);
  fs.writeFileSync(file, page);
  for (const [args, n] of [[["round", "first", "Bolder"], 1], [["round", "bolder", "Plain"], 2]]) {
    assert.equal(fold(args).status, 0, args.join(" "));
    const out = fs.readFileSync(file, "utf8"), tags = out.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, "");
    const ids = [...tags.matchAll(/<[a-z][^>]*\sdata-ss-id="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(out.includes(`${note}${mine}<!-- /part:first -->`), `the first direction's own elements stay, after round ${n + 1}`);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], "no id twice");
    assert.equal(out.match(/ data-round-lines /g).length, 1, "one lines block");
    assert.match(out, /<div class="no-print" data-round-lines data-ss-id="round-lines-2" /, "an id of its own, the same each time it is drawn");
    assert.equal(linesOf(out).match(/<path /g).length, n);
  }
});

test("round keeps a new version and its lines inside the canvas area when the last direction closes it on the same line", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), tight = BASE.replace("</section>\n\n</div>\n", "</section></div>\n");
  assert.notEqual(tight, BASE);
  fs.writeFileSync(file, tight);
  assert.equal(fold(["round", "first", "Bolder"]).status, 0);
  const out = fs.readFileSync(file, "utf8"), open = out.indexOf("<div data-ss-canvas-area>"), close = out.indexOf("</div>\n\n<script>");
  for (const what of ['data-ss-id="direction-bolder"', " data-round-lines "])
    assert.ok(out.indexOf(what) > open && out.indexOf(what) < close, `${what} is inside the area`);
  assert.match(out, /<\/section>\n\n<section class="direction" data-version-of="first"/, "the version starts on a line of its own");
  assert.match(out, /<\/section>\n<div class="no-print" data-round-lines [^\n]*<\/svg><\/div>\n<\/div>\n\n<script>/, "and the lines close it, then the area");
});

test("round gives an object's versions its data-object mark and set-size frame, and a web direction's none", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Tub"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  const tag = '<section class="direction" data-ss-frame="desktop" data-ss-section data-ss-id="direction-first"';
  assert.ok(BASE.includes(tag));
  const page = BASE.replace(tag, '<section class="direction" data-object data-ss-frame="1000x1000" data-ss-section data-ss-id="direction-first"');
  fs.writeFileSync(file, page);
  assert.equal(fold(["round", "first", "Calmer"]).status, 0);
  assert.equal(fold(["round", "second", "Louder"]).status, 0);
  const all = sectionsOf(fs.readFileSync(file, "utf8")), of = (slug) => all.find((s) => attr(s, "data-ss-id") === `direction-${slug}`);
  assert.match(of("calmer"), /^<section class="direction" data-object /, of("calmer"));
  assert.equal(attr(of("calmer"), "data-ss-frame"), "1000x1000");
  assert.doesNotMatch(of("louder"), /data-object/, of("louder"));
});

test("round puts versions before a page's device views, so the views keep the numbers after the directions, and its row below them, in the writer's frame too", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), view = '<section class="direction" data-view-of="first" data-ss-frame="phone" data-ss-section data-ss-id="direction-first-phone" data-ss-thing="direction/first/phone" data-ss-label="First · Phone" data-ss-x="0" data-ss-y="896">\n  <p data-ss-id="first-phone-note">Phone</p>\n</section>\n';
  const withView = BASE.replace("\n<script>\n/* Nothing in a script", () => `\n${view}\n<script>\n/* Nothing in a script`);
  fs.writeFileSync(file, withView);
  fs.writeFileSync(path.join(folder, "draw", "frame.html"), withView);
  assert.equal(fold(["round", "first", "Calmer", "Louder"]).status, 0);
  const all = sectionsOf(fs.readFileSync(file, "utf8"));
  assert.equal(fs.readFileSync(path.join(folder, "draw", "frame.html"), "utf8"), fs.readFileSync(file, "utf8"), "the writer's frame gets the same round");
  assert.deepEqual(all.map((s) => attr(s, "data-ss-id")), ["direction-first", "direction-second", "direction-third", "direction-calmer", "direction-louder", "direction-first-phone"]);
  assert.deepEqual(all.slice(3, 5).map((s) => attr(s, "data-ss-y")), ["2740", "2740"], "below the phone view's bottom (896 + 844), 320 px down to their about blocks, 680 px above them");
});

test("round refuses a parent the page hasn't got, a name already taken or one of fold.js's own files, more than five, and a direction with no place, and changes nothing", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), before = fs.readFileSync(file, "utf8");
  const cases = [
    [["round", "night-watch", "Bolder"], /round: give the slug of the direction the versions come from \(first, second, third\)/],
    [["round", "first", "Second"], /round: a direction is already called second: give "Second" another name/],
    [["round", "first", "Card"], /round: draw\/card is one of fold.js's own files: give "Card" another name/],
    [["round", "first", "First About"], /round: "First About" makes first-about, which shares a part name with first's about block: give it another name/],
    [["round", "first", "Plain", "Plain About"], /round: "Plain About" makes plain-about, which shares a part name with plain's about block: give it another name/],
    [["round", "first", "A", "B", "C", "D", "E", "F"], /round: give the direction the versions come from, then each version's name, 1 to 5 of them/],
    [["round", "first"], /1 to 5 of them/],
  ];
  fs.writeFileSync(path.join(folder, "draw", "card"), "down\n");
  for (const [args, said] of cases) { const r = fold(args); assert.equal(r.status, 2, args.join(" ")); assert.match(r.stderr, said); }
  fs.writeFileSync(file, before.replace(' data-ss-x="1600" data-ss-y="0"', ""));
  const r = fold(["round", "first", "Bolder"]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /round: second has no data-ss-frame size or no data-ss-x and data-ss-y/);
  assert.equal(fs.readFileSync(file, "utf8"), before.replace(' data-ss-x="1600" data-ss-y="0"', ""), "nothing changed");
});

test("round reads and writes only the about blocks on the canvas, never one quoted in a comment, or one after the canvas", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), quoted = '<!-- an example: <aside data-about-of="example"></aside> -->';
  const outside = '<aside data-about-of="example"><p>An aside after the canvas.</p></aside>';
  const page = fs.readFileSync(file, "utf8"), at = page.indexOf("<!-- design: end -->");
  fs.writeFileSync(file, page.slice(0, at) + quoted + "\n" + outside + "\n" + page.slice(at));
  const r = fold(["round", "second", "Bolder"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = fs.readFileSync(file, "utf8"), area = out.indexOf("\n<div data-ss-canvas-area>");
  assert.ok(out.includes(quoted + "\n" + outside + "\n<!-- design: end -->"), "the comment and the aside after the canvas are as they were");
  const bolder = out.indexOf('<aside class="about no-print" data-about-of="bolder"');
  assert.ok(bolder > area && bolder < out.indexOf('<section class="direction"', area), "the version's about block is with the others, at the area's start");
});

// A page from before the canvas area: the whole-page meta, its directions loose in the body, and the starter's
// canvas tests written against the meta.
const BEFORE_AREA = BASE.replace('<meta name="ss-canvas-focus"', '<meta name="ss-canvas" content="on">\n<meta name="ss-canvas-focus"')
  .replace("<div data-ss-canvas-area>\n\n", "").replace("</section>\n\n</div>\n", "</section>\n")
  .replaceAll("[data-ss-canvas-area]", 'meta[name="ss-canvas"][content="on"]');
test("kit and save move an older page's directions into the canvas area and drop the whole-page meta, giving the starter's page", () => {
  assert.ok(BEFORE_AREA.includes('<meta name="ss-canvas" content="on">') && !BEFORE_AREA.includes("<div data-ss-canvas-area>\n"), "the older page has the meta and no area");
  for (const how of ["kit", "save"]) {
    const { folder, fold } = setup();
    assert.equal(fold(["start", "--new", "Poster"]).status, 0);
    const page = path.join(folder, "work", "index.html");
    fs.writeFileSync(page, BEFORE_AREA);
    const r = fold(how === "kit" ? ["kit"] : ["save", "Three directions", "Checking details"]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    if (how === "save") { const w = fold(["wait"]); assert.equal(w.status, 0, w.stdout + w.stderr); assert.match(fs.readFileSync(path.join(folder, "draw", "save.log"), "utf8"), /work\/index\.html: its directions are now in the canvas area/); }
    assert.equal(fs.readFileSync(page, "utf8"), BASE, `${how}: the page is the starter's, its three directions in the area`);
    assert.equal(fold(["kit"]).stdout.trim(), "kit: already current", `${how}: nothing left to do`);
  }
});

test("an older page's round lines and views go in the area with its directions, and a page without the meta is left as it is", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const page = path.join(folder, "work", "index.html");
  const view = '<section class="direction" data-view-of="first" data-ss-frame="phone" data-ss-section data-ss-id="direction-first-phone" data-ss-label="First · Phone"><!-- part:first-phone --><!-- /part:first-phone --></section>';
  const lines = '<div class="no-print" data-round-lines data-ss-id="round-lines" aria-hidden="true" data-ss-x="0" data-ss-y="800"><svg width="1" height="1"></svg></div>';
  fs.writeFileSync(page, BEFORE_AREA.replace(/(^<section[^>]*data-ss-id="direction-third"[\s\S]*?<\/section>\n)/m, `$1${lines}\n${view}\n`));
  assert.equal(fold(["kit"]).status, 0);
  const out = fs.readFileSync(page, "utf8"), open = out.indexOf("\n<div data-ss-canvas-area>\n"), close = out.indexOf("</div>\n\n<script>");
  assert.ok(open > 0 && close > open, "one area");
  for (const id of ["direction-first", "direction-third", "round-lines", "direction-first-phone"]) { const at = out.search(new RegExp(`<(section|div)\\b[^>]*data-ss-id="${id}"`)); assert.ok(at > open && at < close, `${id} is in the area`); }
  assert.ok(out.indexOf("\n<nav ") > 0 && out.indexOf("\n<nav ") < open, "the bar stays above it");
  // A page that has the area (or never had the canvas) is not wrapped again.
  const before = fs.readFileSync(page, "utf8");
  assert.equal(fold(["kit"]).status, 0);
  assert.equal(fs.readFileSync(page, "utf8"), before, "kit again changes nothing");
  assert.equal((before.match(/\n<div data-ss-canvas-area>\n/g) || []).length, 1);
});

// An image an image tool made: an 8-bit RGB PNG of w x h with every pixel different, as a photo is.
function photoPng(w, h) {
  const zlib = require("zlib");
  const chunk = (k, d) => { const l = Buffer.alloc(4), c = Buffer.alloc(4), kd = Buffer.concat([Buffer.from(k, "latin1"), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(kd) >>> 0); return Buffer.concat([l, kd, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 3; x++) raw[y * (w * 3 + 1) + 1 + x] = (x * 7 + y * 13 + ((x * y) % 17)) & 255;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

test("image makes a PNG a JPEG in work/assets/, named for its direction, and prints the <img> to use", () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Bikes"]).status, 0);
  fs.writeFileSync(path.join(root, "photo.png"), photoPng(2000, 1000));
  const r = fold(["image", "lift", path.join(root, "photo.png")]);
  assert.equal(r.status, 0, r.stderr);
  const jpg = fs.readFileSync(path.join(folder, "work", "assets", "lift-1.jpg"));
  assert.deepEqual([...jpg.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  assert.ok(jpg.length < 400 * 1024, `${jpg.length} bytes`);
  // At most 1600 px on its long side: the frame's height and width are in its SOF0 segment.
  const sof = jpg.indexOf(Buffer.from([0xff, 0xc0]));
  const [w, h] = [jpg.readUInt16BE(sof + 7), jpg.readUInt16BE(sof + 5)];
  assert.ok(w <= 1600 && w === h * 2, `${w} x ${h}`);
  assert.ok(r.stdout.includes(`<img src="assets/lift-1.jpg" alt="<what it shows>" width="${w}" height="${h}">`), r.stdout);
  assert.match(r.stdout, /Generated photograph/);
  // The next is -2; a JPEG small enough is taken as it is; a relative path starts where fold.js was called.
  fs.writeFileSync(path.join(root, "small.jpg"), jpg);
  const again = spawnSync(process.execPath, [FOLD, "-C", folder, "image", "lift", "small.jpg"], { cwd: root, env: { ...process.env, PATH: `${path.join(root, "bin")}${path.delimiter}${process.env.PATH}`, FAKE_DIR: root }, encoding: "utf8" });
  assert.equal(again.status, 0, again.stderr);
  assert.deepEqual(fs.readFileSync(path.join(folder, "work", "assets", "lift-2.jpg")), jpg);
  // Anything that isn't an image, or a slug that isn't one, is refused and nothing is written.
  fs.writeFileSync(path.join(root, "notes.png"), "not an image");
  assert.equal(fold(["image", "lift", path.join(root, "notes.png")]).status, 2);
  assert.equal(fold(["image", "../up", path.join(root, "photo.png")]).status, 2);
  assert.deepEqual(fs.readdirSync(path.join(folder, "work", "assets")).sort(), ["lift-1.jpg", "lift-2.jpg"]);
});

// fold.js's own JPEG coder and decoder, taken from its source into a sandbox (fold.js runs as a script, not a module).
function foldFns(names) {
  const src = fs.readFileSync(FOLD, "utf8"), parts = [];
  for (const n of names) {
    const m = new RegExp(`^(?:function ${n}\\(|const ${n} = )`, "m").exec(src);
    assert.ok(m, `fold.js has ${n}`);
    parts.push(src.startsWith("function", m.index) ? src.slice(m.index, src.indexOf("\n}\n", m.index) + 2) : src.slice(m.index, src.indexOf("\n", m.index)));
  }
  const ctx = { Buffer, Math };
  require("vm").runInNewContext(`${parts.join("\n")}\nthis.out = { ${names.join(", ")} };`, ctx);
  return ctx.out;
}
const { jpeg, jpegPixels } = foldFns(["ZZ", "DCT8", "jpeg", "jpegPixels", "exifOrientation", "upright"]);
// RGB pixels of w x h: a smooth picture, or (noisy) with grain no coder can squeeze, as a big photo's file is.
function photoRgb(w, h, noisy) {
  const rgb = Buffer.alloc(w * h * 3);
  let r = 7;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 3;
    r = (r * 1103515245 + 12345) >>> 0;
    const n = noisy ? (r >>> 24) - 128 : 0;
    rgb[o] = Math.max(0, Math.min(255, (x * 255) / w + n)); rgb[o + 1] = Math.max(0, Math.min(255, (y * 255) / h + n)); rgb[o + 2] = 128;
  }
  return { w, h, rgb };
}
const meanDiff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / a.length; };

test("a JPEG's pixels read back as written, with restart markers too; a kind it can't read is named", () => {
  const p = photoRgb(100, 70, false);
  for (const restart of [0, 1, 3]) {
    const back = jpegPixels(jpeg(p, 95, restart));
    assert.equal(typeof back, "object", String(back));
    assert.deepEqual([back.w, back.h, back.bpp], [100, 70, 3]);
    assert.ok(meanDiff(back.px, p.rgb) < 3, `restart ${restart}: ${meanDiff(back.px, p.rgb)}`);
  }
  const j = jpeg(p, 95), prog = Buffer.from(j);
  prog[prog.indexOf(Buffer.from([0xff, 0xc0])) + 1] = 0xc2;
  assert.match(jpegPixels(prog), /progressive/);
  assert.equal(jpegPixels(j.subarray(0, 400)), "cut short");
  assert.equal(jpegPixels(Buffer.from("not a picture")), "not a JPEG");
});

// A JPEG with an EXIF block saying how to turn it (orientation 1 to 8), as a phone camera writes one, big- or little-endian.
function withOrientation(j, o, le) {
  const t = Buffer.alloc(26), u16 = (v, at) => (le ? t.writeUInt16LE(v, at) : t.writeUInt16BE(v, at)), u32 = (v, at) => (le ? t.writeUInt32LE(v, at) : t.writeUInt32BE(v, at));
  t.write(le ? "II" : "MM", 0, "latin1"); u16(42, 2); u32(8, 4); u16(1, 8); u16(0x0112, 10); u16(3, 12); u32(1, 14); u16(o, 18); u32(0, 22);
  const body = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), t]), seg = Buffer.alloc(4);
  seg[0] = 0xff; seg[1] = 0xe1; seg.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([j.subarray(0, 2), seg, body, j.subarray(2)]);
}

test("a JPEG's pixels come back turned as its EXIF orientation says, so a portrait stays a portrait", () => {
  // 48 x 32, a different colour in each corner: red top left, green top right, blue bottom left, white bottom right.
  const w = 48, h = 32, rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rgb.set(x < w / 2 ? (y < h / 2 ? [255, 0, 0] : [0, 0, 255]) : y < h / 2 ? [0, 255, 0] : [255, 255, 255], (y * w + x) * 3);
  const j = jpeg({ w, h, rgb }, 95);
  const corner = (b, cx, cy) => { const x = cx ? b.w - 4 : 3, y = cy ? b.h - 4 : 3, o = (y * b.w + x) * 3; return [...b.px.subarray(o, o + 3)].map((v) => (v > 127 ? 1 : 0)).join(""); };
  const R = "100", G = "010", B = "001", W = "111";
  // What each orientation shows at top left, top right, bottom left, bottom right.
  const want = { 1: [R, G, B, W], 2: [G, R, W, B], 3: [W, B, G, R], 4: [B, W, R, G], 5: [R, B, G, W], 6: [B, R, W, G], 7: [W, G, B, R], 8: [G, W, R, B] };
  for (const le of [false, true]) for (let o = 1; o <= 8; o++) {
    const back = jpegPixels(withOrientation(j, o, le));
    assert.equal(typeof back, "object", String(back));
    assert.deepEqual([back.w, back.h], o >= 5 ? [h, w] : [w, h], `orientation ${o}`);
    assert.deepEqual([corner(back, 0, 0), corner(back, 1, 0), corner(back, 0, 1), corner(back, 1, 1)], want[o], `orientation ${o}${le ? " (II)" : " (MM)"}`);
  }
});

test("image makes a JPEG over 400 KB smaller, as it does a PNG", () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Bikes"]).status, 0);
  const big = jpeg(photoRgb(2400, 1600, true), 98);
  assert.ok(big.length > 400 * 1024, `the test's JPEG is ${big.length} bytes`);
  fs.writeFileSync(path.join(root, "big.jpg"), big);
  const r = fold(["image", "lift", path.join(root, "big.jpg")]);
  assert.equal(r.status, 0, r.stderr);
  const jpg = fs.readFileSync(path.join(folder, "work", "assets", "lift-1.jpg"));
  assert.ok(jpg.length <= 400 * 1024, `${jpg.length} bytes`);
  const back = jpegPixels(jpg);
  assert.ok(back.w <= 1600 && Math.abs(back.w / back.h - 1.5) < 0.01, `${back.w} x ${back.h}: 3:2, give or take a pixel`);
  assert.ok(r.stdout.includes(`width="${back.w}" height="${back.h}"`), r.stdout);
  // A camera's landscape pixels marked to show turned (EXIF orientation 6) land as the portrait a viewer shows.
  fs.writeFileSync(path.join(root, "tall.jpg"), withOrientation(big, 6, false));
  const t = fold(["image", "lift", path.join(root, "tall.jpg")]);
  assert.equal(t.status, 0, t.stderr);
  const tall = jpegPixels(fs.readFileSync(path.join(folder, "work", "assets", "lift-2.jpg")));
  assert.ok(tall.h <= 1600 && Math.abs(tall.h / tall.w - 1.5) < 0.01, `${tall.w} x ${tall.h}: 2:3, give or take a pixel`);
  fs.rmSync(path.join(folder, "work", "assets", "lift-2.jpg"));
  // A progressive JPEG over the limit is refused by name, and nothing is written.
  const prog = Buffer.from(big);
  prog[prog.indexOf(Buffer.from([0xff, 0xc0])) + 1] = 0xc2;
  fs.writeFileSync(path.join(root, "prog.jpg"), prog);
  const p = fold(["image", "lift", path.join(root, "prog.jpg")]);
  assert.equal(p.status, 2);
  assert.match(p.stderr, /progressive JPEG/);
  assert.deepEqual(fs.readdirSync(path.join(folder, "work", "assets")), ["lift-1.jpg"]);
});

test("image --make asks Spacesheep for the picture, then takes it as an image tool's; with no key it adds nothing", () => {
  const { root, folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Bikes"]).status, 0);
  fs.writeFileSync(path.join(root, "made.jpg"), jpeg(photoRgb(1264, 848, true), 98));
  const env = { FAKE_IMAGE: path.join(root, "made.jpg") };
  const prompt = "An e-bike on a palm-lined lane at noon, low angle, no text, logos or watermark";
  const r = fold(["image", "lift", "--make", prompt], env);
  assert.equal(r.status, 0, r.stderr);
  const call = calls().find((c) => c[0] === "images");
  assert.deepEqual(call.slice(0, 6), ["images", "generate", "--prompt", prompt, "--aspect-ratio", "3:2"]);
  assert.match(call[7], /^draw\/made\/lift-\d+\.jpg$/);
  assert.ok(fs.statSync(path.join(folder, "work", "assets", "lift-1.jpg")).size <= 400 * 1024);
  assert.deepEqual(fs.readdirSync(path.join(folder, "draw", "made")), [], "the downloaded original is gone");
  assert.match(r.stdout, /<img src="assets\/lift-1\.jpg"/);
  // A picture Spacesheep made that fits 768 KB is kept byte for byte, so the credentials signed into it stay;
  // the same file from an image tool is over 400 KB, so it is made smaller.
  const kept = jpeg(photoRgb(800, 534, true), 98);
  assert.ok(kept.length > 400 * 1024 && kept.length <= 768 * 1024, `the test's JPEG is ${kept.length} bytes`);
  fs.writeFileSync(path.join(root, "kept.jpg"), kept);
  const k = fold(["image", "keel", "--make", prompt], { FAKE_IMAGE: path.join(root, "kept.jpg") });
  assert.equal(k.status, 0, k.stderr);
  assert.deepEqual(fs.readFileSync(path.join(folder, "work", "assets", "keel-1.jpg")), kept);
  assert.equal(fold(["image", "keel", path.join(root, "kept.jpg")]).status, 0);
  assert.ok(fs.statSync(path.join(folder, "work", "assets", "keel-2.jpg")).size <= 400 * 1024);
  for (const f of ["keel-1.jpg", "keel-2.jpg"]) fs.rmSync(path.join(folder, "work", "assets", f));
  // A phone's shape is asked for by name; a shape Spacesheep doesn't draw, or a prompt like a flag, calls nothing.
  assert.equal(fold(["image", "lift", "--make", prompt, "--aspect", "3:4"], env).status, 0);
  assert.equal(calls().filter((c) => c[0] === "images").pop()[5], "3:4");
  const before = calls().length;
  assert.equal(fold(["image", "lift", "--make", prompt, "--aspect", "4:5"], env).status, 2);
  assert.equal(fold(["image", "lift", "--make", "--aspect"], env).status, 2);
  assert.equal(fold(["image", "lift", "--make", ""], env).status, 2);
  assert.equal(calls().length, before);
  // No Gemini key: the CLI's words, the direction goes on, nothing added.
  const none = fold(["image", "ledger", "--make", prompt], { ...env, FAKE_NO_KEY: "1" });
  assert.equal(none.status, 2);
  assert.match(none.stderr, /no picture made for ledger: .*No Gemini key/);
  assert.match(none.stderr, /goes on without it/);
  assert.deepEqual(fs.readdirSync(path.join(folder, "work", "assets")).sort(), ["lift-1.jpg", "lift-2.jpg"]);
});

test("a push holds an image back until a save has carried it, then sends it", () => {
  const { root, folder, fold, sent } = setup();
  assert.equal(fold(["start", "--new", "Bikes"]).status, 0);
  fs.writeFileSync(path.join(root, "photo.png"), photoPng(60, 40));
  assert.equal(fold(["image", "lift", path.join(root, "photo.png")]).status, 0);
  const page = '<!DOCTYPE html><title>Bikes</title><section class="direction" data-ss-id="direction-lift" data-ss-code="A"><img src="assets/lift-1.jpg" alt="A bike"><img src="assets/lift-2.jpg" alt="Not made yet"></section>';
  fs.writeFileSync(path.join(folder, "work", "index.html"), page);
  assert.equal(fold(["push"]).status, 0);
  const before = sent().filter((s) => s.html).pop().html;
  assert.doesNotMatch(before, /src="assets\//);
  assert.match(before, /src="data:image\/gif;base64,[^"]+" data-ss-held="assets\/lift-1\.jpg" alt="A bike"/);
  assert.match(before, /data-ss-held="assets\/lift-2\.jpg"/);
  // An image not made yet stops the save; once it is made, the save carries both and the page shows them.
  assert.equal(fold(["save", "Frame", "Drawing"]).status, 0);
  assert.match(fold(["wait"]).stdout, /save failed: the page uses assets\/lift-2\.jpg/);
  assert.equal(fold(["image", "lift", path.join(root, "photo.png")]).status, 0);
  assert.equal(fold(["save", "Frame", "Drawing"]).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout + w.stderr);
  const after = sent().filter((s) => s.html).pop().html;
  assert.match(after, /<img src="assets\/lift-1\.jpg" alt="A bike"><img src="assets\/lift-2\.jpg" alt="Not made yet">/);
  // The saved page itself is never changed: only what a push shows.
  assert.equal(fs.readFileSync(path.join(root, "deployed.html"), "utf8"), page);
});

test("a space too big to read whole: read takes every file from one version, keeps one over 1 MB that is here, and a save refuses without it", () => {
  const { root, folder, fold, calls } = setup();
  const page = path.join(root, "page.html");
  fs.writeFileSync(page, '<!DOCTYPE html><title>Bikes</title><section class="direction" data-ss-id="direction-lift"><img src="assets/lift-1.jpg" alt="A bike"></section>' + "<!-- long -->".repeat(30));
  assert.equal(fold(["start", "--new", "Bikes"]).status, 0);
  fs.mkdirSync(path.join(folder, "work", "assets"));
  fs.writeFileSync(path.join(folder, "work", "assets", "big.png"), Buffer.alloc(4096));
  const env = { FAKE_TOO_BIG: "1", FAKE_PAGE: page };
  const r = fold(["read", "Reading"], env);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /read version 7e57ed7e57ed file by file \(the space is too big to read whole\): 2 read; kept as they are here, each over the 1 MB a read gives: assets\/big\.png/);
  assert.equal(fs.readFileSync(path.join(folder, "work", "index.html"), "utf8"), fs.readFileSync(page, "utf8"), "the page, read in parts, whole");
  assert.deepEqual(fs.readFileSync(path.join(folder, "work", "assets", "lift-1.jpg")), Buffer.alloc(2048, 7), "the image's bytes, from that version");
  // The save builds on the version read; the one after builds on what the CLI recorded for that save.
  assert.equal(fold(["save", "Bolder", "Saving"], env).status, 0);
  assert.equal(fold(["wait"], env).status, 0);
  const saves = () => calls().filter((c) => c[0] === "deploy" && !c.includes("--json"));
  assert.equal(saves().pop()[saves().pop().indexOf("--base") + 1], "7e57ed7e57ed");
  assert.equal(fold(["save", "Bolder", "Saving"], env).status, 0);
  assert.equal(fold(["wait"], env).status, 0);
  assert.ok(!saves().pop().includes("--base"));
  // The file over 1 MB taken out after the read: the save refuses rather than take it out of the space.
  fs.rmSync(path.join(folder, "work", "assets", "big.png"));
  assert.equal(fold(["save", "Bolder", "Saving"], env).status, 0);
  assert.match(fold(["wait"], env).stdout, /save refused: the space holds a file this folder lacks \(assets\/big\.png\)/);
  // A folder without it at the read: named there, and the save refuses too.
  const r2 = fold(["read", "Reading"], env);
  assert.match(r2.stdout, /missing here: assets\/big\.png/);
  const deploys = calls().filter((c) => c[0] === "deploy").length;
  assert.equal(fold(["save", "Bolder", "Saving"], env).status, 0);
  const w = fold(["wait"], env);
  assert.notEqual(w.status, 0);
  assert.match(w.stdout, /save refused: the space holds a file this folder lacks \(assets\/big\.png\)/);
  assert.equal(calls().filter((c) => c[0] === "deploy").length, deploys, "no save reached the CLI");
});

test("a save fails while the page uses an image that isn't in work/assets/, and goes once nothing uses it", () => {
  const { root, folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Bikes"]).status, 0);
  fs.writeFileSync(path.join(root, "photo.png"), photoPng(60, 40));
  assert.equal(fold(["image", "lift", path.join(root, "photo.png")]).status, 0);
  assert.equal(fold(["image", "lift", path.join(root, "photo.png")]).status, 0);
  const page = (imgs) => '<!DOCTYPE html><title>Bikes</title><!-- assets/fold.js says so --><section class="direction" data-ss-id="direction-lift">' + imgs + "</section>";
  fs.writeFileSync(path.join(folder, "work", "index.html"), page('<img src="assets/lift-1.jpg" alt="A bike"><div style="background:url(assets/lift-2.jpg)"></div>'));
  assert.equal(fold(["save", "Frame", "Drawing"]).status, 0);
  assert.equal(fold(["wait"]).status, 0);
  const deploys = () => calls().filter((c) => c[0] === "deploy").length, before = deploys();
  // Taken out of the folder while the page still uses it: no save.
  fs.rmSync(path.join(folder, "work", "assets", "lift-2.jpg"));
  assert.equal(fold(["save", "Bolder", "Saving"]).status, 0);
  const w = fold(["wait"]);
  assert.notEqual(w.status, 0);
  assert.match(w.stdout, /save failed: the page uses assets\/lift-2\.jpg, not in work\/assets\/: add it with fold\.js image, or take out what uses it/);
  assert.equal(deploys(), before);
  // The person asked to drop it: once nothing uses it, the save goes, and the space drops it with it.
  fs.writeFileSync(path.join(folder, "work", "index.html"), page('<img src="assets/lift-1.jpg" alt="A bike">'));
  assert.equal(fold(["save", "Bolder", "Saving"]).status, 0);
  assert.equal(fold(["wait"]).status, 0);
  assert.equal(deploys(), before + 1);
});

test("a tall phone picture is cut into columns at most 1,400 px tall, side by side", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-id="direction-bunting" data-ss-label="Bunting"><p>Street party</p></section>');
  assert.equal(fold(["save", "Bunting", "Checking details", "pictures"], { FAKE_SHOT: "tall" }).status, 0);
  const w = fold(["wait"]);
  assert.doesNotMatch(w.stdout, /kept as one strip/);
  const png = fs.readFileSync(path.join(folder, "bunting-390.png"));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [3 * 2 + 2 * 24, 1400]);
});

test("a prototype's flow: each phone screen pictured at 390 only, and again in each other value of a state; the starter's about blocks go", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Booking"]).status, 0);
  const screen = (slug, x) => `<section class="direction" data-ss-frame="phone" data-ss-section data-ss-id="direction-${slug}" data-ss-label="${slug}" data-full="0" data-ss-x="${x}" data-ss-y="0"><p>Dune Rider</p></section>`;
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Booking</title><script>/* check: start */ new URLSearchParams(location.search).get("ss-state"); /* check: end */</script><details class="tweaks" open><label>State <input type="range" data-var="--full" data-kind="choice" data-options="Empty|Full" min="0" max="1" step="1"></label></details><div data-ss-canvas-area>'
    + '<aside class="about no-print" data-about-of="first" data-ss-id="first-about"><!-- part:first-about --><p data-ss-id="first-about-drawing">What First is for and how to try it, once it is drawn.</p><!-- /part:first-about --></aside>'
    + screen("dates", 0) + screen("bike", 470) + "</div>");
  assert.equal(fold(["push"]).status, 0);
  assert.doesNotMatch(fs.readFileSync(path.join(folder, "work", "index.html"), "utf8"), /first-about-drawing/, "the starter's about block is gone");
  assert.equal(fold(["save", "Flow", "Checking", "pictures"], { FAKE_SHOT: "1" }).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout);
  assert.match(w.stdout, /pictures done: 4 pictures/);
  const shots = calls().filter((c) => c[0] === "spaces" && c[1] === "screenshot").map((c) => [c[c.indexOf("--section") + 1], c[c.indexOf("--width") + 1], c[c.indexOf("--path") + 1]]);
  assert.deepEqual(shots.sort(), [
    ["direction-bike", "390", "/?ss-check=1"], ["direction-bike", "390", "/?ss-check=1&ss-state=--full:1"],
    ["direction-dates", "390", "/?ss-check=1"], ["direction-dates", "390", "/?ss-check=1&ss-state=--full:1"],
  ]);
  for (const f of ["dates-390.png", "dates-full-1-390.png", "bike-390.png", "bike-full-1-390.png"]) assert.ok(fs.existsSync(path.join(folder, f)), f);
});

test("a flow's state pictures: at most 48, the rest named in the save's last line; none on a page whose check predates states; a view makes it no flow", () => {
  const { folder, fold, calls } = setup();
  assert.equal(fold(["start", "--new", "Booking"]).status, 0);
  const screen = (slug, x, more = "") => `<section class="direction" data-ss-frame="phone" data-ss-section data-ss-id="direction-${slug}" data-ss-label="${slug}"${more} data-ss-x="${x}" data-ss-y="0"><p>Dune Rider</p></section>`;
  const bar = Array.from({ length: 8 }, (_, i) => `<label>S${i} <input type="range" data-var="--s${i}" data-kind="choice" data-options="A|B|C|D" min="0" max="3" step="1"></label>`).join("");
  const page = (check, screens) => `<!DOCTYPE html><title>Booking</title>${check}<details class="tweaks" open>${bar}</details><div data-ss-canvas-area>${screens}</div>`;
  const shots = () => calls().filter((c) => c[0] === "spaces" && c[1] === "screenshot");
  const save = () => { assert.equal(fold(["save", "Flow", "Checking", "pictures"], { FAKE_SHOT: "1" }).status, 0); return fold(["wait"]); };
  // 3 screens x 8 states x 3 other values = 72: 48 pictured, 24 named.
  fs.writeFileSync(path.join(folder, "work", "index.html"), page("<script>/* check: start */ new URLSearchParams(location.search).get('ss-state'); /* check: end */</script>", screen("a", 0) + screen("b", 470) + screen("c", 940)));
  let w = save();
  assert.equal(w.status, 0, w.stdout);
  assert.match(w.stdout, /pictures done: 51 pictures, no layout faults; 24 states not pictured, past the 48 a save takes \(.+\): look at them on the page itself/);
  assert.equal(shots().filter((c) => c.join(" ").includes("ss-state")).length, 48);
  // A check from before states, between its marks: the save brings the starter's, so the states are pictured.
  {
    const before = shots().length;
    fs.writeFileSync(path.join(folder, "work", "index.html"), page("<script>/* check: start */ old(); /* check: end */</script><p>ss-state</p>", screen("a", 0) + screen("b", 470) + screen("c", 940)));
    w = save();
    assert.match(w.stdout, /layout check: the starter's, in place of the page's older one/);
    assert.equal(shots().length - before, 51);
  }
  // A check from before states with no marks, ss-state named elsewhere on it: the screens alone, and a line
  // saying what brings them.
  for (const old of ["<script>u.get('ss-state')</script>"]) {
    const before = shots().length;
    fs.writeFileSync(path.join(folder, "work", "index.html"), page(old, screen("a", 0) + screen("b", 470) + screen("c", 940)));
    w = save();
    assert.match(w.stdout, /states not pictured: this page's check script predates them; fold\.js kit brings it/);
    assert.equal(shots().length - before, 3);
  }
  let before;
  // A phone design with a view of it is no flow: no state pictures.
  before = shots().length;
  fs.writeFileSync(path.join(folder, "work", "index.html"), page("<script>/* check: start */ new URLSearchParams(location.search).get('ss-state'); /* check: end */</script>", screen("a", 0) + screen("a-tablet", 470, ' data-view-of="a"').replace('data-ss-frame="phone"', 'data-ss-frame="tablet"')));
  w = save();
  assert.equal(shots().length - before, 2);
  assert.ok(!shots().slice(before).some((c) => c.join(" ").includes("ss-state")));
});

test("a word broken mid-word is a layout fault, and a face the pictures lack is a font line, not a fault", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-id="direction-bunting" data-ss-label="Bunting"><p>Street party</p></section><script>/* ss-fault/ */</script>');
  const save = (failures) => { assert.equal(fold(["save", "Bunting", "Checking", "pictures"], { FAKE_SHOT: "1", FAKE_FAILURES: JSON.stringify(failures) }).status, 0); return fold(["wait"]); };
  const font = { url: "https://stage.test/s/ss-note/font-missing.png?t=Avenir%20Condensed&d=bunting" };
  let w = save([font]);
  assert.equal(w.status, 0, w.stdout);
  assert.match(w.stdout, /font: the pictures lack Avenir Condensed, named first in bunting's stack, so they show the next face in it/);
  w = save([font, { url: "https://stage.test/s/ss-fault/bunting/broken/p.bunting-note.png?t=Canggu" }]);
  assert.notEqual(w.status, 0);
  assert.match(w.stdout, /fault at \d+ px: bunting: p\.bunting-note "Canggu": a word split across two lines with no hyphen of its own/);
  assert.match(w.stdout, /layout check failed/);
});

test("the about blocks fit the words the pictures measure, and rows come up to 320 px under what is above, never down", () => {
  const { fitAbouts } = foldFns(["GROUPS", "GROUP_PAD", "placed", "footprints", "groupsOf", "meet", "arrange", "moved", "grouped", "FRAME_SIZES", "ABOUT_LIFT", "ABOUT_H", "aboutH", "liftOf", "ABOUT", "aboutsOf", "eachAbout", "placeAbout", "isFlow", "ROW_GAP", "attrOf", "num", "blanked", "directionsOf", "LINES", "LINE_CLEAR", "crosses", "detour", "route", "bends", "withLines", "afterLast", "FIT_Z", "fitAbouts", "roundKit"]);
  const sec = (slug, x, y, more = "", frame = "desktop") => `<section class="direction" data-ss-id="direction-${slug}" data-ss-frame="${frame}" data-ss-x="${x}" data-ss-y="${y}"${more}><p>${slug}</p></section>\n`;
  const about = (slug, x, y) => `<aside class="about no-print" data-about-of="${slug}" data-ss-id="${slug}-about" data-ss-x="${x}" data-ss-y="${y}" style="width:1280px">\n  <!-- part:${slug}-about --><p>About ${slug}</p><!-- /part:${slug}-about -->\n</aside>\n`;
  // Two rows 2,700 px apart as a design laid them, a phone view 96 px under the second, and a round under it.
  const page = `<div data-ss-canvas-area>\n${about("home", 0, -680)}${about("board", 1600, -680)}${about("task", 0, 2020)}${about("panel", 0, 4844)}` +
    sec("home", 0, 0) + sec("board", 1600, 0) + sec("task", 0, 2700) + sec("panel", 0, 5524, ' data-version-of="task" data-round="2"') +
    sec("task-phone", 0, 3596, ' data-view-of="task"', "phone") + `<p data-ss-canvas-item data-ss-x="0" data-ss-y="3000">A note</p>\n</div>\n`;
  const words = new Map([["home", 300], ["board", 200], ["task", 150], ["panel", 100]]);
  const out = fitAbouts(page, words, true), at = (re) => out.match(re).slice(1).map(Number);
  // Sized for 20% zoom, where the words end 40 / 0.2 px over the frame: 80 px into the block, past the 120 under it.
  const room = 40 / 0.2 - 120;
  const h = (w) => Math.min(560, Math.max(120, Math.ceil((w + room + 16) / 8) * 8));
  assert.deepEqual(at(/data-about-of="home" data-ss-id="home-about" data-ss-x="(\d+)" data-ss-y="(-?\d+)" style="width:1280px;height:(\d+)px"/), [0, -(h(300) + 120), h(300)], "the first row stays; its block fits its words, standing its height plus 120 over it");
  assert.match(out, /data-ss-id="direction-home" data-ss-frame="desktop" data-ss-x="0" data-ss-y="0"/);
  const lift = h(150) + 120, task = 800 + 320 + lift;
  assert.match(out, new RegExp(`data-ss-id="direction-task" data-ss-frame="desktop" data-ss-x="0" data-ss-y="${task}"`), "the second row comes up to 320 px under the first, to its block's top");
  assert.match(out, new RegExp(`data-ss-id="direction-task-phone" data-ss-frame="phone" data-ss-x="0" data-ss-y="${task + 896}"`), "the view keeps its 96 px under its direction: rows never move down to 320");
  assert.match(out, new RegExp(`data-ss-x="0" data-ss-y="${3000 - (2700 - task)}">A note`), "anything else on the canvas moves with its row");
  const panel = Number(out.match(/data-ss-id="direction-panel"[^>]*data-ss-y="(\d+)"/)[1]);
  assert.equal(panel, task + 896 + 844 + 320 + h(100) + 120, "the round comes up under the view, its block's top 320 px below it");
  assert.match(out, new RegExp(`data-about-of="panel"[^>]*data-ss-y="${panel - h(100) - 120}"`));
  const lines = out.match(/data-round-lines[^>]*data-ss-y="(\d+)"[^>]*><svg width="([\d.]+)" height="([\d.]+)"/);
  assert.equal(+lines[1] + +lines[3], panel - h(100) - 120, "the line ends at the round's block's real top");
  assert.equal(fitAbouts(out, words, true), out, "fitted again with the same words, the same page");
  const loose = fitAbouts(page, words, false);
  assert.match(loose, new RegExp(`data-ss-id="direction-task" data-ss-frame="desktop" data-ss-x="0" data-ss-y="${2700 - (560 - h(150))}"`), "without tight, a row comes up only by its block's slack");
  assert.equal(fitAbouts(page, new Map(), true), page, "nothing measured, nothing moves");
  // A row with no block, far under the one above, comes up only to leave its label row the room a block's row has.
  const views = `<div data-ss-canvas-area>\n${about("home", 0, -680)}` + sec("home", 0, 0) + sec("home-phone", 0, 3000, ' data-view-of="home"', "phone") + `</div>\n`;
  assert.match(fitAbouts(views, new Map([["home", 300]]), true), new RegExp(`data-ss-id="direction-home-phone" data-ss-frame="phone" data-ss-x="0" data-ss-y="${800 + 320 + 240}"`));
  // Frames side by side at slightly different heights are one row: they move together, and neither drops.
  const stagger = `<div data-ss-canvas-area>\n${about("home", 0, -680)}${about("board", 1600, -679)}${about("task", 0, 2020)}` + sec("home", 0, 0) + sec("board", 1600, 1) + sec("task", 0, 2700) + `</div>\n`;
  const st = fitAbouts(stagger, words, true);
  assert.match(st, /data-ss-id="direction-board" data-ss-frame="desktop" data-ss-x="1600" data-ss-y="1"/, "the second frame of the first row stays where it was");
  assert.match(st, new RegExp(`data-ss-id="direction-task" data-ss-frame="desktop" data-ss-x="0" data-ss-y="${801 + 320 + h(150) + 120}"`), "the next row comes up under the lower of the two");
  // A note in the gap above a row: the row comes up only by its block's slack, so its block never meets the note.
  const noted = `<div data-ss-canvas-area>\n${about("home", 0, -680)}${about("task", 0, 2020)}` + sec("home", 0, 0) + sec("task", 0, 2700) + `<p data-ss-canvas-item data-ss-x="0" data-ss-y="1400">A note</p>\n</div>\n`;
  const nt = fitAbouts(noted, words, true), top = Number(nt.match(/data-about-of="task"[^>]*data-ss-y="(\d+)"/)[1]);
  assert.match(nt, /data-ss-y="1400">A note/, "the note stays");
  assert.equal(top, 2020, "the row's block keeps its top, under the note");
  assert.match(nt, new RegExp(`data-ss-id="direction-task" data-ss-frame="desktop" data-ss-x="0" data-ss-y="${2020 + h(150) + 120}"`));
});

test("a save's pictures fit the about blocks to the words they measured, then push the page placed again", () => {
  const { folder, fold, sent } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), before = fs.readFileSync(file, "utf8");
  const words = ["first", "second", "third"].map((d, i) => ({ url: `https://stage.test/s/ss-note/about-h/${d}.png?h=${200 + i * 10}` }));
  assert.equal(fold(["save", "Three directions", "Checking", "pictures"], { FAKE_SHOT: "1", FAKE_FAILURES: JSON.stringify(words) }).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout);
  assert.match(w.stdout, /about blocks fitted to their words and the rows placed again: pushed; the next save keeps it/);
  const page = fs.readFileSync(file, "utf8");
  assert.notEqual(page, before);
  for (const d of ["first", "second", "third"]) assert.match(page, new RegExp(`data-about-of="${d}"[^>]*style="width:1280px;height:\\d+px"`), `${d}'s block has its height`);
  assert.equal(sent().at(-1).html, page, "the fitted page is pushed");
});

test("a save with pictures measures with the starter's check, and fails when the fitted page can't be pushed", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  // An older page's check script, between its marks, is the starter's by the time the pictures are taken.
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/\/\* check: start \*\/[\s\S]*?\/\* check: end \*\//, "/* check: start */ /* an older check, ss-fault/ */ /* check: end */"));
  const words = ["first", "second", "third"].map((d) => ({ url: `https://stage.test/s/ss-note/about-h/${d}.png?h=200` }));
  assert.equal(fold(["save", "Three directions", "Checking", "pictures"], { FAKE_SHOT: "1", FAKE_FAILURES: JSON.stringify(words), FAKE_REFUSE_LATE_PUSH: "1" }).status, 0);
  const w = fold(["wait"]);
  assert.match(w.stdout, /layout check: the starter's, in place of the page's older one/);
  assert.ok(fs.readFileSync(file, "utf8").includes("about-h/"), "the page measures its about blocks now");
  assert.match(w.stdout, /about blocks not fitted: the page measured but couldn't be written or pushed/);
  assert.notEqual(w.status, 0, "a fit that didn't reach the page fails the save");
});

test("each direction's menu has Design review, which asks for a review of that frame, and kit gives it to an older menu", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  // An older page: its menus have Use this and Another round only.
  const review = /<button type="button" class="review" role="menuitem" data-ss-say="Design review of ([^"]+)" title="Design review of \1">Design review<\/button>/g;
  fs.writeFileSync(file, BASE.replace(review, ""));
  assert.equal(fs.readFileSync(file, "utf8").match(review), null);
  assert.equal(fold(["kit"]).status, 0);
  const page = fs.readFileSync(file, "utf8");
  assert.deepEqual([...page.matchAll(review)].map((m) => m[1]), ["First", "Second", "Third"], "each menu has it, for its own name, after Another round");
  assert.match(page, /Another round<\/button><button type="button" class="review"/);
  assert.equal(fold(["kit"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page, "kit again changes nothing");
  // A menu written by hand: its closing tags on lines of their own, and an item of its own, which stays.
  const own = '<button type="button" class="notes" role="menuitem" data-ss-say="Review notes on Second">Review notes</button>';
  const hand = page.replace(review, "").replace('Another round</button></div></div>', 'Another round</button>\n  </div>\n</div>')
    .replace('title="Another round of Second: 3 more below it">Another round</button>', (m) => m + own);
  assert.match(hand, /Another round<\/button>\n  <\/div>\n<\/div>/);
  fs.writeFileSync(file, hand);
  assert.equal(fold(["kit"]).status, 0);
  const kept = fs.readFileSync(file, "utf8");
  assert.deepEqual([...kept.matchAll(review)].map((m) => m[1]), ["First", "Second", "Third"], "every menu gains it, however its tags are laid out");
  assert.ok(kept.includes(own + '<button type="button" class="review"'), "the menu's own item stays, before Design review");
});

test("a save of the same page as the newest version says which version holds it, never just saved", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  fs.writeFileSync(path.join(folder, "work", "index.html"), '<!DOCTYPE html><title>Poster</title><section class="direction" data-ss-id="direction-bunting"><p>Street party</p></section>');
  assert.equal(fold(["save", "Three directions", "Checking"], { FAKE_UNCHANGED: "1" }).status, 0);
  const w = fold(["wait"]);
  assert.equal(w.status, 0, w.stdout);
  assert.match(w.stdout, /unchanged: version "Big Day, red 18" already holds this page, so no version "Three directions" was made/);
  assert.doesNotMatch(w.stdout, /saved: ok/);
});

test("font puts a repo's font file in the page's head as a data URI, once per family, weight and style", () => {
  const { root, folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Billing"]).status, 0);
  const woff2 = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(2000, 9)]);
  fs.writeFileSync(path.join(root, "CalSans-SemiBold.woff2"), woff2);
  const r = fold(["font", path.join(root, "CalSans-SemiBold.woff2"), "Cal Sans", "600"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /font: "Cal Sans" 600 \(2 KB woff2\) in the page's head/);
  const page = () => fs.readFileSync(path.join(folder, "work", "index.html"), "utf8");
  const rules = () => [...page().matchAll(/@font-face \{ font-family: "Cal Sans"; src: url\(data:font\/woff2;base64,([^)]+)\) format\("woff2"\); font-weight: 600; font-style: normal; font-display: swap; \}/g)];
  assert.equal(rules().length, 1);
  assert.deepEqual(Buffer.from(rules()[0][1], "base64"), woff2);
  assert.ok(page().indexOf('<style data-ss-id="ss-fonts">') < page().indexOf("</head>"));
  // The same family and weight again replaces it; another weight joins it.
  assert.equal(fold(["font", path.join(root, "CalSans-SemiBold.woff2"), "Cal Sans", "600"]).status, 0);
  assert.equal(fold(["font", path.join(root, "CalSans-SemiBold.woff2"), "Cal Sans", "700"]).status, 0);
  assert.equal(rules().length, 1);
  assert.equal((page().match(/@font-face/g) || []).length, 2);
  // Not a font, a family that could break out of its quotes, or a file over 400 KB: refused, nothing written.
  fs.writeFileSync(path.join(root, "notes.woff2"), "not a font");
  fs.writeFileSync(path.join(root, "big.woff2"), Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(500 * 1024)]));
  const before = page();
  assert.equal(fold(["font", path.join(root, "notes.woff2"), "Cal Sans"]).status, 2);
  assert.equal(page(), before);
  assert.equal(fold(["font", path.join(root, "CalSans-SemiBold.woff2"), 'Cal"; } body { color: red']).status, 2);
  assert.equal(fold(["font", path.join(root, "big.woff2"), "Cal Sans"]).status, 2);
  fs.writeFileSync(path.join(root, "one.woff2"), "w");
  const one = fold(["font", path.join(root, "one.woff2"), "Cal Sans"]);
  assert.equal(one.status, 2);
  assert.match(one.stderr, /is not a WOFF2, WOFF, TTF or OTF file/);
  // Under 400 KB each, but three weights would take the page past the 900 KB a revision can read back.
  fs.writeFileSync(path.join(root, "w.woff2"), Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(390 * 1024, 7)]));
  assert.equal(fold(["font", path.join(root, "w.woff2"), "Cal Sans", "400"]).status, 0);
  const third = fold(["font", path.join(root, "w.woff2"), "Cal Sans", "500"]);
  assert.equal(third.status, 2);
  assert.match(third.stderr, /font: the page would be \d+ KB with it, over the 900 KB a revision can still read back/);
  assert.equal((page().match(/@font-face/g) || []).length, 3);
});

test("start --new makes its folder when it isn't there yet; another step in a missing folder still stops", () => {
  const { root, fold } = setup();
  const env = { ...process.env, PATH: `${path.join(root, "bin")}${path.delimiter}${process.env.PATH}`, FAKE_DIR: root };
  const run = (folder, args) => spawnSync(process.execPath, [FOLD, "-C", folder, ...args], { env, encoding: "utf8" });
  const fresh = path.join(root, "runs", "a1", "site");
  const r = run(fresh, ["start", "--new", "Dune Rider"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(fresh, "work", "index.html")));
  const missing = run(path.join(root, "nowhere"), ["push"]);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /fold\.js: no folder/);
  assert.ok(!fs.existsSync(path.join(root, "nowhere")));
});

// Groups: a named dotted box behind a set of frames, from data-ss-group on their sections.
const grouping = (page, groups, places = {}) => page.replace(/<section class="direction"[^>]*data-ss-id="direction-([a-z0-9-]+)"[^>]*>/g, (tag, slug) => {
  let t = groups[slug] ? tag.replace(/>$/, ` data-ss-group="${groups[slug]}">`) : tag;
  if (places[slug]) t = t.replace(/data-ss-x="[^"]*" data-ss-y="[^"]*"/, `data-ss-x="${places[slug][0]}" data-ss-y="${places[slug][1]}"`);
  return t;
});
const GROUPS_BLOCK = /<div class="no-print" data-ss-groups data-ss-id="([^"]*)" data-ss-x="([-\d.]+)" data-ss-y="([-\d.]+)" style="width:([\d.]+)px!important;height:([\d.]+)px!important">((?:<span data-group="[^"]*" style="[^"]*"><span>[^<]*<\/span><\/span>)*)<\/div>\n/;
const boxesOf = (block) => [...block.matchAll(/<span data-group="([^"]*)" style="left:([-\d.]+)px;top:([-\d.]+)px;width:([\d.]+)px;height:([\d.]+)px"><span>([^<]*)<\/span><\/span>/g)].map((m) => [m[1], ...m.slice(2, 6).map(Number), m[6]]);
const placesOf = (page) => Object.fromEntries(sectionsOf(page).map((s) => [attr(s, "data-ss-id").replace("direction-", ""), [+attr(s, "data-ss-x"), +attr(s, "data-ss-y")]]));
const aboutPlaces = (page) => Object.fromEntries([...page.matchAll(/<aside class="about[^>]*>/g)].map((m) => [attr(m[0], "data-about-of"), [+attr(m[0], "data-ss-x"), +attr(m[0], "data-ss-y")]]));

test("push draws a group's dotted box 32 px round its frames and about blocks, behind them, named, and moves nothing that is clear of it", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  fs.writeFileSync(file, grouping(BASE, { first: "Icon design", second: "Icon design" }));
  assert.equal(fold(["push"]).status, 0);
  const page = fs.readFileSync(file, "utf8"), block = page.match(GROUPS_BLOCK);
  assert.ok(block, "one boxes block");
  assert.deepEqual(placesOf(page), { first: [0, 0], second: [1600, 0], third: [3200, 0] }, "no frame moves");
  // First and Second with their about blocks (680 px over them): x 0 to 2880, y -680 to 800, and 32 px round that;
  // the block starts 64 px higher, for the name.
  assert.deepEqual(block.slice(1, 6), ["groups", "-32", "-776", "2944", "1608"]);
  assert.deepEqual(boxesOf(block[6]), [["Icon design", 0, 64, 2944, 1544, "Icon design"]]);
  assert.equal(page.indexOf(block[0]), page.indexOf("\n", page.indexOf("</section>", page.search(/<section[^>]*data-ss-id="direction-third"/))) + 1, "on the line after the last direction, inside the canvas area");
  assert.match(page, /\/\* groups: start \*\/[\s\S]*\[data-ss-groups\] \{ z-index: -1;[\s\S]*\/\* groups: end \*\//, "its rules, behind the frames");
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page, "a second push changes nothing");
  // Without a group the block goes, and nothing else changes.
  fs.writeFileSync(file, page.replace(/ data-ss-group="Icon design"/g, ""));
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page.replace(/ data-ss-group="Icon design"/g, "").replace(block[0], ""));
});

test("a page with no group is pushed exactly as it was laid", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), page = fs.readFileSync(file, "utf8");
  assert.equal(fold(["round", "second", "Bolder", "Quieter"]).status, 0);
  const rounded = fs.readFileSync(file, "utf8");
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), rounded);
  assert.doesNotMatch(rounded, /<div[^>]*data-ss-groups/);
  assert.notEqual(page, rounded);
});

test("a group's frames in a row come together, and a frame under another group's box moves out of it, its about block with it", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  // First and Third are one group, Second between them: Third takes Second's place, Second goes after it.
  fs.writeFileSync(file, grouping(BASE, { first: "Kanban views v1", third: "Kanban views v1" }));
  assert.equal(fold(["push"]).status, 0);
  let page = fs.readFileSync(file, "utf8");
  assert.deepEqual(placesOf(page), { first: [0, 0], second: [3200, 0], third: [1600, 0] });
  assert.deepEqual(aboutPlaces(page), { first: [0, -680], second: [3200, -680], third: [1600, -680] });
  assert.deepEqual(boxesOf(page.match(GROUPS_BLOCK)[6]).map((b) => b.slice(0, 5)), [["Kanban views v1", 0, 64, 2944, 1544]]);
  // A frame 600 px under a group's frame, its about block inside the box: it moves down, clear of the box.
  fs.writeFileSync(file, grouping(BASE, { first: "Icons" }, { third: [0, 1400] }));
  assert.equal(fold(["push"]).status, 0);
  page = fs.readFileSync(file, "utf8");
  // The box ends 32 px under First (832); Third's about block starts 16 px under that: 848 + 680.
  assert.deepEqual(placesOf(page), { first: [0, 0], second: [1600, 0], third: [0, 1528] });
  assert.deepEqual(aboutPlaces(page).third, [0, 848]);
  // Two groups side by side whose boxes would meet: the right one moves right, clear of the left one's box.
  fs.writeFileSync(file, grouping(BASE, { first: "A", second: "B" }, { second: [1320, 0], third: [2920, 0] }));
  assert.equal(fold(["push"]).status, 0);
  page = fs.readFileSync(file, "utf8");
  // A's box ends at 1312; B's starts 16 px after that, 32 px left of Second: 1360. Third keeps its gap after Second.
  assert.deepEqual(placesOf(page), { first: [0, 0], second: [1360, 0], third: [2960, 0] });
  const boxes = boxesOf(page.match(GROUPS_BLOCK)[6]);
  assert.deepEqual(boxes.map((b) => [b[0], b[1], b[3]]), [["A", 0, 1344], ["B", 1360, 1344]]);
});

test("a round's versions take a group of their own, its box clear of the first round's, the lines drawn again past it", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  assert.equal(fold(["round", "second", "Bolder", "Quieter"]).status, 0);
  const rounded = fs.readFileSync(file, "utf8");
  fs.writeFileSync(file, grouping(rounded, { first: "Kanban views v1", second: "Kanban views v1", third: "Kanban views v1", bolder: "Kanban views v2", quieter: "Kanban views v2" }));
  assert.equal(fold(["push"]).status, 0);
  const page = fs.readFileSync(file, "utf8");
  assert.deepEqual(placesOf(page), placesOf(rounded), "rows 320 px apart leave room for both boxes: nothing moves");
  const block = page.match(GROUPS_BLOCK), boxes = boxesOf(block[6]);
  assert.deepEqual(boxes.map((b) => b[0]), ["Kanban views v1", "Kanban views v2"]);
  const [v1, v2] = boxes.map(([, x, y, w, h]) => ({ x: x + +block[2], y: y + +block[3], w, h }));
  assert.ok(v1.y + v1.h + 64 < v2.y, "v2's box and name start under v1's box");
  assert.ok(page.indexOf(block[0]) > page.indexOf('<div class="no-print" data-round-lines'), "the boxes come after the lines, so the names are drawn over them");
  // A page whose boxes came before the lines, with the boxes' rules from then: a push puts the boxes after the lines,
  // the names on the canvas's ground, and a second push changes nothing.
  const lines = page.match(/<div class="no-print" data-round-lines[\s\S]*?<\/div>\n/)[0], rules = BASE.match(/  \/\* groups: start \*\/[\s\S]*?\/\* groups: end \*\//)[0];
  const before = page.replace(block[0], "").replace(lines, block[0] + lines).replace(rules, rules.replace(/ z-index: 1;[^]*?overflow: hidden;/, " left: 0; bottom: 100%; overflow: hidden;"));
  assert.notEqual(before, page);
  fs.writeFileSync(file, before);
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page, "boxes after the lines, the rules as the starter's");
  assert.match(rules, /\[data-ss-groups\] > span > span \{[^}]*z-index: 1;[^}]*background: light-dark\(#f1f1f4, #151519\)/, "the name on the canvas's own ground, over every box's line");
  assert.equal(page.match(/<div class="no-print" data-round-lines[\s\S]*?<\/div>/)[0], rounded.match(/<div class="no-print" data-round-lines[\s\S]*?<\/div>/)[0], "the lines run as before");
});

test("a group's name is written once, escaped, in its box", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  fs.writeFileSync(file, grouping(BASE, { first: "Icons &amp; &quot;marks&quot; &lt;v1&gt;", second: "Icons &amp; &quot;marks&quot; &lt;v1&gt;" }));
  assert.equal(fold(["push"]).status, 0);
  const page = fs.readFileSync(file, "utf8");
  assert.deepEqual(boxesOf(page.match(GROUPS_BLOCK)[6]).map((b) => [b[0], b[5]]), [["Icons &amp; &quot;marks&quot; &lt;v1&gt;", "Icons &amp; &quot;marks&quot; &lt;v1&gt;"]]);
});

// A fourth direction, Third's copy with no about block, after Third.
const withFourth = (page) => page.replace(/(\n<section class="direction"[^>]*data-ss-id="direction-third"[\s\S]*?<\/section>\n)/, (m) => m + m.replace(/third/g, "fourth").replace(/Third/g, "Fourth"));

test("two groups that cross with no frame under the other's box: the later one's frames move right, 64 px clear of the earlier box", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  // Row across the middle (First and Third), Col down the middle column (Second over it, Fourth under it).
  fs.writeFileSync(file, grouping(withFourth(BASE), { first: "Row", third: "Row", second: "Col", fourth: "Col" }, { first: [0, 2000], third: [3200, 2000], second: [1600, 0], fourth: [1600, 4000] }));
  assert.equal(fold(["push"]).status, 0);
  const page = fs.readFileSync(file, "utf8"), block = page.match(GROUPS_BLOCK);
  // Row's box ends at 3200 + 1280 + 32 = 4512; Col's starts 64 px after it, 32 px left of its frames: 4608.
  assert.deepEqual(placesOf(page), { first: [0, 2000], second: [4608, 0], third: [3200, 2000], fourth: [4608, 4000] });
  assert.deepEqual(aboutPlaces(page).second, [4608, -680], "Second's about block moves with it");
  const boxes = boxesOf(block[6]).map(([name, x, y, w, h]) => ({ name, x: x + +block[2], y: y + +block[3] - 64, w, h: h + 64 }));
  assert.deepEqual(boxes.map((b) => b.name), ["Row", "Col"]);
  const [row, col] = boxes;
  assert.equal(row.x + row.w + 64, col.x, "the boxes, names included, 64 px apart");
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page, "a second push changes nothing");
});

test("two groups whose frames sit among each other: the later one moves down as one, under the earlier box, in a few moves", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  // A on the diagonal, B on the other one: each group's box takes in a frame of the other's.
  const was = { first: [0, 0], second: [1600, 0], third: [0, 2000], fourth: [1600, 2000] };
  fs.writeFileSync(file, grouping(withFourth(BASE), { first: "A", fourth: "A", second: "B", third: "B" }, was));
  const t = Date.now();
  assert.equal(fold(["push"]).status, 0);
  assert.ok(Date.now() - t < 20000);
  const page = fs.readFileSync(file, "utf8"), at = placesOf(page), block = page.match(GROUPS_BLOCK);
  assert.deepEqual([at.first, at.fourth], [was.first, was.fourth], "A, first in reading order, stays");
  assert.deepEqual([at.second[0], at.third[0]], [1600, 0], "B keeps its columns: nothing goes right");
  assert.equal(at.third[1] - at.second[1], 2000, "B moves as one");
  const boxes = boxesOf(block[6]).map(([name, x, y, w, h]) => ({ name, x: x + +block[2], y: y + +block[3] - 64, w, h: h + 64 }));
  assert.deepEqual(boxes.map((b) => b.name), ["A", "B"]);
  const [a, b] = boxes;
  // B's name keeps 64 + 270 px over it, clear of A's box: at a 5% Fit the name takes 283 px over its box line.
  assert.equal(a.y + a.h + 64 + 270, b.y, "B's box, name included, starts 334 px under A's");
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page, "a second push changes nothing");
});

test("a frame with no about block keeps room over it for its label row at 10% zoom (27 px on screen) inside its group's box", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  fs.writeFileSync(file, grouping(withFourth(BASE).replace(/\n<aside class="about[^>]*data-about-of="(?:first|second|third)"[\s\S]*?<\/aside>\n/g, "\n"), { first: "Bare", second: "Bare" }));
  assert.equal(fold(["push"]).status, 0);
  const page = fs.readFileSync(file, "utf8"), block = page.match(GROUPS_BLOCK), [[, , y]] = boxesOf(block[6]);
  assert.equal(y + +block[3], -(270 + 32), "27 px / 10% over the frame, and the box's 32 px");
});

test("a page with an older starter's about script takes the starter's on its next save", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), about = (p) => p.match(/\/\* about: each[\s\S]*?\/\* about: done \*\//)[0];
  const old = BASE.replace(about(BASE), () => about(BASE).replace("sheet.replaceSync('');", "sheet.replaceSync(''); // as it was"));
  assert.notEqual(old, BASE);
  fs.writeFileSync(file, old);
  assert.equal(fold(["push"]).status, 0);
  assert.equal(about(fs.readFileSync(file, "utf8")), about(BASE));
});

test("a page from 24 Nov, whose notes start at the block's top, keeps its about script when it gains a group", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html"), about = (p) => p.match(/\/\* about: each[\s\S]*?\/\* about: done \*\//)[0];
  const foot = "as it was", fit = BASE.match(/\n    \/\* groups: fit \*\/[\s\S]*?\/\* groups: fit end \*\//)[0];
  const old = BASE.replace("flex-direction: column; justify-content: flex-end;", "flex-direction: column; justify-content: flex-start;")
    .replace(/  \.about > :last-child \{[^}]*\}\n/, "").replace(fit, "").replace("/* about: fit */", `/* about: fit */ // ${foot}`);
  assert.ok(old.includes("justify-content: flex-start; gap: .55em") && !old.includes(".about > :last-child"));
  fs.writeFileSync(file, grouping(old, { first: "Icons", second: "Icons" }));
  assert.equal(fold(["push"]).status, 0);
  const page = fs.readFileSync(file, "utf8");
  assert.ok(about(page).includes(foot), "its own script, which sees words under the foot");
  assert.ok(about(page).includes("/* groups: fit */"), "with the boxes' fit");
});

test("a page made before groups gains, with its first group, the boxes' rules, the number boxes' ground and the about script's box fit", () => {
  const { folder, fold } = setup();
  assert.equal(fold(["start", "--new", "Poster"]).status, 0);
  const file = path.join(folder, "work", "index.html");
  const css = BASE.match(/  \/\* groups: start \*\/[\s\S]*?\/\* groups: end \*\/\n/)[0], badge = BASE.match(/  \/\* the canvas's number box beside each frame[\s\S]*?\.ss-canvas-section \{[^}]*\}\n/)[0];
  const fit = BASE.match(/\n    \/\* groups: fit \*\/[\s\S]*?\/\* groups: fit end \*\//)[0], aboutFit = BASE.match(/\n    \/\* about: fit \*\/[\s\S]*?\/\* about: fit end \*\//)[0];
  const about = (p) => p.slice(p.indexOf("/* about: each"), p.indexOf("/* about: done */"));
  const old = BASE.replace(css, "").replace(badge, "").replace(fit, "");
  // Its about script has about: fit: the box fit goes in after it, and the script is the starter's.
  fs.writeFileSync(file, grouping(old, { first: "Icons", second: "Icons" }));
  assert.equal(fold(["push"]).status, 0);
  let page = fs.readFileSync(file, "utf8");
  assert.ok(page.includes(css) && page.includes(badge), "the boxes' rules and the number boxes' ground");
  assert.equal(about(page), about(BASE), "the about script, box fit included, as the starter's");
  assert.equal(page.split("/* groups: fit */").length, 2);
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page, "a second push changes nothing");
  // An about script from before about: fit: the starter's whole about script follows, once.
  fs.writeFileSync(file, grouping(old.replace(aboutFit, ""), { first: "Icons", second: "Icons" }));
  assert.equal(fold(["push"]).status, 0);
  page = fs.readFileSync(file, "utf8");
  assert.ok(page.includes(`<script>\n${about(BASE)}/* about: done */\n</script>\n`), "the starter's about script, in a script of its own");
  assert.ok(page.indexOf(`<script>\n${about(BASE)}`) < page.lastIndexOf("</body>"));
  assert.equal(page.split("/* groups: fit */").length, 2);
  assert.equal(fold(["push"]).status, 0);
  assert.equal(fs.readFileSync(file, "utf8"), page, "a second push changes nothing");
});
