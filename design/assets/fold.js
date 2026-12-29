#!/usr/bin/env node
// Every command the Design skill runs, so a person allows this one script (and check.js, which only
// reads) instead of a dozen shell commands. It works in one folder (the one holding work/ and draw/)
// and on one space: `start` stores its id in draw/space, and nothing here takes another. It runs only
// the spacesheep CLI, with fixed arguments (never a string it was given as a shell command); if the
// CLI isn't installed, npx downloads it from npm. It reads and writes only inside the folder, never
// through a link (but for the one image `image` is given to copy in), and says each thing it does: here, in draw/fold.log (the writer) and in
// draw/save.log (a save).
//
//   node fold.js -C <folder> start <link> ["<status>"]   a status on the space ("Reading your brief" unless
//                                               given) and its source read into work/, side by side (the
//                                               starter instead, if its page is blank, and its empty
//                                               canvas pushed once the read is back), its id kept
//   node fold.js -C <folder> start --new "<title>"   a new space whose first version is a short page saying
//                                               it is being drawn, then the starter in work/ (below) and
//                                               its empty canvas pushed at once
//                                               and the space opened in the person's browser (not over
//                                               SSH, in CI, or with SPACESHEEP_NO_OPEN set)
//   node fold.js -C <folder> push                push work/index.html to the space once
//   node fold.js -C <folder> font <file> "<family>" [weight] [italic]   a font file the product's repo holds (WOFF2,
//                                               WOFF, TTF or OTF, under 400 KB: the one file read from outside the
//                                               folder, and only if its bytes are a font) into the page's head as an
//                                               @font-face with a data URI, in work/index.html and draw/frame.html,
//                                               so every direction and every picture draws that face; the same
//                                               family, weight and style again replaces it
//   node fold.js -C <folder> image <slug> <file>  an image your image tool made for that direction (a PNG, JPEG or
//                                               WebP, wherever the tool saved it: the one file read from outside
//                                               the folder, and only if its bytes are an image) into
//                                               work/assets/<slug>-<n>.jpg, a PNG (or a JPEG over 400 KB) made
//                                               a JPEG at most 1600 px on its long side and under 400 KB, so a
//                                               save carries it and a read brings it back; it prints the <img>
//                                               to put in a part. A push shows it once a save has carried it
//                                               (until then the page's <img> keeps its place, empty)
//   node fold.js -C <folder> image <slug> --make "<prompt>" [--aspect 3:2]   the same, for an agent with no image
//                                               tool: Spacesheep draws it from the prompt on the person's
//                                               Gemini key (`images generate`, about 15 s); with no key, it
//                                               says so and adds nothing
//   node fold.js -C <folder> write               start the page's only writer in the background (below)
//   node fold.js -C <folder> brief               wait for draw/BRIEF.md to end with `end brief`, print it
//   node fold.js -C <folder> save "<message>" "<status>" [pictures]
//                                               in the background: save a version, put the status back,
//                                               push the page again, and with `pictures` take each whole
//                                               direction at 1440 and 390 px wide (<slug>-1440.png, and
//                                               <slug>-390.png cut into columns), and each device view
//                                               (data-view-of) once at its frame's width (a phone's
//                                               <slug>-phone-390.png), the page measuring itself for layout
//                                               faults as it is drawn; log in draw/save.log
//   node fold.js -C <folder> wait                wait for that save to end (at most 100 s), print its log;
//                                               exit 0 only for "save done…" or "pictures done: N pictures,
//                                               no layout faults". "layout check failed" means fix each
//                                               fault once, then stop (a fixed fault isn't measured again);
//                                               "save refused" means tell the person why and stop (below);
//                                               "save …", "pictures incomplete" and the rest mean save again
//   node fold.js -C <folder> stop "<message>"    ask the writer to stop and wait for its own word that it
//                                               has (else fail), fold the last edits, push them and save;
//                                               `stop` alone saves nothing and takes the work card down
//   node fold.js -C <folder> read ["<status>"]   a status on the space ("Reading your design" unless given),
//                                               then its current source read into work/ again: a
//                                               revision's first status, before anything changes; the
//                                               last build's frame and parts go to draw/_old/, so a save
//                                               sends work/ as edited
//   node fold.js -C <folder> title "<title>"     rename the space, and the page's <title>: only when the
//                                               person picks a new title (start keeps the one it has)
//   node fold.js -C <folder> focus <all|slug>    what the canvas shows: every direction, or the one named
//                                               (its <meta name="ss-canvas-focus">), then push the page
//   node fold.js -C <folder> kit                 before a page's first device view, or Export on an older page: its
//                                               switcher (styles and script, the script added if the page
//                                               dropped it) as the starter has it now, Export, the device buttons' row, the kit's
//                                               phone rules as container queries, and the layout check
//                                               the save's pictures run (added if the page has none), in
//                                               work/index.html; nothing else changes and nothing is pushed
//   node fold.js -C <folder> round <slug> "<name>"…   a new round: 1 to 5 versions of that direction, each named,
//                                               in a row of their own below everything on the canvas, each
//                                               joined to it by a line and starting from its tokens, with a
//                                               ⋯ menu and an empty part (and an about block above it, on a
//                                               page made with them); the canvas then shows every direction;
//                                               nothing earlier changes and nothing is pushed
//   node fold.js -C <folder> copy <slug>         its own space, only when asked: that direction alone, its views
//                                               with it, in a new private space named after it; this one stays
//
// A folder from before fold.js kept run records (draw/writer.run, draw/save.run) gets them from start, read,
// kit, save, write, wait or stop, once no fold.js save or writer is running in it (adopt, below).
//
// A save the platform refuses on purpose (a page cut to a fraction of the version before it, files left
// out, a clash with edits made on the page) ends "save refused": nothing was saved, and saving again can't
// help. The refusal's own advice (drop_files, staged_sha) is for other tools and is left out: publishing
// another way would skip the pictures and the layout check. A new space starts from a page under 2 KB, not
// the 38 KB starter, because the platform measures a cut only against a page of 2 KB or more: a small
// design (a notice, a sign) is then never refused for being smaller than the starter it replaced.
//
// The writer folds each direction's parts, draw/<slug>/<NN>.html (each written whole with an agent's
// Write tool, its first line `<!-- status: Night Watch: prices -->`), in name order, into
// draw/frame.html between `<!-- part:<slug> -->` and `<!-- /part:<slug> -->`, writes work/index.html,
// and pushes the page and the status whenever they change. A file changed in the last 300 ms waits for
// the next pass, so a part is never folded half-written. A direction keeps its placeholder below its
// parts until they show 40 characters of text, so a first part of styles alone never blanks it.
// `push`, `save` and `write` name the starter's markers (part:first…) after the slug of the section holding
// them. A new build saved with no marker left was drawn in work/index.html: its status names the directions.
// It stops on `stop`, after 5 minutes with no change to any part or the frame (so a session that
// closes leaves it running at most 5 minutes), or after 30 minutes; `write` starts it again.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync, execFile, execSync, spawn, spawnSync } = require("child_process");

const argv = process.argv.slice(2);
const CALLED_FROM = process.cwd(); // where a relative path given to `image` starts
if (argv[0] === "-C") {
  // A new space's folder may not be there yet: start --new makes it (and only it, never a link's way out).
  if (argv[2] === "start" && argv[3] === "--new" && argv[1] && !fs.existsSync(argv[1])) try { fs.mkdirSync(argv[1], { recursive: true }); } catch {}
  try { process.chdir(argv[1]); } catch { console.error(`fold.js: no folder ${argv[1]}`); process.exit(2); }
  argv.splice(0, 2);
}
const cmd = argv[0];
const COMMANDS = ["start", "push", "image", "font", "write", "brief", "save", "wait", "stop", "read", "focus", "kit", "title", "round", "copy"];
if (!COMMANDS.includes(cmd)) {
  console.error(`usage: node fold.js -C <folder> ${COMMANDS.join("|")} …  (the header of ${__filename} says what each does)`);
  process.exit(2);
}

// The folder, and nothing outside it: a path is used only if it resolves inside the folder and no part
// of it below the folder is a link (lstat, so a link is seen as a link, never followed).
const ROOT = fs.realpathSync(".");
function within(p) {
  const abs = path.resolve(ROOT, p);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return false;
  let at = ROOT;
  for (const step of path.relative(ROOT, abs).split(path.sep).filter(Boolean)) {
    at = path.join(at, step);
    let st;
    try { st = fs.lstatSync(at); } catch { return true; } // not there yet: it will be made inside
    if (st.isSymbolicLink()) return false;
  }
  return true;
}
const refused = new Set();
function refuse(p) {
  if (refused.has(p)) return null;
  refused.add(p);
  const line = `refused ${p}: it is a link or outside ${ROOT}`;
  console.error(`fold.js: ${line}`);
  if (p !== "draw/fold.log" && within("draw/fold.log")) fs.appendFileSync("draw/fold.log", `${new Date().toISOString()} ${line}\n`);
  return null;
}
const read = (f) => { if (!within(f)) return refuse(f); try { return fs.readFileSync(f, "utf8"); } catch { return null; } };
const write = (f, text) => { if (!within(f)) return refuse(f); fs.writeFileSync(f, text); return true; };
const here = (f) => within(f) && fs.existsSync(f);
const isLink = (f) => { try { return fs.lstatSync(path.resolve(ROOT, f)).isSymbolicLink(); } catch { return false; } };
const remove = (f) => { if (within(f)) fs.rmSync(f, { force: true }); };
const mkdir = (d) => { if (!within(d)) { refuse(d); process.exit(2); } fs.mkdirSync(d, { recursive: true }); };
// The files in a folder of parts, links left out.
function files(d) {
  if (!within(d)) { if (fs.existsSync(path.resolve(ROOT, d)) || isLink(d)) refuse(d); return []; }
  if (!fs.existsSync(d) || !fs.lstatSync(d).isDirectory()) return [];
  const all = fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.name.endsWith(".html"));
  for (const e of all) if (!e.isFile()) refuse(`${d}/${e.name}`);
  return all.filter((e) => e.isFile()).map((e) => e.name).sort();
}
// Links anywhere under a folder the CLI will upload or write into.
function links(d) {
  const out = [];
  const walk = (x) => { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const p = path.join(x, e.name); if (e.isSymbolicLink()) out.push(p); else if (e.isDirectory()) walk(p); } };
  if (!within(d)) return [d];
  if (fs.existsSync(d)) walk(d);
  return out;
}
const work = () => { const l = links("work"); if (l.length) { console.error(`fold.js: refused: work/ holds a link (${l.slice(0, 3).join(", ")}), so a save could carry a file from outside`); return false; } return true; };

// What it passes to the CLI: a space id is a UUID, and no link, message or status starts with "-",
// so none can be read as one of the CLI's own flags.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const plain = (what, v) => { if (typeof v === "string" && v.startsWith("-")) { console.error(`fold.js: a ${what} can't start with "-"`); process.exit(2); } return v; };
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
mkdir("draw");
const NEW = fs.readdirSync("draw").length === 0; // a folder fold.js hasn't used yet
const log = (line) => { if (within("draw/fold.log")) fs.appendFileSync("draw/fold.log", `${new Date().toISOString()} ${line}\n`); else refuse("draw/fold.log"); };
// Write whole files only (a temporary copy in draw/, then a rename), so no reader sees half of one.
const swap = (f, text) => { const t = `draw/.${f.replace(/\//g, "_")}.tmp`; if (!within(t) || !within(f)) return refuse(f); fs.writeFileSync(t, text); fs.renameSync(t, f); return true; };
// Make a file whole, and only where nothing is: a copy of its own, then a hard link to the name, which fails
// if the name is taken (an exclusive create where hard links can't be made). true made, false already there
// (left as it is), null refused. So a record another command wrote in the meantime is never replaced.
function claim(f, text) {
  const t = `draw/.${f.replace(/\//g, "_")}.${process.pid}.new`;
  if (!within(t) || !within(f)) return refuse(f);
  fs.writeFileSync(t, text);
  try { fs.linkSync(t, f); return true; } catch (e) {
    if (e.code === "EEXIST") return false;
    try { fs.writeFileSync(f, text, { flag: "wx" }); return true; } catch (e2) { if (e2.code === "EEXIST") return false; throw e2; }
  } finally { fs.rmSync(t, { force: true }); }
}
// draw/work.sha is the page fold.js last put in work/index.html (a fold, the starter, a read), so a fold never
// undoes an edit made there since. setWork writes and records; rework (a renamed placeholder, a focus) keeps
// an edit made by hand marked as one.
const digest = (s) => require("crypto").createHash("sha256").update(s).digest("hex");
const ours = (html) => write("draw/work.sha", `${digest(html)}\n`);
const isOurs = (html) => html !== null && (read("draw/work.sha") || "").trim() === digest(html);
const setWork = (html) => swap("work/index.html", html) && ours(html);
const rework = (html) => { const clean = isOurs(read("work/index.html")); return swap("work/index.html", html) && (!clean || ours(html)); };
// A background job (the writer, a save) is one run, and its record is draw/<job>.run:
// "<id> <deadline> <group>": a fresh id, the time (ms) by which the run makes its last call to the CLI,
// and its process group. The run is started detached, so it leads a process group of its own, and
// every CLI call it makes (npx and whatever npx starts too) is in that group: while any of them is
// there, the group is. A folder's first `start` writes "none" as the record (no run yet); after that a
// record is only ever replaced by the next run's, never removed. The run writes draw/<job>.done
// ("<id> <how it ended>") as its last act, after its last CLI call has returned. So a job is:
//   none     no run was ever started here
//   done     the run on record said how it ended, and its process group is gone
//   lapsed   it never said, but its deadline has passed and its process group is gone
//   open     anything else: it hasn't said, or something it started is still there, or that can't be told
//   unknown  the record is missing, unreadable, malformed or a link: nothing about it can be told
// `write` and `save` start a run only after none, done or lapsed; `wait` and `stop` succeed only on done
// (or none). Unknown stays unknown: no command replaces it or reads it as "none", except a missing record in a
// folder no run can be going in (adopt, below).
const LIFE = { writer: 31 * 60 * 1000, save: 10 * 60 * 1000 };
const RUNID = /^[0-9a-f]{16}$/;
// Whether any process of a group is there: true, false, or null when there's no group to ask about.
function there(group) {
  if (!(group > 1)) return null;
  try { process.kill(-group, 0); return true; } catch (e) { return e.code !== "ESRCH"; }
}
function job(name) {
  const f = `draw/${name}.run`, d = `draw/${name}.done`;
  if (!within(f) || !within(d)) return { state: "unknown", why: `draw/${name}.run or .done is a link` };
  const t = read(f);
  if (t === null) return { state: "unknown", why: `draw/${name}.run is ${fs.existsSync(f) ? "unreadable" : "missing"}` };
  if (t.trim() === "none") return { state: "none" };
  const m = t.trim().match(/^([0-9a-f]{16}) (\d{13}) (\d+|-)$/);
  if (!m) return { state: "unknown", why: `draw/${name}.run doesn't hold a run` };
  const id = m[1], deadline = +m[2], group = m[3] === "-" ? 0 : +m[3], done = (read(d) || "").trim();
  const said = done.startsWith(id + " "), alive = there(group);
  const how = said ? done.slice(id.length + 1) : undefined;
  if (alive === false && said) return { state: "done", id, deadline, how };
  if (alive === false && Date.now() > deadline + 5000) return { state: "lapsed", id, deadline };
  const why = alive === null ? `its processes can't be checked (no process group on record)`
    : alive ? (said ? `it said it ended (${how}), but a process it started is still there (process group ${group})` : `it hasn't said it ended, and its process group ${group} is still there`)
    : `it hasn't said it ended, and its time isn't up until ${at(deadline)}`;
  return { state: "open", id, deadline, how, why };
}
function settle(name, ms) {
  const until = Date.now() + ms;
  let j = job(name);
  while (j.state === "open" && Date.now() < until) { sleep(200); j = job(name); }
  return j;
}
const at = (ms) => `${new Date(ms).toISOString().slice(11, 19)} UTC`;
const LOOK = (what) => `look for "fold.js ${what}" among the processes (ps -ef)`;
// Before `write` or `save` starts a run: never over an unknown one; an open one is the caller's to answer.
function launchable(name, what) {
  const j = job(name);
  if (j.state === "unknown") { console.error(`${cmd}: ${j.why}, so fold.js can't tell whether a ${name} is still running here; it may be. Nothing started; ${LOOK(what)}`); process.exit(2); }
  if (j.state === "lapsed") console.log(`the last ${name} (run ${j.id}) never said how it ended; its time ran out at ${at(j.deadline)} and none of its processes is left`);
  return j;
}
// A folder from before fold.js kept run records (an older skill made it) has no draw/writer.run or
// draw/save.run, and a missing record is unknown, so every job command would refuse it. A missing record (not
// a link, not unreadable) is set up as "none" only when no run can be going here: no process, other than this
// command and those that started it, is a fold.js write or save, or the CLI deploying or pushing this space,
// with this folder as its working folder (a process whose folder can't be told counts). Else it stays missing,
// and the line says which process holds it. It is made only where no record is (claim), so a run's record
// written by another command after the processes were listed is never replaced by "none".
const RUNLIKE = (args, id) => /fold\.js\b.*\s(save|write)(\s|$)/.test(args) || (!!id && args.includes(id) && /\s(deploy|live)\s/.test(args));
// A process's working folder (its real path): from /proc, else from lsof; null when it can't be told.
function cwdOf(pid) {
  try { return fs.realpathSync(`/proc/${pid}/cwd`); } catch {}
  for (const lsof of ["lsof", "/usr/sbin/lsof"]) {
    try {
      const n = (execFileSync(lsof, ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], { encoding: "utf8", timeout: 10000, killSignal: "SIGKILL", stdio: ["ignore", "pipe", "ignore"] }).match(/^n(.+)$/m) || [])[1];
      return n ? fs.realpathSync(n) : null;
    } catch {}
  }
  return null;
}
function adopt() {
  const gone = ["writer", "save"].filter((n) => within(`draw/${n}.run`) && !fs.existsSync(`draw/${n}.run`) && !isLink(`draw/${n}.run`));
  if (!gone.length) return;
  const names = gone.map((n) => `draw/${n}.run`).join(" and "), id = (read("draw/space") || "").trim();
  let rows;
  try {
    rows = execFileSync("ps", ["-A", "-o", "pid=,ppid=,args="], { encoding: "utf8", timeout: 10000, killSignal: "SIGKILL", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] })
      .split("\n").map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], args: m[3] }));
  } catch (e) { console.log(`${names} missing, and the processes can't be listed (${why(e)}), so nothing tells whether a run is going here: left missing`); return; }
  const by = new Map(rows.map((r) => [r.pid, r])), mine = new Set();
  for (let p = process.pid; p > 1 && !mine.has(p); p = (by.get(p) || {}).ppid || 0) mine.add(p);
  const held = rows.filter((r) => !mine.has(r.pid) && RUNLIKE(r.args, UUID.test(id) && id)).filter((r) => { const c = cwdOf(r.pid); return c === null || c === ROOT; });
  if (held.length) { console.log(`${names} missing, and a run may be going in this folder (${held.slice(0, 3).map((r) => `process ${r.pid}: ${r.args.slice(0, 120)}`).join("; ")}): left missing until it has gone; the next fold.js command then sets them up`); return; }
  // Another command may have written a record since the processes were listed (a run's): claim leaves it.
  const made = [], came = [];
  for (const n of gone) { const r = claim(`draw/${n}.run`, "none\n"); if (r === null) process.exit(2); (r ? made : came).push(`draw/${n}.run`); }
  if (made.length) console.log(`set up ${made.join(" and ")} as none: this folder is from before fold.js kept run records, and no save or writer is running in it`);
  if (came.length) console.log(`${came.join(" and ")} appeared while the processes were checked (another fold.js command wrote it): left as it is`);
}
// Start a run: its record first (no group yet, so nothing can count it as ended), then the job, detached,
// then the record again with the job's process group. The job finds its id and deadline in the record.
function begin(name, out, first) {
  const id = require("crypto").randomBytes(8).toString("hex"), deadline = Date.now() + LIFE[name];
  remove(`draw/${name}.done`);
  if (!swap(`draw/${name}.run`, `${id} ${deadline} -\n`)) process.exit(2);
  if (first && !write(out, first(id))) process.exit(2);
  const pid = background(out, id);
  if (!swap(`draw/${name}.run`, `${id} ${deadline} ${pid}\n`)) process.exit(2);
  return id;
}
// A log as text: "" when it doesn't exist yet, null when it can't be trusted (a link, outside).
const logText = (f) => (!within(f) ? null : fs.existsSync(f) ? read(f) : "");
const bg = process.env.FOLD_BG === "1";
const THIS_RUN = process.env.FOLD_RUN || "";
// Run this same command again, detached, as the given run, its output to a log.
function background(out, run) {
  if (!within(out)) { refuse(out); process.exit(2); }
  const fd = fs.openSync(out, "a");
  const child = spawn(process.execPath, [__filename, ...argv], { detached: true, stdio: ["ignore", fd, fd], env: { ...process.env, FOLD_BG: "1", FOLD_RUN: run } });
  child.unref();
  return child.pid;
}
// A run acknowledges only while it is still the run on record, so it never speaks for another.
let acked = false;
const ack = (name, how) => { if (acked || !RUNID.test(THIS_RUN) || job(name).id !== THIS_RUN) return; acked = true; swap(`draw/${name}.done`, `${THIS_RUN} ${how}\n`); };
// Inside a run, a call to the CLI may start only while this run is still the one on record, and must end
// before its deadline (its time limit is cut to fit); otherwise no call. Outside a run: the call's own limit.
const JOB = cmd === "write" ? "writer" : cmd;
let DEADLINE = Infinity, lost = "";
function allowed(ms) {
  if (!bg) return ms;
  if (job(JOB).id !== THIS_RUN) { lost = `its record (draw/${JOB}.run) was changed or removed`; return 0; }
  const left = DEADLINE - Date.now();
  if (left < 2000) { lost = `its time ran out (${at(DEADLINE)})`; return 0; }
  return Math.min(ms, left);
}

// The CLI: one on the PATH, else npx's copy (downloaded from npm the first time), found once, so a
// push then takes about 0.5 s, not 3. Each lookup has a time limit.
// At its time limit any call is killed outright (SIGKILL): a CLI that ignores a request to stop can't run on.
let cli = ["npx", "-y", "spacesheep@latest"];
for (const find of ["command -v spacesheep", "npx -y -p spacesheep@latest -c 'command -v spacesheep'"]) {
  try {
    const bin = execSync(find, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 120000, killSignal: "SIGKILL" }).trim();
    if (bin) { cli = [bin]; break; }
  } catch {}
}
// Every deploy names this skill, so the space counts as made with it on the skill's page (the first note per space
// counts; a CLI or server without the field publishes as before).
const MADE_WITH = ["--skill", "@spacesheep/design"];
const run = (args, opts = {}) => execFileSync(cli[0], [...cli.slice(1), ...args], { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 60000, killSignal: "SIGKILL", ...opts });
const runAsync = (args) => new Promise((ok) => {
  const t = allowed(90000);
  if (!t) return ok({ e: new Error(lost), out: `not called: ${lost}` });
  execFile(cli[0], [...cli.slice(1), ...args], { timeout: t, killSignal: "SIGKILL", maxBuffer: 64 << 20 }, (e, out, err) => ok({ e, out: String(out || ""), err: String(err || "") }));
});
const why = (e) => String(e.stderr || e.message).trim().split("\n").slice(-3).join(" ").slice(0, 300);
// The same for a runAsync answer, and start's status line from one.
const tail = (r) => (r.err.trim() || String(r.e.message)).split("\n").slice(-3).join(" ").slice(0, 300);
const statusSaid = (r, words) => { if (r.e) console.error(`status refused: ${tail(r)}`); else { card("up"); console.log(`status: ${words}`); } };

// The one space: from start on, its id is in draw/space, checked as a UUID every time it's read.
let space = (read("draw/space") || "").trim();
if (cmd !== "start" && !UUID.test(space)) { console.error(`${cmd}: no space yet (draw/space holds no id); run start first, in this folder`); process.exit(2); }

// The work card on open tabs: a status puts it up, and a save or an empty status takes it down. draw/card keeps
// which came last, across commands, so `stop` knows whether a card is still up.
const card = (state) => swap("draw/card", state);
// Images (work/assets/): a live push sends the page alone, so an image shows only once a save has carried it
// to the space. draw/assets.saved lists those (name and size), from the last save that landed or a read; any
// other assets/ image (not made yet, or changed since) is pushed as an empty one holding its place
// (data-ss-held names the file), never a broken one.
// Every page, style and script in work/ as text: what names an image.
function pagesText() {
  const out = [], walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory() && e.name !== "assets") walk(p); else if (e.isFile() && /\.(html?|css|js|svg)$/i.test(e.name)) out.push(fs.readFileSync(p, "utf8")); } };
  if (within("work") && fs.existsSync("work")) walk("work");
  return out.join("\n");
}
function assetList() {
  const d = "work/assets";
  if (!within(d) || !fs.existsSync(d) || !fs.lstatSync(d).isDirectory()) return "";
  return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => `${e.name} ${fs.statSync(`${d}/${e.name}`).size}\n`).sort().join("");
}
// A space too big to read whole (its images): the CLI refuses, listing the space's files. Then every file is read
// from one version, the newest when this starts, by its path (get_file, which also gives an image's bytes), into
// work/. A file over the 1 MB an answer holds can't be read: one already here is kept as it is, and one that isn't
// is named. Each over 1 MB goes in draw/assets.required, and a save refuses while one isn't here, since a save
// without it would take it out of the space; the version read goes in draw/base, for the next save to build on.
// The answer's words, or null when the refusal wasn't that one.
const TOO_BIG = /too much to return at once|over the 1 MB an answer holds/;
function fileOf(file, version) {
  let bytes = null, text = "", offset = null;
  for (let calls = 0; calls < 200; calls++) {
    const t = allowed(30000);
    if (!t) return { why: lost };
    let j;
    try { j = JSON.parse(run(["call", "get_file", "-"], { input: JSON.stringify({ space_id: space, file, version, ...(offset === null ? {} : { offset }) }), timeout: t, maxBuffer: 64 << 20 })); }
    catch (e) { const w = why(e); return TOO_BIG.test(`${e.stdout || ""} ${w}`) ? { big: true } : { why: w }; }
    const f = (j && j.file) || {};
    if (typeof f.data === "string") bytes = Buffer.from(f.data, "base64");
    else if (typeof f.content === "string") text += f.content;
    else return { why: `${file} came back with nothing in it` };
    const next = Number(j.next_offset) || 0;
    if (bytes || next <= (offset || 0)) return { bytes: bytes || Buffer.from(text, "utf8") };
    offset = next;
  }
  return { why: `${file} didn't end` };
}
function readPages(said) {
  if (!TOO_BIG.test(said)) return null;
  const t = allowed(30000);
  if (!t) return null;
  // Every page of the list, each of the same version: the first answer's.
  let version = null, after = "";
  const files = [];
  for (let pages = 0; pages < 50; pages++) {
    let listed;
    try { listed = JSON.parse(run(["call", "list_files", "-"], { input: JSON.stringify({ space_id: space, limit: 200, ...(version ? { version } : {}), ...(after ? { after } : {}) }), timeout: t })); } catch { return null; }
    const v = listed && listed.version && listed.version.id;
    if (!v || (version && v !== version)) return null;
    version = v;
    files.push(...((listed.files || []).map((f) => f.path).filter(Boolean)));
    after = (listed.page && listed.page.next) || "";
    if (!after) break;
  }
  if (!version || after || !files.length || files.some((f) => !within(`work/${f}`))) return null;
  const read = [], kept = [], missing = [];
  for (const f of files) {
    const got = fileOf(f, version);
    if (got.bytes) { mkdir(path.dirname(`work/${f}`)); fs.writeFileSync(`work/${f}`, got.bytes); read.push(f); }
    else if (got.big && fs.existsSync(`work/${f}`)) kept.push(f);
    else if (got.big) missing.push(f);
    else { console.error(`read: ${f} couldn't be read from version ${version}: ${got.why}`); process.exit(1); }
  }
  // What a save must carry (each file over 1 MB the space holds) and what it builds on (this version).
  write("draw/assets.required", [...kept, ...missing].map((f) => `${f}\n`).join(""));
  write("draw/base", `${version}\n`);
  write("draw/assets.saved", assetList());
  const out = [`read version ${version} file by file (the space is too big to read whole): ${read.length} read${kept.length ? `; kept as they are here, each over the 1 MB a read gives: ${kept.join(", ")}` : ""}`];
  if (missing.length) out.push(`missing here: ${missing.join(", ")}: each is over the 1 MB a read gives and isn't in this folder, so a save would take ${missing.length === 1 ? "it" : "them"} out of the space; saves are refused here (the folder that made ${missing.length === 1 ? "it" : "them"} has ${missing.length === 1 ? "it" : "them"})`);
  return out.join("\n") + "\n";
}
// A whole read: every file the space holds is here now.
const readWhole = () => { remove("draw/assets.required"); remove("draw/base"); write("draw/assets.saved", assetList()); };
const EMPTY_PICTURE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
function held(html) {
  const saved = new Set((read("draw/assets.saved") || "").split("\n").filter(Boolean)), now = new Set(assetList().split("\n").filter(Boolean));
  return html.replace(/\bsrc="assets\/([^"\/]+)"/g, (all, name) => {
    const line = [...now].find((l) => l.slice(0, l.lastIndexOf(" ")) === name);
    return !line || !saved.has(line) ? `src="${EMPTY_PICTURE}" data-ss-held="assets/${name}"` : all;
  });
}
// The page goes through stdin, as JSON to the push_live tool: no argument limit (Linux refuses one over 128 KB).
// So does an empty status, which takes the work card down: the CLI's --status wants words.
function push(flag, value) {
  const html = flag === "--html", json = html || !value;
  const what = html ? `pushed the page (${value.length} bytes)` : value ? `pushed the status: ${value}` : "took the work card down (an empty status)";
  const t = allowed(20000);
  if (!t) { log(`${html ? "page" : "status"} not pushed: ${lost}`); return false; }
  try {
    run(json ? ["call", "push_live", "-"] : ["live", "push", "--space", space, flag, value],
      { input: json ? JSON.stringify(html ? { space, html: held(value) } : { space, status: "" }) : "", stdio: ["pipe", "ignore", "pipe"], timeout: t });
    log(what);
    if (!html) card(value ? "up" : "down");
    return true;
  } catch (e) {
    // A tab behind another one doesn't answer in time, so the platform says no tab confirmed the push
    // within 2 s. It was sent all the same: not a refusal, so the build and its saves carry on.
    if (/no tab confirmed/i.test(`${e.stderr || ""} ${e.message}`)) {
      log(`${what}, but no tab confirmed it (a tab behind another can't): carrying on`);
      if (!html) card(value ? "up" : "down");
      return true;
    }
    log(`${html ? "page" : "status"} push refused: ${why(e)}`);
    return false;
  }
}
// A save, with everything the CLI says about it (its lines on stderr too: what landed, what merged).
// A deploy still running at its time limit is stopped, and the space's history says what happened: a
// version with this save's message, newer than the space's newest version before the deploy and with
// the page this save sent, means it landed and only the answer was late, so it counts as saved. No clock:
// an earlier version with the same message is never this save's, and nor is another writer's version
// with the same message and a different page. A deploy the CLI calls failed gets the same check, unless
// it was refused on purpose ("Nothing was published"): that save made no version, whatever came after.
// A save that ends any other way without a word says how it ended.
const SAVE_MS = Number(process.env.FOLD_SAVE_MS) || 60000; // a test's shorter limit; 60 s otherwise
const REFUSED = /Nothing was (?:published|deployed)[^.]*\./;
// A save that lands carries every image in work/assets/ as it was when the save started. A save without an image
// the space holds takes it out of the space, so while one a read couldn't bring (draw/assets.required) isn't here, none is made.
function deploy(message) {
  const missing = (read("draw/assets.required") || "").split("\n").filter(Boolean).filter((f) => !(within(`work/${f}`) && fs.existsSync(`work/${f}`)));
  if (missing.length) return { ok: false, lines: [`✗ the space holds ${missing.length === 1 ? "a file" : "files"} this folder lacks (${missing.join(", ")}), over the 1 MB a read gives: a save without ${missing.length === 1 ? "it" : "them"} would take ${missing.length === 1 ? "it" : "them"} out of the space. Nothing was published. Work in the folder that made ${missing.length === 1 ? "it" : "them"}, or ask the person before dropping ${missing.length === 1 ? "it" : "them"}.`] };
  // An image the page uses that isn't here: the save would take it out of the space (or never put it there).
  let text = pagesText();
  for (let last = null; last !== text; ) { last = text; text = text.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ""); } // until none is left
  const uses = text.matchAll(/(?:\b(?:src|href|poster)\s*=\s*["']?|url\(\s*["']?)(assets\/[A-Za-z0-9._-]+)/g);
  const gone = [...new Set([...uses].map((m) => m[1]))].filter((f) => !(within(`work/${f}`) && fs.existsSync(`work/${f}`)));
  if (gone.length) return { ok: false, lines: [`the page uses ${gone.join(", ")}, not in work/assets/: add ${gone.length === 1 ? "it" : "each"} with fold.js image, or take out what uses ${gone.length === 1 ? "it" : "them"}, then save again`] };
  const sent = assetList(), r = deployOnce(message);
  if (r.ok) { write("draw/assets.saved", sent); remove("draw/base"); }
  return r;
}
function deployOnce(message) {
  if (!work()) return { ok: false, lines: ["work/ holds a link"] };
  const before = history(1);
  const t = allowed(SAVE_MS);
  if (!t) return { ok: false, lines: [`not called: ${lost}`] };
  let page = null;
  try { page = fs.readFileSync("work/index.html"); } catch {}
  // After a read file by file, the CLI doesn't know the version work/ came from: the read names it.
  const base = (read("draw/base") || "").trim(), on = /^[0-9a-f]{6,64}$/.test(base) ? ["--base", base] : [];
  const r = spawnSync(cli[0], [...cli.slice(1), "deploy", "work", "--space", space, "-m", message, ...on, ...MADE_WITH], { encoding: "utf8", timeout: t, killSignal: "SIGKILL" });
  const said = `${r.stdout || ""}\n${r.stderr || ""}`.split("\n").map((l) => l.trim()).filter(Boolean).filter((l) => !/^spacesheep /.test(l));
  if (r.error && r.error.code === "ETIMEDOUT") {
    const s = `${Math.round(t / 1000)} s`, v = landed(message, before, page);
    if (v.version) return { ok: true, lines: [`Saved as version ${v.version}. The server answered late: fold.js stopped the CLI at ${s}, after the version was made.`] };
    return { ok: false, lines: [`no answer from the server in ${s}, and ${v.why || `the space has no version "${message}" newer than its newest before this save`}; save again: if it landed after all, that save makes no second version`] };
  }
  if (r.status !== 0 && !said.filter((l) => !/^[↑=]/.test(l)).length) said.unshift(`the CLI ended (${r.error ? why(r.error) : r.signal || `exit ${r.status}`}) without saying why`);
  // A deploy the CLI calls failed can still have made its version (its answer cut off by a restart): the
  // same check as above, so a save that landed is a save, and only one that didn't keeps the CLI's words.
  if (r.status !== 0 && !REFUSED.test(said.filter((l) => !/^[↑=]/.test(l)).join(" "))) {
    const v = landed(message, before, page);
    if (v.version) return { ok: true, lines: [`Saved as version ${v.version}. The version was made, though the CLI didn't get the server's usual answer.`] };
  }
  return { ok: r.status === 0, lines: said.slice(0, 8) };
}
// The space's history, newest first (at most n versions), or why it can't be read.
function history(n) {
  const t = allowed(15000);
  if (!t) return { why: lost };
  try { const j = JSON.parse(run(["versions", "list", "--space-id", space, "--limit", String(n), "--json"], { timeout: t })); return { all: j.versions || [], more: !!(j.page && j.page.next) }; }
  catch (e) { return { why: why(e) }; }
}
// This save's version, if the space has one: its message, above the version that was newest before the
// deploy, with this save's page (work/index.html as the deploy started) byte for byte. Its number when the
// whole history came in one page, else its id.
function landed(message, before, page) {
  if (before.why) return { why: `the space's history couldn't be read before the save (${before.why})` };
  if (!page) return { why: "work/index.html couldn't be read before the save" };
  const after = history(200);
  if (after.why) return { why: `the space's history can't be read (${after.why})` };
  const was = before.all[0], top = was ? after.all.findIndex((v) => v.id === was.id) : after.all.length;
  if (top < 0) return { why: `the space's newest version before this save (${was.id}) isn't among its newest ${after.all.length}` };
  let named = 0;
  for (const [i, v] of after.all.slice(0, top).entries()) {
    if ((v.label || "").trim() !== message.trim()) continue;
    named++;
    const p = pageOf(v.id);
    if (p.why) return { why: p.why };
    if (p.bytes.equals(page)) return { version: after.more ? v.id : String(after.all.length - i) };
  }
  return named ? { why: `the space has a version "${message}" newer than its newest before this save, but not with the page this save sent` } : {};
}
// A version's page (its index.html) byte for byte, or why it can't be had.
function pageOf(id) {
  const t = allowed(15000);
  if (!t) return { why: lost };
  try {
    const j = JSON.parse(run(["call", "get_file", "-"], { input: JSON.stringify({ space_id: space, file: "index.html", version: id }), timeout: t }));
    const f = (j && j.file) || {};
    const bytes = typeof f.data === "string" ? Buffer.from(f.data, "base64") : typeof f.content === "string" ? Buffer.from(f.content, "utf8") : null;
    if (!bytes || Number(j.next_offset) > 0) return { why: `version ${id}'s page couldn't be read whole` };
    return { bytes };
  } catch (e) { return { why: `version ${id}'s page couldn't be read (${why(e)})` }; }
}
// The last line of a save that made no version. A refusal on purpose says "Nothing was published" (the
// platform) or "Nothing was deployed" (the CLI): its words are kept up to there, and its advice is dropped.
const STOP = "Publish no other way (no create_version, deploy or upload): that skips the pictures and the layout check. Tell the person in one line why, and stop";
function unsaved(d) {
  const text = d.lines.filter((l) => !/^[↑=]/.test(l)).join(" ");
  const m = text.match(REFUSED);
  if (!m) return `save failed: ${text.slice(0, 300)}`;
  const words = text.slice(0, m.index + m[0].length);
  return `save refused: ${words.slice(words.lastIndexOf("✗") + 1).trim().slice(-400)} ${STOP}`;
}
// A new space's first version: the title, the starter's chat meta, and one line. It is one
// of the pages isBlank knows, so `start <link>` on it later puts the starter in work/, as for any blank page.
// The starter, base.html beside this script: read when a command needs it.
const baseHtml = () => fs.readFileSync(path.join(__dirname, "base.html"), "utf8");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const firstPage = (title, base) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${(base.match(/<meta name="ss-chat"[^>]*>/g) || []).join("\n")}
<style>body { margin: 0; padding: 32px 20px; font: 18px/1.5 system-ui, sans-serif; }</style>
</head>
<body>
<p>${esc(title)} is being drawn. It fills in here in a moment.</p>
</body>
</html>
`;
// Spacesheep's page for a new space (sheep.new, or a space made with no page): its starterHtml, as it is stored.
const platformBlank = (title) => `<!doctype html>
<html lang="en" data-ss-id="root">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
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
// A blank page gets the starter; anything else is a design, and start never puts the starter over it. Blank is
// one of the pages known to be empty, whatever their title: an empty file, Spacesheep's new page, and this
// skill's first version from start --new. Nothing else, however empty it looks: if the platform changes its new
// page by a character, start reads it as a design and the starter is laid by hand, and nothing is lost.
const knownPage = (make) => new RegExp(`^${make("\u0000").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").split("\u0000").join("[^<]*")}$`);
// A live link's page (another skill, or the MCP's live_link, made the space first): "Spacesheep is working on it"
// until the first version. It is blank only while it is that page as made, tag by tag: in <main data-ss-work> its
// own lines, the sky with its clouds and the sheep, and the empty status lines; after main only its own script.
// Anything else (a section, a drawing, an image, a line of text) is a design written into it, and start revises it.
const LIVE_LINK_OWN = /^<(h1|p)\b[^>]*\bdata-ss-id="(working|what|desc|note)"[^>]*>$/;
// The placeholder's other tags, all empty: the sky's divs and clouds, the status line, the steps list and its pill.
const LIVE_LINK_TAG = /^<\/?(div|i|span|p|details|summary|ol)(\s+(class="ll-[\w -]*"|aria-[a-z]+="[^"<>]*"|role="status"|hidden))*\s*>$/;
// The sheep: one svg of paths, polygons and rects, in its own div.
const SHEEP_TAG = /^<\/?(svg|path|polygon|rect)\b[^<>]*>$/;
const SHEEP_OPEN = '<div class="ll-sheep"><svg', SHEEP_CLOSE = "</svg></div>";
const WORK_SCRIPT = '<script>(function(){\nvar main=document.querySelector("[data-ss-work]");';
function isLiveLinkPage(page) {
  if (!/<meta name="description" content="Spacesheep is working on it\b/.test(page)) return false;
  const open = "<body>\n<main data-ss-work>\n", close = "</main>\n";
  const start = page.indexOf(open), end = page.lastIndexOf(close);
  if (start < 0 || end < start) return false;
  // After main: the page's own script, then the end of the page.
  const after = page.slice(end + close.length);
  const scriptEnd = after.indexOf("</script>");
  if (!after.startsWith(WORK_SCRIPT) || scriptEnd < 0 || after.slice(scriptEnd).trim() !== "</script>\n</body>\n</html>".trim()) return false;
  let main = page.slice(start + open.length, end);
  // The sheep, cut out whole once it is only the sheep's own shapes.
  const s0 = main.indexOf(SHEEP_OPEN), s1 = main.indexOf(SHEEP_CLOSE, s0);
  if (s0 < 0 || s1 < 0) return false;
  const sheep = main.slice(s0 + '<div class="ll-sheep">'.length, s1 + "</svg>".length).split(/(<[^>]*>)/).filter((t) => t.trim());
  if (!sheep.every((t) => SHEEP_TAG.test(t))) return false;
  main = main.slice(0, s0) + main.slice(s1 + SHEEP_CLOSE.length);
  const own = new Map();
  const tokens = main.split(/(<[^>]*>)/).filter((t) => t.trim());
  for (let i = 0; i < tokens.length; i++) {
    const line = tokens[i].match(LIVE_LINK_OWN);
    if (line) {
      // Its own line: the tag, plain text, its close.
      if (tokens[i + 2] !== `</${line[1]}>` || tokens[i + 1].includes("<")) return false;
      own.set(line[2], tokens[i + 1]);
      i += 2;
    } else if (!LIVE_LINK_TAG.test(tokens[i]) && tokens[i].trim() !== "▾") return false;
  }
  return own.get("working") === "Spacesheep is working on it" && own.has("note");
}
function isBlank(h) {
  const page = (h || "").replace(/\r\n/g, "\n").trim();
  if (!page) return true;
  if (isLiveLinkPage(page)) return true;
  const base = baseHtml();
  // Before v1.2.22 the first version also carried <meta name="ss-workspace" content="design"> after the chat meta.
  const older = (t) => firstPage(t, base).replace(/(<meta name="ss-chat"[^>]*>)/, '$1\n<meta name="ss-workspace" content="design">');
  return [platformBlank, (t) => firstPage(t, base), older].some((make) => knownPage(make).test(page));
}
// The starter with the space's own title: a design never renames the space unasked (`title` does, on the person's pick).
const titled = (base, title) => base.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
// The starter with no directions: the canvas and its frame, pushed the moment a blank page is known, before any design.
const emptyCanvas = (base) => base.replace(/^<section class="direction"[\s\S]*?^<\/section>\n*/gm, "").replace(/^<aside class="about[\s\S]*?^<\/aside>\n*/gm, "");
// One space per folder: start never points a folder at a second space.
// The folder's space, kept in draw/space: false (and said why) when the folder is another space's or can't be written.
function keep(id) {
  const had = (read("draw/space") || "").trim();
  if (had && had !== id) { console.error(`start: this folder is for space ${had}; use another folder for ${id}`); return false; }
  return write("draw/space", id);
}

const good = {};
// Text a person would see: no styles, scripts, templates, comments or tags.
const shownChars = (h) => h.replace(/<(style|script|template)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/<[^>]*>/g, " ").replace(/&[#\w]+;/g, "x").replace(/\s+/g, " ").trim().length;
function fold() {
  const frame = read("draw/frame.html");
  if (!frame) return null;
  const statuses = [], drawn = [];
  let waiting = false;
  const html = frame.replace(/<!-- part:([a-z0-9-]+) -->([\s\S]*?)<!-- \/part:\1 -->/g, (m, slug, inner) => {
    const dir = `draw/${slug}`;
    const names = files(dir);
    let status = "";
    if (names.length) {
      const times = names.map((f) => fs.lstatSync(`${dir}/${f}`).mtimeMs);
      const fresh = times.some((t) => Date.now() - t < 300);
      const parts = names.map((f) => read(`${dir}/${f}`) || "");
      if (!fresh) good[slug] = parts.join("\n"); else waiting = true;
      status = ((parts[parts.length - 1].match(/^\s*<!-- status: (.*?) -->/) || [])[1] || "").trim();
      // For the agent cursors: the part written last, its first block and its status line.
      const last = times.indexOf(Math.max(...times));
      drawn.push({ slug, at: times[last], block: (parts[last].match(/data-ss-id="([A-Za-z0-9_-]{1,80})"/) || [])[1] || "",
        status: ((parts[last].match(/^\s*<!-- status: (.*?) -->/) || [])[1] || "").trim() });
    }
    if (status) statuses.push(status);
    const g = good[slug];
    return `<!-- part:${slug} -->${g === undefined ? inner : shownChars(g) >= 40 ? g : g + inner}<!-- /part:${slug} -->`;
  });
  const dirs = [...frame.matchAll(/data-ss-id="direction-([a-z0-9-]+)"/g)].map((m) => m[1]);
  // The groups' boxes, as the frames stand in the frame: so a fold never takes them off the page.
  return { html: roundKit(aboutKit(grouped(coded(html)))), status: statuses.join(" · ").slice(0, 200), waiting, drawn, dirs };
}
// Agent cursors, sent to the space's agent door (POST /api/space/<id>/agents): one per helper drawing now, at the
// top-left of the first block of the part it wrote last, saying that part's status line. A helper's parts are its
// direction's and those named after it (night-watch-about, night-watch-phone: the longest direction slug they start
// with, so a direction called night keeps out of night-watch's). One that wrote nothing for 2 minutes
// leaves. Each is named before its status line's colon and says the rest (Night Watch: prices: Night Watch, prices),
// which the canvas shows as one pill, the name first.
const DOOR_IDLE = 120 * 1000, DOOR_EVERY = 15 * 1000;
function cursorsOf(drawn, dirs = [], now = Date.now()) {
  const slugs = drawn.map((d) => d.slug), helpers = new Map();
  for (const d of drawn) {
    const of = (list) => list.filter((s) => d.slug === s || d.slug.startsWith(`${s}-`));
    const own = of(dirs).sort((a, b) => b.length - a.length)[0] || of(slugs).sort((a, b) => a.length - b.length)[0];
    if (!helpers.has(own) || helpers.get(own).at < d.at) helpers.set(own, d);
  }
  const out = [];
  for (const [own, d] of helpers) {
    if (now - d.at > DOOR_IDLE) continue;
    const named = d.status.indexOf(": "), words = named > 0 ? d.status.slice(named + 2).trim() : d.status;
    const name = (named > 0 ? d.status.slice(0, named) : own.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase())).slice(0, 24);
    const c = { id: own.slice(0, 24).replace(/-+$/, ""), name, cur: { a: d.block || `direction-${own}`, x: 0, y: 0 } };
    c.say = words ? { text: words, id: "status", done: false } : null; // null clears the line the canvas shows
    out.push(c);
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}
// The CLI's own key and app (env first, then its login file), as `spacesheep` itself finds them; none: no cursors.
// SPACESHEEP_BETA=1 sends the beta cookie (ss_beta=1), so the app's beta build takes the cursors.
function doorKey() {
  const dir = process.env.SPACESHEEP_CONFIG_DIR || path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "spacesheep");
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8")); } catch {}
  const key = String(process.env.SPACESHEEP_KEY || cfg.key || "").replace(/^\s*(["'`]?)(.*?)\1\s*$/, "$2");
  const app = (process.env.SPACESHEEP_APP_ORIGIN || cfg.appOrigin || "https://spacesheep.dev").replace(/\/$/, "");
  return key ? { key, app, beta: process.env.SPACESHEEP_BETA === "1" } : null;
}
// One batch, in a child node (this loop never yields to fetch), with the key in its environment, never its arguments.
// It says only the HTTP status (0 for a transport error): nothing the server or the network says reaches the log.
const DOOR_SEND = `let b="";process.stdin.on("data",(c)=>b+=c).on("end",async()=>{const{url,body}=JSON.parse(b);
try{const r=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+process.env.SS_DOOR_KEY,"Content-Type":"application/json",...(process.env.SS_DOOR_BETA?{Cookie:"ss_beta=1"}:{})},body,signal:AbortSignal.timeout(4000)});
console.log(String(r.status))}catch(e){console.log("0 transport error")}});`;
function doorSend(door, space, agents) {
  const t = Math.min(allowed(6000), 6000);
  if (!t) return { status: 0, said: lost };
  const r = spawnSync(process.execPath, ["-e", DOOR_SEND], { input: JSON.stringify({ url: `${door.app}/api/space/${space}/agents`, body: JSON.stringify({ agents }) }),
    env: { ...process.env, SS_DOOR_KEY: door.key, SS_DOOR_BETA: door.beta ? "1" : "" }, encoding: "utf8", timeout: t, killSignal: "SIGKILL" });
  const said = (r.stdout || "").trim() || `no answer (${r.error ? why(r.error) : r.signal || `exit ${r.status}`})`;
  return { status: Number(said.split(" ")[0]) || 0, said };
}
// Fold once here, when no writer is running (after stop, or after its idle limit), so no edit is left out.
// Never over an edit made in work/index.html since fold.js last wrote it: that is refused, and nothing is saved.
function foldOnce(what) {
  let page = fold();
  for (let i = 0; page && page.waiting && i < 10; i++) { sleep(400); page = fold(); } // a part still being written
  const now = read("work/index.html");
  if (!page || page.html === now) return {};
  if (now !== null && here("draw/work.sha") && !isOurs(now))
    return { refused: "work/index.html was changed after fold.js last wrote it, and folding draw/ (the frame and its parts) over it would undo that change. Make the change in draw/frame.html, or in the part it belongs to (draw/<slug>/NN.html), then save again" };
  if (!setWork(page.html)) return {};
  return { line: push("--html", page.html) ? `${what}: folded and pushed the last edits` : `${what}: folded the last edits; the push was refused (draw/fold.log)` };
}
// A revision starts from the page as the space has it. The last build's frame and parts are put aside, in
// draw/_old/<time>/ (moved, not deleted), so no fold puts them back over the page just read, and a later
// write takes its frame from that page. Only what fold() reads is moved: the frame, and for each part marker
// its folder of parts (draw/<slug>/). fold.js's own files (draw/space, draw/card, draw/stop, the logs…) are
// never a folder, and "_old" can't be a slug, so a part named "space" or "old" moves only its parts.
function retire() {
  const frame = read("draw/frame.html");
  if (frame === null) return "";
  const slugs = new Set([...`${frame}${read("work/index.html") || ""}`.matchAll(/<!-- part:([a-z0-9-]+) -->/g)].map((m) => m[1]));
  const is = (f, folder) => { if (!within(f)) return false; try { const st = fs.lstatSync(f); return folder ? st.isDirectory() : st.isFile(); } catch { return false; } };
  const to = `draw/_old/${new Date().toISOString().replace(/[:.]/g, "-")}`;
  mkdir(to);
  const moved = [];
  for (const [f, folder] of [["draw/frame.html", false], ...[...slugs].map((d) => [`draw/${d}`, true])]) {
    if (!is(f, folder)) continue;
    fs.renameSync(f, `${to}/${path.basename(f)}`);
    moved.push(f.slice(5));
  }
  log(`a revision: the last build (${moved.join(", ")}) put aside in ${to}`);
  return `the last build's frame and parts are put aside in ${to}: edit work/index.html, and a save sends it as it is`;
}
// A direction card's ⋯ menu, for a name as it is written in the section's data-ss-label: Use this ("Use <name>"),
// Another round ("Another round of <name>: 3 more below it") and Design review ("Design review of <name>": a review of that frame
// against the design laws, references/laws.md), each said in the chat as the person.
function cardMenu(n) {
  return `<div class="card-menu no-print" data-ss-canvas="label"><button type="button" class="menu-open" aria-haspopup="menu" aria-expanded="false" aria-label="Menu for ${n}">⋯</button>` +
  `<div class="menu" role="menu" hidden><button type="button" class="use-this" role="menuitem" data-ss-say="Use ${n}" title="Use ${n}"><span class="use">Use this</span><span class="chosen">✓ Chosen</span></button>` +
  `<button type="button" class="round" role="menuitem" data-ss-say="Another round of ${n}: 3 more below it" title="Another round of ${n}: 3 more below it">Another round</button>` +
  `<button type="button" class="review" role="menuitem" data-ss-say="Design review of ${n}" title="Design review of ${n}">Design review</button></div></div>`;
}
// The starter's placeholders keep its names (part:first, part:second, part:third) until fold.js renames each
// with the slug of the section holding it, and its heading with that section's name; each section's menu (or an
// older page's "Use this design" pill) says its name. So step 2's Edits stop at the sections' opening tags and
// never reach a placeholder or a menu. Not while a writer owns work/index.html.
function nameParts() {
  const page = read("work/index.html");
  if (!page || job("writer").state === "open") return;
  const renamed = new Map();
  let named = page.replace(/(<section\b[^>]*data-ss-id="direction-([a-z0-9-]+)"[^>]*>)([\s\S]*?)(?=<\/section>)/g, (m, open, slug, body) =>
    open + body.replace(/<div class="card-menu[^"]*" data-ss-canvas="label">[\s\S]*?<\/div><\/div>|<button type="button" class="use-this[^"]*"[^>]*>/, (b) => {
      const l = open.match(/data-ss-label="([^"]*)"/);
      return !l ? b : b.startsWith("<div") ? cardMenu(l[1]) : b.replace(/ data-ss-say="[^"]*"/, () => ` data-ss-say="Use ${l[1]}"`).replace(/ title="[^"]*"/, () => ` title="Use ${l[1]}"`);
    }).replace(/<!-- part:(first|second|third) -->([\s\S]*?)<!-- \/part:\1 -->/, (p, old, inner) => old === slug ? p : (renamed.set(old, { slug, label: (open.match(/data-ss-label="([^"]*)"/) || [])[1] || slug }), `<!-- part:${slug} -->${inner
      .replace(`data-ss-id="${old}-drawing"`, `data-ss-id="${slug}-drawing"`)
      .replace(/<h2>[^<]*<\/h2>/, (h) => { const l = open.match(/data-ss-label="([^"]*)"/); return l ? `<h2>${l[1]}</h2>` : h; })}<!-- /part:${slug} -->`)));
  // The starter's about blocks follow their directions' new slugs and names, then stand where their directions are.
  named = placeAbout(eachAbout(named, (block, old) => {
    const to = renamed.get(old);
    if (!to || !block.includes(`<!-- part:${old}-about -->`)) return block;
    return block.replace(`data-about-of="${old}"`, `data-about-of="${to.slug}"`).replace(`data-ss-id="${old}-about"`, `data-ss-id="${to.slug}-about"`)
      .replace(new RegExp(`<!-- (/?)part:${old}-about -->`, "g"), `<!-- $1part:${to.slug}-about -->`)
      .replace(`data-ss-id="${old}-about-drawing"`, `data-ss-id="${to.slug}-about-drawing"`).replace(/What .*? is for and how to try it/, () => `What ${to.label} is for and how to try it`);
  }));
  // Then the groups' boxes, round their frames as they now stand.
  named = roundKit(aboutKit(grouped(coded(named))));
  if (named !== page) rework(named);
}
// A new build drawn straight into work/index.html, not as parts: no part marker is left, so no part's status
// reached the person. "A, B and C are up", or "" when it was drawn as parts.
function drawnInOneGo(page) {
  if (!here("draw/starter") || !page || /<!-- part:[a-z0-9-]+ -->/.test(page)) return "";
  const names = [...page.matchAll(/<section\b[^>]*data-ss-id="direction-[a-z0-9-]+"[^>]*>/g)]
    .map((m) => ((m[0].match(/data-ss-label="([^"]*)"/) || [])[1] || "").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")).filter(Boolean);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)} are up` : names.length ? `${names[0]} is up` : "";
}
// Why the writer stopped, when it stopped by itself (no change for 5 minutes, refused pushes, 30 minutes).
function idle() {
  const j = job("writer");
  if (j.state !== "done" || j.how === "stop" || !here("draw/frame.html")) return "";
  return `the writer stopped: ${j.how}; \`fold.js write\` starts it again`;
}

// Said when the starter is in work/, just before the agent draws: how each direction reaches the person.
const NEXT = 'next: Edit the directions\' tokens and each section\'s opening tag (slug, name, line) in work/index.html, one Edit each, and leave every <!-- part:… --> placeholder as it is (fold.js names it after its section). Then fold.js push, fold.js save "Frame" "Drawing three directions", fold.js write, and each direction as draw/<slug>/01.html, 02.html…, its first line its status. A direction drawn in work/index.html shows no status.';
// Each command that starts a run or reads one first sets up an older folder's missing records, when that's safe.
if (!bg && !NEW && ["start", "read", "kit", "save", "write", "wait", "stop"].includes(cmd)) adopt();
// A new space opens in the person's own browser at once, so they watch it fill in as the build goes (as an
// artifact opens). Only on the machine they sit at: never over SSH, in CI, on a Linux with no display, or with
// SPACESHEEP_NO_OPEN set. Detached, so a browser that is slow to come up holds nothing.
function openInBrowser(url) {
  if (!/^https:\/\/[^\s"'`$\\]+$/.test(url || "") || process.env.SPACESHEEP_NO_OPEN || process.env.CI || process.env.SSH_CONNECTION || process.env.SSH_TTY) return false;
  const how = process.platform === "darwin" ? ["open", [url]]
    : process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
    : process.env.DISPLAY || process.env.WAYLAND_DISPLAY ? ["xdg-open", [url]] : null;
  if (!how) return false;
  try { const c = spawn(how[0], how[1], { detached: true, stdio: "ignore" }); c.on("error", () => {}); c.unref(); return true; } catch { return false; }
}
if (cmd === "start") {
  // Only a folder's first start may say that no writer or save has run in it.
  // (A record already there was written by a command started since: it's left as it is.)
  if (NEW) for (const name of ["writer", "save"]) if (claim(`draw/${name}.run`, "none\n") === null) process.exit(2);
  if (argv[1] === "--new") {
    if ((read("draw/space") || "").trim()) { console.error("start: this folder already has a space; use another folder for a new one"); process.exit(2); }
    mkdir("work");
    const base = baseHtml(), title = plain("title", argv[2]) || "Design";
    if (!work() || !setWork(firstPage(title, base))) process.exit(2);
    const out = run(["deploy", "work", "--title", title, ...MADE_WITH, "--json"]);
    const j = JSON.parse(out.slice(out.indexOf("{")));
    space = (j.space || {}).id;
    if (!UUID.test(space || "")) { console.error("start: the new space's id isn't in the answer"); process.exit(1); }
    if (!keep(space)) process.exit(2);
    // Open as soon as the space is kept: the page the person watches is its first version, then the canvas.
    openInBrowser((j.space || {}).url);
    const page = titled(base, title);
    if (!setWork(page) || !write("draw/starter", "1\n")) process.exit(2);
    // The status goes up beside the empty canvas, not before it.
    const status = runAsync(["live", "push", "--space", space, "--status", "Reading your brief"]);
    const pushed = push("--html", emptyCanvas(page));
    (async () => {
      statusSaid(await status, "Reading your brief");
      console.log(pushed ? "pushed the empty canvas" : "the empty canvas wasn't pushed (draw/fold.log)");
      console.log(`made a new space; the starter is in work/index.html: ${(j.space || {}).url || space}\nspace: ${space}\n${NEXT}`);
      process.exit(0);
    })();
    return;
  }
  const link = plain("link", argv[1]), first = (plain("status", argv[2]) || "Reading your brief").slice(0, 200);
  if (!link) { console.error("start: give the space's link, or --new \"<title>\""); process.exit(2); }
  if (!work()) process.exit(2);
  // The empty canvas is the first thing the person sees, so nothing waits in a row before it: in a folder with no
  // space yet, the space's details and its page are read at once, the status goes up as soon as its id is known,
  // and a blank page's empty canvas the moment the read is back. A folder that has a space reads only once
  // the link is known to be that space.
  const fresh = !space, reading = fresh ? runAsync(["read", link, "-o", "work"]) : null;
  (async () => {
    // A start that ends early lets its read finish first, so nothing lands in work/ after it has said it ended.
    const fail = async (line, code) => { if (reading) await reading; if (line) console.error(line); process.exit(code); };
    const got = await runAsync(["spaces", "get", link]);
    if (got.e) return fail(`start: spaces get ${link} refused: ${tail(got)}`, 1);
    const title = ((got.out.match(/^ *title: (.*)$/m) || [])[1] || "").trim();
    space = ((got.out.match(/^ *id: (.*)$/m) || [])[1] || "").trim();
    if (!UUID.test(space)) return fail(`start: no id in the answer to spaces get ${link}`, 1);
    if (!keep(space)) return fail("", 2);
    const status = runAsync(["live", "push", "--space", space, "--status", first]);
    const r = await (reading || runAsync(["read", space, "-o", "work"]));
    const pages = r.e ? readPages(`${r.out}\n${r.err}`) : null;
    if (r.e && pages === null) { console.error(`start: read ${link} refused: ${tail(r)}`); process.exit(1); }
    if (r.e) process.stdout.write(pages); else { process.stdout.write(r.out); readWhole(); }
    ours(read("work/index.html") || "");
    const aside = retire();
    if (aside) console.log(aside);
    let pushed = null;
    if (isBlank(read("work/index.html"))) {
      const base = titled(baseHtml(), title || "Untitled");
      if (!setWork(base) || !write("draw/starter", "1\n")) process.exit(2);
      pushed = push("--html", emptyCanvas(base));
      // A new build on a page made just before (a live link, a new blank space) opens as start --new does, so the
      // person watches it fill in rather than finding a link in the chat.
      openInBrowser(((got.out.match(/^ *url: (.*)$/m) || [])[1] || "").trim() || link);
    } else remove("draw/starter"); // a revision: section 7, not a new build
    statusSaid(await status, first);
    if (pushed !== null) console.log(`${pushed ? "pushed the empty canvas" : "the empty canvas wasn't pushed (draw/fold.log)"}\nwork/index.html held no design: the starter is in its place\n${NEXT}`);
    console.log(`space: ${space}\ntitle: ${title} (the person's: keep it)`);
    process.exit(0);
  })();
  return;
}
// A new title, only when the person picked one: the space's (as lists and links show it) and the page's <title>.
if (cmd === "title") {
  const want = (plain("title", argv[1]) || "").trim().slice(0, 200);
  if (!want) { console.error('title: give the title the person picked, title "<title>"'); process.exit(2); }
  run(["spaces", "update", space, "--title", want]);
  for (const f of ["work/index.html", "draw/frame.html"]) {
    const p = read(f);
    if (p !== null && /<title>[^<]*<\/title>/.test(p) && !(f === "work/index.html" ? rework(titled(p, want)) : swap(f, titled(p, want)))) process.exit(2);
  }
  console.log(`title: ${want}; the next push or save carries it to the page`);
  process.exit(0);
}
// A revision's first word to the person: the status goes up before the read, so the page says something
// changes before anything does (a refused push is said and the read goes on).
if (cmd === "read") {
  const words = (plain("status", argv[1]) || "Reading your design").slice(0, 200);
  console.log(push("--status", words) ? `status: ${words}` : "status not pushed (draw/fold.log); reading all the same");
  if (!work()) process.exit(2);
  try { process.stdout.write(run(["read", space, "-o", "work"])); readWhole(); }
  catch (e) {
    const pages = readPages(`${e.stdout || ""}\n${e.stderr || ""}`);
    if (pages === null) { console.error(`read: refused: ${why(e)}`); process.exit(1); }
    process.stdout.write(pages);
  }
  ours(read("work/index.html") || "");
  const aside = retire();
  if (aside) console.log(aside);
  process.exit(0);
}
// The canvas's focus: <meta name="ss-canvas-focus" content="all"> shows every direction, content="direction-<slug>"
// opens that one. Spacesheep's canvas reads it at load and on every live change; a person's own pick in a tab
// holds until it changes again. `focus` sets it in work/index.html and in the writer's frame (a page without the
// meta gets it after the ss-canvas meta, else before </head>), then pushes the page, or leaves that to a running
// writer, which pushes the frame when it changes.
function withFocus(page, value) {
  const tag = `<meta name="ss-canvas-focus" content="${value}">`, at = /<meta name="ss-canvas-focus"[^>]*>/;
  if (at.test(page)) return page.replace(at, tag);
  if (/<meta name="ss-canvas"[^>]*>/.test(page)) return page.replace(/<meta name="ss-canvas"[^>]*>/, (m) => `${m}\n${tag}`);
  return /<\/head>/i.test(page) ? page.replace(/<\/head>/i, `${tag}\n</head>`) : null;
}
if (cmd === "focus") {
  const want = plain("focus", argv[1]) || "", page = read("work/index.html");
  if (page === null) { console.error("focus: no work/index.html"); process.exit(2); }
  const slugs = [...new Set([...page.matchAll(/<section\b[^>]*data-ss-id="direction-([a-z0-9-]+)"/g)].map((m) => m[1]))];
  const slug = want.replace(/^direction-/, "");
  if (want !== "all" && !slugs.includes(slug)) { console.error(`focus: give all or a direction on the page (${slugs.join(", ") || "it has none"})`); process.exit(2); }
  const value = want === "all" ? "all" : `direction-${slug}`;
  for (const f of ["work/index.html", "draw/frame.html"]) {
    const p = read(f);
    if (p === null) continue;
    const set = withFocus(p, value);
    if (set === null) { console.error(`focus: ${f} has no <head> to put the focus in`); process.exit(2); }
    if (set !== p && !(f === "work/index.html" ? rework(set) : swap(f, set))) process.exit(2);
  }
  if (job("writer").state === "open") { console.log(`focus: ${value}; the writer pushes it`); process.exit(0); }
  const ok = push("--html", read("work/index.html"));
  console.log(ok ? `focus: ${value}, pushed` : "focus set, but the push was refused: see draw/fold.log");
  process.exit(ok ? 0 : 1);
}
// Spacesheep's canvas is one block of the page, <div data-ss-canvas-area>, and only what is in it is on the canvas;
// the whole-page <meta name="ss-canvas"> is gone, so a page that still has it shows its directions as a plain page.
// Such a page loses the meta and gets the area, from its first direction (or the rounds' lines or an about block, if
// one comes first) to the end of its last, so the views, versions, lines and about blocks between them are in it, and the bar stays above it. Its
// own canvas tests (meta[name="ss-canvas"][content="on"], in its styles and scripts) become the area's. A page
// without the meta, or with the area already, comes back as it is.
function areaed(page) {
  const meta = /^[ \t]*<meta name="ss-canvas"(?=[\s>])[^>]*>[ \t]*\n?/m;
  if (!meta.test(page)) return page;
  const out = page.replace(meta, "").replace(/meta\[name="ss-canvas"\]\[content="on"\]/g, "[data-ss-canvas-area]");
  const flat = out.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, (c) => " ".repeat(c.length));
  if (/<[a-z][^>]*\sdata-ss-canvas-area(?=[\s=>])/i.test(flat)) return out;
  const opens = [...flat.matchAll(/<section\b[^>]*class="[^"]*\bdirection\b[^"]*"[^>]*>/g)];
  if (!opens.length) return out;
  const last = opens[opens.length - 1], tags = /<section\b[^>]*>|<\/section>/gi;
  let a = opens[0].index, b = -1;
  tags.lastIndex = last.index + last[0].length;
  for (let depth = 1, t; (t = tags.exec(flat)); ) if (!(depth += t[0][1] === "/" ? -1 : 1)) { b = t.index + t[0].length; break; }
  if (b < 0) return out;
  const lines = /<div\b[^>]*\sdata-round-lines(?=[\s=>])[^>]*>(?:(?!<\/?div\b)[\s\S])*<\/div>/i.exec(flat);
  if (lines) { a = Math.min(a, lines.index); b = Math.max(b, lines.index + lines[0].length); }
  for (const m of flat.matchAll(/<aside\b[^>]*\sdata-about-of="[^"]*"[^>]*>(?:(?!<aside\b)[\s\S])*?<\/aside>/g)) { a = Math.min(a, m.index); b = Math.max(b, m.index + m[0].length); }
  return out.slice(0, a) + "<div data-ss-canvas-area>\n\n" + out.slice(a, b) + "\n\n</div>" + out.slice(b);
}
// A page made before device views has a switcher that would make a view a tab, kit rules that follow the
// window, and maybe no layout check or Export: `kit` puts in the starter's switcher spans (each /* switcher: start */ … /* switcher: end */, the
// styles' in a <style>, the script's in a <script>), the script's in a <script> of its own when the page has
// none (one design, whose script was dropped), the device buttons' row (before the switcher's line, else at
// the end of the switcher, else in a nav of its own, shown only when it has buttons), and container queries
// for the kit's phone rules in the starter's own <style> (and its stat row's rule without :has), and the starter's layout check (/* check: start */ …
// /* check: end */) for the page's marked one, or in a <script> of its own on a page with none, and Export last in the
// bar's row (a bar with no row gets none) with the page's end mark. It changes work/index.html and the writer's frame,
// if there is one, and pushes nothing: the view's own Edits come next.
function kitted(page) {
  const span = /\/\* switcher: start \*\/[\s\S]*?\/\* switcher: end \*\//g;
  // A span is the styles' or the script's: the nearer opening tag before it says which.
  const kind = (text, at) => (text.lastIndexOf("<script", at) > text.lastIndexOf("<style", at) ? "script" : "style");
  const base = baseHtml(), now = {};
  for (const m of base.matchAll(span)) now[kind(base, m.index)] = m[0];
  const had = [...page.matchAll(span)].map((m) => kind(page, m.index));
  if (!had.includes("style")) return null;
  page = areaed(page);
  let out = page.replace(span, (m, at) => now[kind(page, at)]);
  // The bar's zoom figure is gone: the canvas area draws its own zoom.
  out = out.replace(/[ \t]*<output class="frame-zoom"[^>]*>[^<]*<\/output>\n?/, "");
  // What kit adds at the page's end goes before its end mark (<!-- design: end -->), else before </body>.
  const atEnd = (add) => { const end = out.lastIndexOf("<!-- design: end -->"), body = end >= 0 ? end : out.lastIndexOf("</body>"); out = body >= 0 ? out.slice(0, body) + add + out.slice(body) : out + "\n" + add; };
  if (!had.includes("script")) atEnd(`<script>\n${now.script}\n</script>\n`);
  const row = '<div class="switcher-views" role="group" aria-label="Device views"></div>';
  if (!/class="switcher-views"/.test(out)) {
    if (/<p class="switcher-line"/.test(out)) out = out.replace(/([ \t]*)<p class="switcher-line"/, (m, pad) => `${pad}${row}\n${m}`);
    else if (/<nav\b[^>]*class="[^"]*\bswitcher\b[^"]*"[^>]*>/.test(out)) out = out.replace(/(<nav\b[^>]*class="[^"]*\bswitcher\b[^"]*"[^>]*>[\s\S]*?)(\n?[ \t]*<\/nav>)/, (m, a, b) => `${a}\n  ${row}${b}`);
    else out = out.replace(/<body\b[^>]*>/, (m) => `${m}\n<nav class="switcher no-print" aria-label="Design views" data-ss-react="off">\n  <div class="switcher-row">\n  </div>\n  ${row}\n</nav>`);
    if (!/class="switcher-views"/.test(out)) return null;
  }
  // Export, last in the bar's row (whose end is the </div> that closes its <div class="switcher-row">), and the
  // page's end mark before </body>, after which Export's HTML file leaves out what the platform adds.
  if (!/class="export[ "]/.test(out)) {
    const row = /<div class="switcher-row">/.exec(out), tags = /<(\/?)div\b[^>]*>/g;
    if (row) {
      tags.lastIndex = row.index + row[0].length;
      for (let depth = 1, m; (m = tags.exec(out)); ) if (!(depth += m[1] ? -1 : 1)) { out = out.slice(0, m.index) + "  " + base.match(/<div class="export no-print">[\s\S]*?<\/p><\/div>/)[0] + "\n  " + out.slice(m.index); break; }
    }
  }
  if (!out.includes("<!-- design: end -->") && out.includes("</body>")) atEnd("<!-- design: end -->\n");
  const first = [...out.matchAll(span)].find((m) => kind(out, m.index) === "style"), at = first ? first.index : -1;
  const open = out.lastIndexOf("<style", at), close = out.indexOf("</style>", at);
  if (at >= 0 && open >= 0 && close > at) out = out.slice(0, open) + out.slice(open, close).replace(/@media \(max-width: 40rem\)/g, "@container (max-width: 40rem)")
    .replace(/clamp\(var\(--step-3\), 5vw, var\(--step-5\)\)/g, "clamp(var(--step-3), 5cqi, var(--step-5))")
    // The stat row's last of three, without :has: the same element, and the canvas no longer restyles every block on a drag.
    .replace(/\.k-stats:has\(> :nth-child\(3\):last-child\) > :last-child \{/g, ".k-stats > :nth-child(3):last-child {") + out.slice(close);
  // The layout check the save's pictures run (?ss-check): the starter's in place of the page's own marked one,
  // or in a <script> of its own at the page's end when the page has none, so its pictures are measured.
  const check = /\/\* check: start \*\/[\s\S]*?\/\* check: end \*\//, nowCheck = base.match(check)[0];
  if (check.test(out)) out = out.replace(check, () => nowCheck);
  else if (!out.includes("ss-fault/")) atEnd(`<script>\n${nowCheck}\n</script>\n`);
  // Each direction's ⋯ menu gains Design review, last in its list, as the starter's has it; whatever else it holds
  // stays as it is.
  out = out.replace(/(<section\b[^>]*data-ss-label="([^"]*)"[^>]*>)([\s\S]*?)(?=<\/section>)/g, (m, open, label, body) => open + withReview(body, label));
  return out;
}
// A section's body with Design review added to its ⋯ menu (the first <div class="menu"> in its first card-menu),
// before the menu's own closing tag: unchanged with no menu, or one that has the item already.
function withReview(body, label) {
  const card = /<div\b[^>]*class="card-menu\b[^"]*"[^>]*>/.exec(body);
  if (!card) return body;
  const closing = (from) => { const tags = /<(\/?)div\b[^>]*>/g; tags.lastIndex = from; for (let depth = 1, t; (t = tags.exec(body)); ) if (!(depth += t[1] ? -1 : 1)) return t.index; return -1; };
  const cardEnd = closing(card.index + card[0].length);
  if (cardEnd < 0 || /class="review"/.test(body.slice(card.index, cardEnd))) return body;
  const menu = /<div\b[^>]*class="menu"[^>]*>/.exec(body.slice(card.index, cardEnd));
  if (!menu) return body;
  const end = closing(card.index + menu.index + menu[0].length);
  if (end < 0) return body;
  return body.slice(0, end) + `<button type="button" class="review" role="menuitem" data-ss-say="Design review of ${label}" title="Design review of ${label}">Design review</button>` + body.slice(end);
}
if (cmd === "kit") {
  const page = read("work/index.html");
  if (page === null) { console.error("kit: no work/index.html"); process.exit(2); }
  let changed = 0;
  for (const f of ["work/index.html", "draw/frame.html"]) {
    const p = read(f);
    if (p === null) continue;
    const set = kitted(p) ?? (areaed(p) !== p ? areaed(p) : null);
    if (set === null) { console.error(`kit: ${f} has no starter switcher to bring up to date (no /* switcher: start */ span in a <style>, or no <body> for its device row); its views still show on the canvas, with no device buttons without it`); process.exit(2); }
    if (set !== p) { if (!(f === "work/index.html" ? rework(set) : swap(f, set))) process.exit(2); changed++; }
  }
  console.log(changed ? "kit: the canvas area, the switcher, Export, the device buttons' row, the kit's phone rules and the layout check are now the starter's; nothing pushed" : "kit: already current");
  process.exit(0);
}
// A new round: versions of one direction in a row of their own below everything on the canvas, each joined to
// it by a line, so nothing from earlier rounds moves or goes. Each version is a direction as the starter's are
// (a ⋯ menu, an empty part, its parent's frame size and object mark, and its parent's tokens as a rule of its own)
// with data-version-of="<its parent's slug>", after the last direction, so views keep the numbers after the
// directions. The lines are one block, a <div data-round-lines> of fold.js's own, drawn again from every
// data-version-of on the page and shown only on the canvas, behind the frames. The canvas then shows every
// direction. It changes work/index.html and the writer's frame, if there is one, and pushes nothing: the versions'
// Edits come next.
const FRAME_SIZES = { desktop: [1280, 800], tablet: [820, 1180], phone: [390, 844] };
// Each direction's about block, <aside class="about" data-about-of="<slug>">: what it is for and how to try it, its
// spec row and its frames' captions, on the canvas above it and outside the design. It stands ABOUT_LIFT above its
// direction (its own 560 px, then 120 px for the direction's label row and its ⋯ chip), at the same x and as wide as its frame.
const ABOUT_LIFT = 680;
// A block a save has fitted to its words carries its own height (style height, set from the save's pictures): it
// then stands that height plus 120 px above its direction. One without stands ABOUT_LIFT above it.
const ABOUT_H = ABOUT_LIFT - 120;
const aboutH = (tag) => { const m = (attrOf(tag, "style") || "").match(/(?:^|;)\s*height:\s*([\d.]+)px/); return m ? +m[1] : ABOUT_H; };
const liftOf = (tag) => aboutH(tag) + 120;
const ABOUT = /<aside\b[^>]*\sdata-about-of="[^"]*"[^>]*>(?:(?!<aside\b)[\s\S])*?<\/aside>/g;
const aboutBlock = (slug, name, x, y, w) => `<aside class="about no-print" data-about-of="${slug}" data-ss-id="${slug}-about" data-ss-x="${x}" data-ss-y="${y - ABOUT_LIFT}" style="width:${w}px">
  <!-- part:${slug}-about --><p data-ss-id="${slug}-about-drawing">What ${name} is for and how to try it, once it is drawn.</p><!-- /part:${slug}-about -->
</aside>
`;
// The page's real about blocks, last first: [{ at, end, block, of }], each inside the canvas area (between its opening
// tag and the </div> that closes it) and none quoted in a comment, a script or a style, so no fold reads or writes one
// that isn't on the canvas. A page with no area yet (one from before it) has all its blocks.
function aboutsOf(page) {
  const flat = page.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, (c) => c.replace(/[^\n]/g, " "));
  const area = /<div\b[^>]*\sdata-ss-canvas-area(?=[\s=>])[^>]*>/i.exec(flat);
  let from = 0, to = flat.length;
  if (area) {
    from = area.index + area[0].length;
    const tags = /<(\/?)div\b[^>]*>/gi;
    tags.lastIndex = from;
    for (let depth = 1, t; (t = tags.exec(flat)); ) if (!(depth += t[1] ? -1 : 1)) { to = t.index; break; }
  }
  return [...flat.matchAll(ABOUT)].filter((m) => m.index >= from && m.index + m[0].length <= to)
    .map((m) => { const block = page.slice(m.index, m.index + m[0].length); return { at: m.index, end: m.index + m[0].length, block, of: attrOf(block.match(/^<aside\b[^>]*>/)[0], "data-about-of") }; }).reverse();
}
// The page with each real about block put through fn(block, of): "" takes it out, with its line's end.
function eachAbout(page, fn) {
  for (const a of aboutsOf(page)) {
    const to = fn(a.block, a.of), end = !to && page[a.end] === "\n" ? a.end + 1 : a.end;
    if (to !== a.block) page = page.slice(0, a.at) + to + page.slice(end);
  }
  return page;
}
// Each about block where its direction is. One the starter made for a direction that is gone (one design keeps one
// section) goes with it; one for no direction otherwise stays as it is, for check.js to name.
// A prototype's screens are one design: the starter's blocks, still saying they are being drawn, go.
function placeAbout(page) {
  const dirs = directionsOf(page), by = new Map(dirs.filter((d) => !d.view).map((d) => [d.slug, d])), flow = isFlow(dirs);
  return eachAbout(page, (block, of) => {
    const open = block.match(/^<aside\b[^>]*>/)[0], d = by.get(of || "");
    if (flow && /data-ss-id="[a-z0-9-]+-about-drawing"/.test(block)) return "";
    if (!d) return /data-ss-id="(first|second|third)-about-drawing"/.test(block) ? "" : block;
    if ([d.x, d.y, d.w].some((v) => v === null)) return block;
    let tag = open;
    for (const [k, v] of [["data-ss-x", d.x], ["data-ss-y", d.y - liftOf(open)]])
      tag = attrOf(tag, k) === null ? tag.replace(/>$/, ` ${k}="${v}">`) : tag.replace(new RegExp(`\\s${k}="[^"]*"`), ` ${k}="${v}"`);
    tag = !/\sstyle="[^"]*"/.test(tag) ? tag.replace(/>$/, ` style="width:${d.w}px">`)
      : tag.replace(/\sstyle="[^"]*"/, (m) => /width:\s*[\d.]+px/.test(m) ? m.replace(/width:\s*[\d.]+px/, `width:${d.w}px`) : m.replace(/;?\s*"$/, `;width:${d.w}px"`));
    return tag + block.slice(open.length);
  });
}
// Frames in a row stand 320 px apart, as the starter's three directions do: at Fit in a 360 px window that is
// still about 22 px, room for the next frame's number beside a frame's ⋯ menu, which the canvas hides when they meet.
const ROW_GAP = 320, FRAME_GAP = 320;
const attrOf = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? m[1] : null; };
const num = (v) => (v !== null && v.trim() !== "" && isFinite(+v) ? +v : null);
// The page with its comments, styles and scripts blanked to spaces, so what's found in it is at the same place in
// the page (the starter's CSS names a section tag in a comment).
const blanked = (html) => html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, (c) => " ".repeat(c.length));
// A prototype's flow: every direction is a phone screen (no desktop frame, no view), so its screens are one design.
const isFlow = (dirs) => dirs.length > 0 && dirs.every((d) => !d.view && d.frame === "phone"); // as check.js's FLOW
// Each direction's section, views too: its slug, attributes, size and place, and where it starts and ends.
function directionsOf(html) {
  const page = blanked(html);
  const out = [], open = /<section\b[^>]*class="[^"]*\bdirection\b[^"]*"[^>]*>/g;
  for (let m; (m = open.exec(page)); ) {
    const tags = /<section\b[^>]*>|<\/section>/gi;
    let depth = 1, end = -1;
    tags.lastIndex = m.index + m[0].length;
    for (let t; (t = tags.exec(page)); ) if (!(depth += t[0][1] === "/" ? -1 : 1)) { end = t.index + t[0].length; break; }
    if (end < 0) break;
    const frame = attrOf(m[0], "data-ss-frame"), raw = /^(\d{1,5})x(\d{1,5})$/i.exec(frame || "");
    const size = FRAME_SIZES[frame] || (raw ? [+raw[1], +raw[2]] : [null, null]);
    out.push({ slug: (m[0].match(/data-ss-id="direction-([a-z0-9-]+)"/) || [])[1], start: m.index, end, frame,
      view: attrOf(m[0], "data-view-of"), of: attrOf(m[0], "data-version-of"), object: /\sdata-object(?=[\s=>])/i.test(m[0]), round: num(attrOf(m[0], "data-round")), label: attrOf(m[0], "data-ss-label"), code: (attrOf(m[0], "data-ss-code") || "").trim(), group: attrOf(m[0], "data-ss-group"),
      x: num(attrOf(m[0], "data-ss-x")), y: num(attrOf(m[0], "data-ss-y")), w: size[0], h: size[1] });
    open.lastIndex = end;
  }
  return out;
}
// Each direction's code, data-ss-code, which the canvas shows in the box beside it, and the person says ("make B2
// bolder"): A, B, C for the directions, then their parent's and a count for a round's versions: B1, B2, B3 of B, and
// B2a, B2b of B2. A code is given once and kept, so none moves when a direction comes or goes, and another round of B
// goes on at B4. A copy of a code already on the page is given its own; a view has its direction's.
const letters = (n) => (n > 26 ? letters(Math.floor((n - 1) / 26)) : "") + String.fromCharCode(65 + ((n - 1) % 26));
const lettersAt = (s) => [...s.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
function coded(page) {
  const all = directionsOf(page), dirs = all.filter((d) => !d.view), used = new Set(), of = new Map();
  for (const d of dirs) if (/^[A-Za-z0-9]{1,6}$/.test(d.code) && !used.has(d.code)) { used.add(d.code); of.set(d, d.code); }
  const last = (re, count) => Math.max(0, ...[...used].map((c) => { const m = re.exec(c); return m ? count(m[1]) : 0; }));
  const give = (d, seen) => {
    if (of.has(d)) return of.get(d);
    const p = d.of && dirs.find((x) => x.slug === d.of), up = p && !seen.includes(p) ? give(p, [...seen, d]) : null;
    const code = !up ? letters(last(/^([A-Z]+)$/, lettersAt) + 1)
      : /\d$/.test(up) ? up + letters(last(new RegExp(`^${up}([a-z]+)$`), lettersAt) + 1).toLowerCase()
      : up + (last(new RegExp(`^${up}(\\d+)$`), Number) + 1);
    used.add(code); of.set(d, code);
    return code;
  };
  for (const d of [...dirs.filter((x) => !x.of), ...dirs.filter((x) => x.of)]) give(d, [d]);
  let out = page;
  for (const d of all.slice().reverse()) {
    const p = d.view ? dirs.find((x) => x.slug === d.view) : d, code = p && of.get(p);
    if (!code || code === d.code) continue;
    const tag = out.slice(d.start).match(/^<section\b[^>]*>/)[0], bare = tag.replace(/\sdata-ss-code(?:="[^"]*")?(?=[\s>])/, "");
    out = out.slice(0, d.start) + bare.replace(/>$/, ` data-ss-code="${code}">`) + out.slice(d.start + tag.length);
  }
  return out;
}
// The lines block for the page as it stands: from the top middle of each version (of its about block, when it has
// one) up, across and up to its parent's
// bottom middle, turning 96 px under the parent's row. None, with no versions. The block is the one <div> marked
// data-round-lines, holding only its picture: nothing else on the page is taken for it or replaced, whatever its
// class or id, and its id is one no other element has.
const LINES = /<div\b[^>]*\sdata-round-lines(?=[\s=>])[^>]*>(?:(?!<\/?div\b)[\s\S])*<\/div>\n?/i;
// A line keeps LINE_CLEAR px off every frame and about block it passes.
const LINE_CLEAR = 24;
// Whether the straight run from (x, ya) to (x, yb), or from (xa, y) to (xb, y), comes within LINE_CLEAR of a box.
function crosses(boxes, xa, ya, xb, yb) {
  return boxes.some((b) => Math.max(xa, xb) > b.x - LINE_CLEAR && Math.min(xa, xb) < b.x + b.w + LINE_CLEAR &&
    Math.max(ya, yb) > b.y - LINE_CLEAR && Math.min(ya, yb) < b.y + b.h + LINE_CLEAR);
}
// The way round for a line whose plain route (up from the version to mid, across, up to its parent) would cross a
// frame or an about block in rows between them: the corners, from the version's end to the parent's, of a route
// that leaves the parent 96 px under its bottom, runs down the nearest clear gap between columns and comes across
// at mid. A frame closer under the parent (or over the version) than that moves the turn into the space between
// them, LINE_CLEAR off the frame where that space is narrow. Null when the plain route is clear, or when no way round is (the plain route stays then).
function detour(boxes, ax, ay, bx, by, mid) {
  if (!crosses(boxes, bx, mid, bx, by) && !crosses(boxes, ax, mid, bx, mid) && !crosses(boxes, ax, ay, ax, mid)) return null;
  const uniq = (v) => [...new Set(v)];
  const turns = uniq([ay + 96, ...boxes.filter((b) => b.y > ay && b.y < mid).map((b) => Math.min((ay + b.y) / 2, b.y - LINE_CLEAR)).filter((t) => t > ay).sort((p, q) => q - p)]);
  const mids = uniq([mid, ...boxes.filter((b) => b.y + b.h > ay && b.y + b.h < by).map((b) => Math.max((b.y + b.h + by) / 2, b.y + b.h + LINE_CLEAR)).filter((m) => m < by).sort((p, q) => q - p)]);
  for (const turn of turns) for (const m of mids) {
    if (turn > m - 32) continue;
    // The columns' edges over the drop, and a gap's middle as each place to try, the outside of the outer ones too.
    const spans = boxes.filter((b) => b.y - LINE_CLEAR < m && b.y + b.h + LINE_CLEAR > turn)
      .map((b) => [b.x - LINE_CLEAR, b.x + b.w + LINE_CLEAR]).sort((p, q) => p[0] - q[0]);
    const merged = [];
    for (const s of spans) { const last = merged.at(-1); if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]); else merged.push([...s]); }
    const tries = [ax, bx];
    if (merged.length) tries.push(merged[0][0] - ROW_GAP / 2, merged.at(-1)[1] + ROW_GAP / 2);
    for (let i = 1; i < merged.length; i++) tries.push((merged[i - 1][1] + merged[i][0]) / 2);
    const clear = (g) => !crosses(boxes, ax, ay, ax, turn) && !crosses(boxes, ax, turn, g, turn) && !crosses(boxes, g, turn, g, m) &&
      !crosses(boxes, g, m, bx, m) && !crosses(boxes, bx, m, bx, by);
    const best = tries.filter(clear).sort((p, q) => Math.abs(p - ax) + Math.abs(p - bx) - Math.abs(q - ax) - Math.abs(q - bx) || Math.abs(p - ax) - Math.abs(q - ax))[0];
    if (best !== undefined) return [[bx, by], [bx, m], [best, m], [best, turn], [ax, turn], [ax, ay]];
  }
  return null;
}
// The way for a line that neither the plain route nor a detour gets clear, or whose version doesn't sit below its
// parent (moved beside it, or above): the shortest run of straight lines, with the fewest turns, along lanes in the
// gaps between the boxes, LINE_CLEAR off each, from the parent's bottom middle or the middle of one of its sides to the
// version's top (its about block's, at vTop) or the middle of one of its sides. Its corners, from the version's end to
// the parent's; null when no way is clear.
function route(boxes, p, v, vTop, borders = []) {
  const C = LINE_CLEAR, TURN = 4 * ROW_GAP, SNUG = 2;
  // A frame's label row (its number, name and menu, 27 px on screen down to 10% zoom) is over it, and part of it here.
  boxes = boxes.map((b) => (b.frame ? { ...b, y: b.y - LABEL_ROW, h: b.h + LABEL_ROW } : b));
  const grown = boxes.map((b) => [b.x - C, b.y - C, b.x + b.w + C, b.y + b.h + C]);
  const inside = (x, y) => grown.some(([l, t, r, b]) => x > l && x < r && y > t && y < b);
  // Each end leaves its frame straight out, LINE_CLEAR long, before it may turn.
  const ports = (d, top) => [[d.x + d.w / 2, top, 0, top === d.y + d.h ? 1 : -1], [d.x, d.y + d.h / 2, -1, 0], [d.x + d.w, d.y + d.h / 2, 1, 0]]
    .map(([x, y, dx, dy]) => ({ at: [x, y], out: [x + dx * C, y + dy * C], dx, dy })).filter((q) => !inside(...q.out));
  const from = ports(p, p.y + p.h), to = ports(v, vTop);
  if (!from.length || !to.length) return null;
  // The lanes: every grown box's edges, the middle of each gap between them, and the ends' own lines.
  // A lane within LINE_CLEAR of a box's grown edge, or of the border of a group an end is in, runs snug against it.
  const lanes = (edges, own, lines) => {
    const e = [...new Set(edges)].sort((a, b) => a - b), mids = e.slice(1).map((q, i) => (e[i] + q) / 2);
    const all = [...new Set([...e, ...mids, ...own, e[0] - ROW_GAP, e.at(-1) + ROW_GAP])].sort((a, b) => a - b);
    return { all, snug: new Set(all.filter((q) => e.concat(lines).some((f) => Math.abs(q - f) <= C))) };
  };
  const ends = [...from, ...to];
  const X = lanes(grown.flatMap((g) => [g[0], g[2]]), ends.map((q) => q.out[0]), borders.flatMap((b) => [b.x, b.x + b.w]));
  const Y = lanes(grown.flatMap((g) => [g[1], g[3]]), ends.map((q) => q.out[1]), borders.flatMap((b) => [b.y, b.y + b.h]));
  const W = X.all.length, key = (i, j, k) => (j * W + i) * 4 + k, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const dirOf = (dx, dy) => DIRS.findIndex(([a, b]) => a === dx && b === dy);
  const cost = new Map(), back = new Map(), heap = [];
  const push = (c, s) => { heap.push([c, s]); for (let i = heap.length - 1; i > 0; ) { const u = (i - 1) >> 1; if (heap[u][0] <= heap[i][0]) break; [heap[u], heap[i]] = [heap[i], heap[u]]; i = u; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ; ) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  for (const q of from) { const s = key(X.all.indexOf(q.out[0]), Y.all.indexOf(q.out[1]), dirOf(q.dx, q.dy)); cost.set(s, 0); push(0, s); }
  const goal = new Map(to.map((q) => [`${q.out[0]} ${q.out[1]}`, q]));
  let best = null, bestCost = Infinity;
  while (heap.length) {
    const [c, s] = pop();
    if (c !== cost.get(s) || c >= bestCost) continue;
    const k = s % 4, cell = (s - k) / 4, i = cell % W, j = (cell - i) / W, x = X.all[i], y = Y.all[j];
    const end = goal.get(`${x} ${y}`);
    // It comes into the version's end heading for it, or turns once more to.
    if (end) { const total = c + (DIRS[k][0] === -end.dx && DIRS[k][1] === -end.dy ? 0 : TURN); if (total < bestCost) { bestCost = total; best = [s, end]; } }
    DIRS.forEach(([dx, dy], k2) => {
      if (dx === -DIRS[k][0] && dy === -DIRS[k][1]) return;
      const i2 = i + dx, j2 = j + dy;
      if (i2 < 0 || j2 < 0 || i2 >= W || j2 >= Y.all.length) return;
      const x2 = X.all[i2], y2 = Y.all[j2];
      if (inside(x2, y2) || crosses(boxes, x, y, x2, y2)) return;
      // A snug lane costs twice one down the middle of a gap, so a line takes it only for a short way.
      const hug = dx ? Y.snug.has(y) : X.snug.has(x), c2 = c + (Math.abs(x2 - x) + Math.abs(y2 - y)) * (hug ? SNUG : 1) + (k2 === k ? 0 : TURN), s2 = key(i2, j2, k2);
      if (c2 < (cost.get(s2) ?? Infinity)) { cost.set(s2, c2); back.set(s2, s); push(c2, s2); }
    });
  }
  if (!best) return null;
  const pts = [];
  for (let s = best[0]; s !== undefined; s = back.get(s)) { const cell = (s - (s % 4)) / 4, i = cell % W; pts.push([X.all[i], Y.all[(cell - i) / W]]); }
  const start = from.find((q) => q.out[0] === pts.at(-1)[0] && q.out[1] === pts.at(-1)[1]);
  return [best[1].at, ...pts, start.at];
}
// An SVG path along corners joined by straight runs, each turn rounded (16 px, less on a short run).
function bends(points, n) {
  const p = points.filter((q, i) => !i || q[0] !== points[i - 1][0] || q[1] !== points[i - 1][1])
    .filter((q, i, a) => i === 0 || i === a.length - 1 || !((a[i - 1][0] === q[0] && q[0] === a[i + 1][0]) || (a[i - 1][1] === q[1] && q[1] === a[i + 1][1])));
  const len = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const run = (a, b) => (a[0] === b[0] ? `V${b[1]}` : `H${b[0]}`);
  const toward = (at, from, k) => [n(at[0] + Math.sign(from[0] - at[0]) * k), n(at[1] + Math.sign(from[1] - at[1]) * k)];
  let d = `M${p[0][0]} ${p[0][1]}`, here = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, c, b] = [p[i - 1], p[i], p[i + 1]];
    const r = Math.min(16, len(a, c) / (i === 1 ? 1 : 2), len(c, b) / (i === p.length - 2 ? 1 : 2));
    const before = toward(c, a, r), after = toward(c, b, r);
    d += `${run(here, before)}Q${c[0]} ${c[1]} ${after[0]} ${after[1]}`;
    here = after;
  }
  return d + run(here, p.at(-1));
}
function withLines(page) {
  const all = directionsOf(page), by = new Map(all.map((d) => [d.slug, d]));
  const found = LINES.exec(blanked(page)), rest = found ? page.slice(0, found.index) + page.slice(found.index + found[0].length) : page;
  const put = (html) => page.slice(0, found.index) + html + page.slice(found.index + found[0].length);
  const pairs = all.filter((v) => v.of && by.has(v.of)).map((v) => [by.get(v.of), v])
    .filter((pv) => pv.every((d) => [d.x, d.y, d.w, d.h].every((n) => n !== null)));
  if (!pairs.length) return found ? put("") : page;
  // A version with an about block above it is joined at the block's top, so the line never crosses its words.
  const blocks = aboutsOf(page), abouts = new Map(blocks.map((a) => [a.of, liftOf(a.block.match(/^<aside\b[^>]*>/)[0])]));
  // What a line must not cross: every frame on the canvas and every about block, but its own two ends'.
  const boxes = all.filter((d) => [d.x, d.y, d.w, d.h].every((v) => v !== null)).map((d) => ({ x: d.x, y: d.y, w: d.w, h: d.h, of: d.slug, frame: true }))
    .concat(blocks.map((a) => {
      const tag = a.block.match(/^<aside\b[^>]*>/)[0], w = ((attrOf(tag, "style") || "").match(/width:\s*([\d.]+)px/) || [])[1];
      return { x: num(attrOf(tag, "data-ss-x")), y: num(attrOf(tag, "data-ss-y")), w: w ? +w : null, h: aboutH(tag), of: a.of };
    }).filter((b) => [b.x, b.y, b.w].every((v) => v !== null)))
    // and every group's box, with its name, but those its two ends are in.
    .concat(groupsOf(page, all.filter(placed)).map((g) => ({ ...g.zone, slugs: g.slugs })));
  const lines = pairs.map(([p, v]) => {
    const ax = p.x + p.w / 2, ay = p.y + p.h, bx = v.x + v.w / 2, by = v.y - (abouts.get(v.slug) || 0);
    const mid = by - ROW_GAP * 0.7 > ay + 24 ? by - ROW_GAP * 0.7 : (ay + by) / 2;
    const clear = (b) => (b.slugs ? !b.slugs.has(p.slug) && !b.slugs.has(v.slug) : b.of !== p.slug && b.of !== v.slug);
    // A version beside its parent (or above it) has no plain route: the line goes round by the lanes between the
    // boxes, as one does whose plain route and detour both cross a frame, a group or an about block's words.
    // A frame's label row is over it, as the lane router takes it, so no route here crosses one either.
    const below = by - ay >= 2 * LINE_CLEAR, near = boxes.filter(clear).map((b) => (b.frame ? { ...b, y: b.y - LABEL_ROW, h: b.h + LABEL_ROW } : b));
    let via = below ? detour(near, ax, ay, bx, by, mid) : null;
    if (!via && (!below || crosses(near, ax, mid, bx, mid) || crosses(near, ax, ay, ax, mid) || crosses(near, bx, mid, bx, by))) {
      // It may cross into the group either end is in, but not through that group's name, over its box.
      const theirs = boxes.filter((b) => b.slugs && !clear(b)), names = theirs.map((g) => ({ x: g.x, y: g.y, w: g.w, h: GROUP_NAME }));
      via = route(boxes.filter((b) => !theirs.includes(b)).concat(names), p, v, by, theirs) || "none";
    }
    return { ax, ay, bx, by, mid, via };
  }).filter((l) => l.via !== "none");
  if (!lines.length) return found ? put("") : page;
  const xs = lines.flatMap((l) => [l.ax, l.bx].concat(l.via ? l.via.map((q) => q[0]) : []));
  const x0 = Math.min(...xs) - 2, x1 = Math.max(...xs) + 2;
  const ys = lines.flatMap((l) => [l.ay, l.by].concat(l.via ? l.via.map((q) => q[1]) : []));
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const n = (v) => +v.toFixed(1);
  const paths = lines.map(({ ax, ay, bx, by, mid, via }) => {
    if (via) return `<path d="${bends(via.map(([x, y]) => [n(x - x0), n(y - y0)]), n)}"/>`;
    const [a, b, c, d, m] = [ax - x0, ay - y0, bx - x0, by - y0, mid - y0].map(n), s = Math.sign(c - a), r = n(Math.min(16, Math.abs(c - a) / 2, m - b, d - m));
    return s ? `<path d="M${c} ${d}V${n(m + r)}Q${c} ${m} ${n(c - s * r)} ${m}H${n(a + s * r)}Q${a} ${m} ${a} ${n(m - r)}V${b}"/>` : `<path d="M${c} ${d}V${b}"/>`;
  }).join("");
  const w = n(x1 - x0), h = n(y1 - y0), ids = new Set([...rest.matchAll(/data-ss-id="([^"]+)"/g)].map((m) => m[1]));
  let id = found ? attrOf(found[0].match(/^<div\b[^>]*>/)[0], "data-ss-id") : null;
  if (!id || ids.has(id)) { id = "round-lines"; for (let k = 2; ids.has(id); k++) id = `round-lines-${k}`; }
  const html = `<div class="no-print" data-round-lines data-ss-id="${id}" aria-hidden="true" data-ss-x="${n(x0)}" data-ss-y="${n(y0)}" style="width:${w}px!important;height:${h}px!important"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${paths}</svg></div>\n`;
  if (found) return put(html);
  const { at, lead } = afterLast(page, all);
  return page.slice(0, at) + lead + html + page.slice(at);
}
// Groups: a named dotted box behind a set of frames ("Icon design", "Kanban views v1"). Each frame in one carries
// data-ss-group="<name>" on its section's opening tag; fold.js draws every group's box, 32 px round its frames and
// their about blocks, with its name over its top-left corner, in one block of its own, the <div> marked
// data-ss-groups, behind the frames, as it draws the rounds' lines. Before it draws them, the frames move so no box
// covers a frame outside it: a group's frames in a row come together, a frame under another group's box moves right
// past it (the rest of its row with it), a row too close under a box moves down with every row under it, two groups
// with frames among each other's part (the later one, in reading order, moves down as one, under the earlier box,
// with room for its name to show at Fit),
// and a group whose box crosses an earlier one's with no frame under it moves right past that box. A page
// with no group is left as it is (and loses its boxes' block, if it had one).
const GROUPS = /<div\b[^>]*\sdata-ss-groups(?=[\s=>])[^>]*>(?:(?!<\/?div\b)[\s\S])*<\/div>\n?/i;
// The box's room round its frames, the room over it its name takes (13 px on screen, to about 20% zoom), the least
// gap between a box and anything outside it, and the room a frame with no about block keeps over it for its label row
// (27 px on screen, down to 10% zoom: the about script brings the box's top down to it at any nearer zoom).
const GROUP_PAD = 32, GROUP_NAME = 64, GROUP_CLEAR = 16, LABEL_ROW = 270;
const placed = (d) => [d.x, d.y, d.w, d.h].every((v) => v !== null);
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
// What each frame takes on the canvas: its frame, and over it its about block (where placeAbout stands it), else its
// label row.
function footprints(page, dirs) {
  const lifts = new Map(aboutsOf(page).map((a) => [a.of, liftOf(a.block.match(/^<aside\b[^>]*>/)[0])]));
  return new Map(dirs.map((d) => {
    const top = d.y - Math.max(LABEL_ROW, (!d.view && lifts.get(d.slug)) || 0);
    return [d.slug, { x: d.x, y: top, w: d.w, h: d.y + d.h - top }];
  }));
}
// Each group, in the page's order: its name, its frames' slugs and its box (with the room for its name over it, zone).
function groupsOf(page, dirs) {
  const feet = footprints(page, dirs), out = new Map();
  for (const d of dirs) if (d.group !== null && d.group.trim()) {
    if (!out.has(d.group)) out.set(d.group, { name: d.group, slugs: new Set() });
    out.get(d.group).slugs.add(d.slug);
  }
  for (const g of out.values()) {
    const f = [...g.slugs].map((s) => feet.get(s));
    const x0 = Math.min(...f.map((b) => b.x)) - GROUP_PAD, y0 = Math.min(...f.map((b) => b.y)) - GROUP_PAD;
    g.box = { x: x0, y: y0, w: Math.max(...f.map((b) => b.x + b.w)) + GROUP_PAD - x0, h: Math.max(...f.map((b) => b.y + b.h)) + GROUP_PAD - y0 };
    g.zone = { x: g.box.x, y: g.box.y - GROUP_NAME, w: g.box.w, h: g.box.h + GROUP_NAME };
  }
  return [...out.values()];
}
const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// The frames placed again so no group's box (and its name) comes within GROUP_CLEAR of a frame outside it, or of the
// box round it: the page's positions, as a Map of slug to { x, y }, and other placed blocks' new y, by their offset.
function arrange(page, dirs) {
  const at = new Map(dirs.map((d) => [d.slug, { ...d }]));
  const rowsOf = () => {
    const rows = [];
    for (const d of [...at.values()].sort((a, b) => a.y - b.y)) {
      const r = rows.at(-1);
      if (r && d.y < r.bottom) { r.dirs.push(d); r.bottom = Math.max(r.bottom, d.y + d.h); } else rows.push({ top: d.y, bottom: d.y + d.h, dirs: [d] });
    }
    return rows;
  };
  // A group's frames in a row stand together, where its first one is: the row is laid again from its left, FRAME_GAP apart.
  for (const r of rowsOf()) {
    const line = [...r.dirs].sort((a, b) => a.x - b.x), order = [];
    for (const d of line) if (!order.includes(d)) order.push(...(d.group ? line.filter((e) => e.group === d.group) : [d]));
    if (order.every((d, i) => d === line[i])) continue;
    let x = line[0].x;
    for (const d of order) { d.x = x; x += d.w + FRAME_GAP; }
  }
  // The blocks placed on the canvas that are none of fold.js's own: a row moving down takes those at or under its top.
  const flat = blanked(page), area = /<div\b[^>]*\sdata-ss-canvas-area(?=[\s=>])[^>]*>/i.exec(flat), from = area ? area.index + area[0].length : 0;
  const others = [...flat.slice(from).matchAll(/<([a-z][a-z0-9-]*)\b[^>]*\sdata-ss-y="(-?[\d.]+)"[^>]*>/gi)]
    .filter((m) => !/\sdata-about-of=|\sdata-round-lines(?=[\s=>])|\sdata-ss-groups(?=[\s=>])|\sdata-ss-id="direction-/.test(m[0])).map((m) => ({ at: from + m.index, tag: m[0], y: +m[2] }));
  // Each frame's footprint keeps its about block's lift over it as it moves.
  const base = new Map([...footprints(page, dirs)].map(([slug, f]) => [slug, { ...f, lift: dirs.find((d) => d.slug === slug).y - f.y }]));
  for (let i = 0; i < 200; i++) {
    const now = [...at.values()];
    const feet = new Map(now.map((d) => { const f = base.get(d.slug); return [d.slug, { x: d.x, y: d.y - f.lift, w: f.w, h: f.h }]; }));
    const groups = [];
    for (const d of now) if (d.group) { let g = groups.find((q) => q.name === d.group); if (!g) groups.push(g = { name: d.group, slugs: [] }); g.slugs.push(d.slug); }
    for (const g of groups) {
      const f = g.slugs.map((s) => feet.get(s)), x0 = Math.min(...f.map((b) => b.x)) - GROUP_PAD, y0 = Math.min(...f.map((b) => b.y)) - GROUP_PAD - GROUP_NAME;
      g.zone = { x: x0, y: y0, w: Math.max(...f.map((b) => b.x + b.w)) + GROUP_PAD - x0, h: Math.max(...f.map((b) => b.y + b.h)) + GROUP_PAD - y0 };
      g.top = Math.min(...g.slugs.map((s) => at.get(s).y)); g.bottom = Math.max(...g.slugs.map((s) => at.get(s).y + at.get(s).h));
    }
    // What a frame outside a group keeps clear of its box: itself, and its own group's box when it is in one.
    const keep = (d) => { const f = feet.get(d.slug), p = d.group ? GROUP_PAD : 0, n = d.group ? GROUP_NAME : 0;
      return { x: f.x - p - GROUP_CLEAR, y: f.y - p - n - GROUP_CLEAR, w: f.w + 2 * (p + GROUP_CLEAR), h: f.h + 2 * (p + GROUP_CLEAR) + n }; };
    let hit = null;
    for (const g of groups) { for (const d of now) if (!g.slugs.includes(d.slug) && meet(g.zone, keep(d))) { hit = { g, d }; break; } if (hit) break; }
    if (!hit) {
      // Two boxes that meet with no frame of either under the other (one group's frames across the other's, as a
      // cross): the later group's frames move right, 2 * GROUP_PAD past the earlier one's box, so they read as two.
      const near = (z) => ({ x: z.x - GROUP_CLEAR, y: z.y - GROUP_CLEAR, w: z.w + 2 * GROUP_CLEAR, h: z.h + 2 * GROUP_CLEAR });
      const a = groups.find((g, i) => groups.slice(i + 1).some((b) => meet(near(g.zone), b.zone)));
      if (!a) return { at, others };
      const b = groups.slice(groups.indexOf(a) + 1).find((q) => meet(near(a.zone), q.zone)), dx = a.zone.x + a.zone.w + 2 * GROUP_PAD - b.zone.x;
      for (const s of b.slugs) at.get(s).x += dx;
      continue;
    }
    // How a frame under a box gets out of it. Beside the group's frames: it and what is right of it in its row move
    // right, past the box. Over or under them: the lower of the two, and every row under it, move down.
    const way = (g, d) => {
      const k = keep(d);
      if (d.y < g.bottom && d.y + d.h > g.top) {
        const row = rowsOf().find((r) => r.dirs.includes(d));
        return { dx: g.zone.x + g.zone.w - k.x, dy: 0, frames: row.dirs.filter((e) => e === d || (e.x > d.x && !g.slugs.includes(e.slug))) };
      }
      const low = d.y > g.top ? d : at.get(g.slugs.reduce((a, s) => (at.get(s).y < at.get(a).y ? s : a))), rows = rowsOf();
      const cut = rows.find((r) => r.dirs.includes(low)).top;
      return { dx: 0, dy: low === d ? g.zone.y + g.zone.h - k.y : k.y + k.h - g.zone.y, cut, frames: now.filter((e) => e.y >= cut) };
    };
    // That way leaves part of the frame's own group behind (two groups' frames among each other): its box would only
    // stretch over the other's, and so on with no end. Of the pairs that meet so, the one whose later group (by its
    // first frame, in reading order) starts highest is parted: that group moves down as one, with everything at or
    // under its top but the earlier group's frames, its name's room 2 * GROUP_PAD + LABEL_ROW under the earlier box:
    // the name takes up to 283 px over its box at a 5% Fit (130 px type and 6 px on screen under it), and frames are
    // drawn over boxes, so a name with less room hides behind the earlier group's frames when zoomed out.
    const splits = (g, d) => { const h = d.group && groups.find((q) => q.name === d.group), f = way(g, d).frames; return h && h.slugs.some((s) => !f.includes(at.get(s))); };
    const { g, d } = hit;
    if (splits(g, d)) {
      const first = (q) => q.slugs.map((s) => at.get(s)).reduce((a, b) => (b.y < a.y || (b.y === a.y && b.x < a.x) ? b : a));
      const before = (a, b) => first(a).y < first(b).y || (first(a).y === first(b).y && first(a).x < first(b).x);
      const pairs = [];
      for (const a of groups) for (const e of now) if (e.group && e.group !== a.name && meet(a.zone, keep(e)) && splits(a, e)) {
        const b = groups.find((q) => q.name === e.group);
        pairs.push(before(a, b) ? [a, b] : [b, a]);
      }
      const [early, late] = pairs.reduce((p, q) => (before(q[1], p[1]) ? q : p));
      const top = first(late).y, dy = early.zone.y + early.zone.h + 2 * GROUP_PAD + LABEL_ROW - late.zone.y;
      for (const e of now) if (e.y >= top && !early.slugs.includes(e.slug)) e.y += dy;
      for (const o of others) if (o.y >= top) o.y += dy;
      continue;
    }
    const { dx, dy, cut, frames } = way(g, d);
    for (const e of frames) { e.x += dx; e.y += dy; }
    if (dy) for (const o of others) if (o.y >= cut) o.y += dy;
  }
  // No layout found in 200 moves: the frames stay where the page has them (the boxes may meet) rather than where the
  // last move left them.
  for (const o of others) o.y = +attrOf(o.tag, "data-ss-y");
  return { at: new Map(dirs.map((d) => [d.slug, { ...d }])), others };
}
// The page with its frames where arrange put them and its other placed blocks moved with their rows.
function moved(page, dirs, at, others) {
  const edits = [];
  const set = (tag, k, v) => (attrOf(tag, k) === null ? tag.replace(/>$/, ` ${k}="${v}">`) : tag.replace(new RegExp(`\\s${k}="[^"]*"`), ` ${k}="${v}"`));
  for (const d of dirs) {
    const n = at.get(d.slug);
    if (n.x === d.x && n.y === d.y) continue;
    const tag = page.slice(d.start, page.indexOf(">", d.start) + 1);
    edits.push([d.start, tag, set(set(tag, "data-ss-x", +n.x.toFixed(1)), "data-ss-y", +n.y.toFixed(1))]);
  }
  for (const o of others) if (o.y !== +attrOf(o.tag, "data-ss-y")) edits.push([o.at, o.tag, o.tag.replace(/\sdata-ss-y="[^"]*"/, ` data-ss-y="${+o.y.toFixed(1)}"`)]);
  for (const [at_, was, now] of edits.sort((a, b) => b[0] - a[0])) page = page.slice(0, at_) + now + page.slice(at_ + was.length);
  return page;
}
// The page with its groups' boxes drawn, its frames placed so none is under a box it isn't in, and its about blocks
// and lines placed again with them; a page with no group, as it is (without a boxes' block it had).
function grouped(page) {
  const found = GROUPS.exec(blanked(page)), drop = (p) => { const f = GROUPS.exec(blanked(p)); return f ? p.slice(0, f.index) + p.slice(f.index + f[0].length) : p; };
  const dirs = directionsOf(page).filter(placed);
  if (!dirs.some((d) => d.group !== null && d.group.trim())) return found ? drop(page) : page;
  const { at, others } = arrange(page, dirs);
  let out = withLines(placeAbout(moved(page, dirs, at, others)));
  const now = directionsOf(out).filter(placed), groups = groupsOf(out, now);
  const n = (v) => +v.toFixed(1);
  const x0 = Math.min(...groups.map((g) => g.zone.x)), y0 = Math.min(...groups.map((g) => g.zone.y));
  const x1 = Math.max(...groups.map((g) => g.zone.x + g.zone.w)), y1 = Math.max(...groups.map((g) => g.zone.y + g.zone.h));
  const boxes = groups.map((g) => `<span data-group="${esc(unesc(g.name))}" style="left:${n(g.box.x - x0)}px;top:${n(g.box.y - y0)}px;width:${n(g.box.w)}px;height:${n(g.box.h)}px"><span>${esc(unesc(g.name))}</span></span>`).join("");
  const rest = drop(out), ids = new Set([...rest.matchAll(/data-ss-id="([^"]+)"/g)].map((m) => m[1]));
  const f = GROUPS.exec(blanked(out));
  let id = f ? attrOf(f[0].match(/^<div\b[^>]*>/)[0], "data-ss-id") : null;
  if (!id || ids.has(id)) { id = "groups"; for (let k = 2; ids.has(id); k++) id = `groups-${k}`; }
  const html = `<div class="no-print" data-ss-groups data-ss-id="${id}" data-ss-x="${n(x0)}" data-ss-y="${n(y0)}" style="width:${n(x1 - x0)}px!important;height:${n(y1 - y0)}px!important">${boxes}</div>\n`;
  // After the rounds' lines, so the names are drawn over them (a line crossing a box's edge passes under it too); else
  // where the boxes were, else after the last direction, inside the canvas area.
  const lines = LINES.exec(blanked(rest));
  if (lines) out = rest.slice(0, lines.index + lines[0].length) + html + rest.slice(lines.index + lines[0].length);
  else if (f) out = out.slice(0, f.index) + html + out.slice(f.index + f[0].length);
  else { const { at: a, lead } = afterLast(out, directionsOf(out)); out = out.slice(0, a) + lead + html + out.slice(a); }
  return groupKit(out);
}
// A page made before groups, as the starter has them: the boxes' rules and the number boxes' opaque ground (over the
// boxes) in its first <style>, and the about script's box-top fit (groups: fit), after its own about: fit when it has
// that, else with the starter's whole about script after it (its window.ssAbout is the one that runs from then on).
function groupKit(out) {
  const base = baseHtml();
  // A page with the boxes' rules from before their names stood on the canvas's ground takes the starter's rules.
  const rules = base.match(/  \/\* groups: start \*\/[\s\S]*?\/\* groups: end \*\//)[0], had = /  \/\* groups: start \*\/[\s\S]*?\/\* groups: end \*\//.exec(out);
  if (had && had[0] !== rules) out = out.slice(0, had.index) + rules + out.slice(had.index + had[0].length);
  const css = [!had && rules + "\n",
    !/\.ss-canvas-section\s*\{[^}]*z-index/.test(out) && base.match(/  \/\* the canvas's number box beside each frame[\s\S]*?\.ss-canvas-section \{[^}]*\}\n/)[0]].filter(Boolean).join("");
  const head = out.search(/<\/head>/i), style = out.indexOf("</style>");
  if (css && style >= 0 && (head < 0 || style < head)) out = out.slice(0, style) + css + out.slice(style);
  if (!/\/\* groups: fit \*\//.test(out)) {
    const fit = base.match(/\n    \/\* groups: fit \*\/[\s\S]*?\/\* groups: fit end \*\//)[0], after = out.indexOf("/* about: fit end */");
    if (after >= 0) out = out.slice(0, after + 20) + fit + out.slice(after + 20);
    else {
      const about = `<script>\n${base.slice(base.indexOf("/* about: each"), base.indexOf("/* about: done */") + 17)}\n</script>\n`;
      const end = out.lastIndexOf("<!-- design: end -->"), body = end >= 0 ? end : out.lastIndexOf("</body>");
      out = body >= 0 ? out.slice(0, body) + about + out.slice(body) : out + "\n" + about;
    }
  }
  return out;
}
// A page whose about script fits both its words and its groups' boxes, but as an older starter did (it restyled the
// canvas once per block, half a second of a big one's opening), takes the starter's. Any other is left as it is: so is
// one whose notes start at the block's top (before v1.2.38), as the starter's script only sees words over the top.
function aboutKit(out) {
  const re = /\/\* about: each[\s\S]*?\/\* about: done \*\//, had = re.exec(out);
  if (!had || !had[0].includes("/* about: fit */") || !had[0].includes("/* groups: fit */")) return out;
  if (!out.includes("margin-bottom: calc(40px / var(--ss-cz, 1) - 120px)")) return out; // its notes run out of the foot
  const script = baseHtml().match(re)[0];
  return had[0] === script ? out : out.slice(0, had.index) + script + out.slice(had.index + had[0].length);
}
// A page whose rounds' lines carry the rules of an older starter (their round ends drew a dot where each line starts)
// takes the starter's rules; a page without them is left as it is (round adds them with its first round).
function roundKit(out) {
  const had = /  \/\* rounds: start \*\/[\s\S]*?\/\* rounds: end \*\//.exec(out);
  if (!had) return out;
  const rules = baseHtml().match(/  \/\* rounds: start \*\/[\s\S]*?\/\* rounds: end \*\//)[0];
  return had[0] === rules ? out : out.slice(0, had.index) + rules + out.slice(had.index + had[0].length);
}
// Each about block fitted to its words, from the save's pictures: words is a Map of slug to the height its words
// take at the most type the canvas gives them (36 px, under 36% zoom). The block takes that height, plus the room
// its words leave over the frame at FIT_Z (40 px on screen, so 40 / FIT_Z, less the 120 px under the block), within
// 120 to ABOUT_H. FIT_Z is the least zoom the words are sized for: under it they would run out of the block's top,
// so the about script takes their type down (to 60%), and under 10% the blocks hide. Then the rows of frames are
// placed again (with tight, each up to ROW_GAP under all above it), and the blocks and the lines with them. Blocks
// with no words measured keep their height.
const FIT_Z = 0.2, ABOUT_TIGHT = true;
function fitAbouts(page, words, tight) {
  const flat = blanked(page), dirs = directionsOf(page).filter((d) => [d.x, d.y, d.w, d.h].every((v) => v !== null));
  if (!dirs.length || !words.size) return page;
  const blocks = aboutsOf(page), tags = new Map(blocks.map((a) => [a.of, a.block.match(/^<aside\b[^>]*>/)[0]]));
  const room = 40 / FIT_Z - 120, height = new Map();
  for (const [slug, px] of words) if (tags.has(slug) && px > 0) height.set(slug, Math.min(ABOUT_H, Math.max(120, Math.ceil((px + room + 16) / 8) * 8)));
  // Everything else on the canvas with a place (a note, a heading): it moves with the row above it, and a row with
  // one in the gap above it is never pulled up past it.
  const area = /<div\b[^>]*\sdata-ss-canvas-area(?=[\s=>])[^>]*>/i.exec(flat);
  const from = area ? area.index + area[0].length : 0;
  const places = [...flat.slice(from).matchAll(/<([a-z][a-z0-9-]*)\b[^>]*\sdata-ss-y="(-?[\d.]+)"[^>]*>/gi)];
  const others = places.filter((m) => !/\sdata-about-of=|\sdata-round-lines(?=[\s=>])|\sdata-ss-id="direction-/.test(m[0])).map((m) => +m[2]);
  // The rows: frames whose heights overlap, as placed (a row of frames at slightly different heights is one row),
  // from the top. Each moves as one, by the same amount. The first keeps its place; each other comes up by what
  // its tallest block gives back, and with tight, up to ROW_GAP under everything above its blocks (a row without
  // one keeps the room the smallest block takes, 120 px and the 120 under it, for the canvas's label row over its
  // frames, which stays the same size on screen however far out it zooms); never so close that a block meets what
  // is above it, and never past anything else in the gap above it.
  const rows = [];
  for (const d of [...dirs].sort((a, b) => a.y - b.y)) {
    const r = rows.at(-1);
    if (r && d.y < r.bottom) { r.dirs.push(d); r.bottom = Math.max(r.bottom, d.y + d.h); } else rows.push({ top: d.y, bottom: d.y + d.h, dirs: [d] });
  }
  const ownLift = (d) => (tags.has(d.slug) && !d.view ? liftOf(tags.get(d.slug)) : 0);
  const newLift = (d) => (tags.has(d.slug) && !d.view ? (height.get(d.slug) ?? aboutH(tags.get(d.slug))) + 120 : 0);
  let total = 0, bottom = -Infinity, before = -Infinity;
  for (const r of rows) {
    const was = Math.min(...r.dirs.map((d) => d.y - ownLift(d))), now = Math.min(...r.dirs.map((d) => d.y - newLift(d)));
    const blocked = r.dirs.some((d) => newLift(d) > 0);
    let top = was - total; // its blocks' top, moved as the row above moved
    if (bottom !== -Infinity) {
      const room = blocked ? 0 : 240, between = others.some((y) => y > before && y < was);
      if (tight && !between && top - room > bottom + ROW_GAP) top = bottom + ROW_GAP + room;
      if (blocked && top < bottom + LINE_CLEAR * 2) top = bottom + LINE_CLEAR * 2;
    }
    r.shift = bottom === -Infinity ? 0 : now - top;
    total = r.shift;
    before = Math.max(before, r.bottom);
    bottom = Math.max(bottom, r.bottom - r.shift);
  }
  const shift = (y) => { let s = 0; for (const r of rows) if (r.top <= y) s = r.shift; return s; };
  // Every place on the canvas but the blocks and the lines (placed again below) moves with its row.
  let out = page;
  const edits = [];
  for (const m of places) {
    if (/\sdata-about-of=|\sdata-round-lines(?=[\s=>])/.test(m[0])) continue;
    const y = +m[2], s = shift(y);
    if (s) edits.push([from + m.index, m[0], m[0].replace(/\sdata-ss-y="[^"]*"/, ` data-ss-y="${+(y - s).toFixed(1)}"`)]);
  }
  for (const [at, was, now] of edits.reverse()) out = out.slice(0, at) + now + out.slice(at + was.length);
  // Each measured block takes its height.
  out = eachAbout(out, (block, of) => {
    if (!height.has(of)) return block;
    const open = block.match(/^<aside\b[^>]*>/)[0], h = `height:${height.get(of)}px`, st = attrOf(open, "style");
    const tag = st === null ? open.replace(/>$/, ` style="${h}">`)
      : open.replace(/\sstyle="[^"]*"/, () => ` style="${/(?:^|;)\s*height:\s*[\d.]+px/.test(st) ? st.replace(/((?:^|;)\s*)height:\s*[\d.]+px/, `$1${h}`) : `${st.replace(/;?\s*$/, "")};${h}`}"`);
    return tag + block.slice(open.length);
  });
  return roundKit(grouped(withLines(placeAbout(out))));
}
// Where something goes after the last direction: the start of the next line when nothing else is on the rest of
// its line, else right after its </section> on a line of its own (lead), so a page that closes the canvas area
// on the same line (</section></div>) keeps what is added inside the area.
function afterLast(page, all) {
  const end = all.filter((d) => !d.view).at(-1).end, nl = page.indexOf("\n", end);
  return nl >= 0 && !page.slice(end, nl).trim() ? { at: nl + 1, lead: "" } : { at: end, lead: "\n" };
}
const slugOf = (name) => name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
// The page with the new round in it, or { error }.
function rounded(page, parent, names) {
  const all = directionsOf(page), p = all.find((d) => d.slug === parent && !d.view);
  const known = all.filter((d) => !d.view).map((d) => d.slug);
  if (!p) return { error: `round: give the slug of the direction the versions come from (${known.join(", ") || "the page has none"})` };
  const unplaced = all.filter((d) => [d.x, d.y, d.w, d.h].some((v) => v === null)).map((d) => d.slug || "a section");
  if (unplaced.length) return { error: `round: ${unplaced.join(", ")} has no data-ss-frame size or no data-ss-x and data-ss-y, so a row can't go under everything: give each its frame and place first` };
  const taken = new Set(all.map((d) => d.slug)), ids = new Set([...page.matchAll(/data-ss-id="([^"]+)"/g)].map((m) => m[1]));
  const versions = [];
  for (const name of names) {
    const slug = slugOf(name);
    if (!slug) return { error: `round: "${name}" makes no slug: name each version in letters or numbers` };
    if (taken.has(slug) || ids.has(`direction-${slug}`) || versions.some((v) => v.slug === slug)) return { error: `round: a direction is already called ${slug}: give "${name}" another name` };
    // Each direction's about block is the part <slug>-about, so no slug may be another's slug and -about.
    const clash = [...taken, ...versions.map((v) => v.slug)].find((t) => slug === `${t}-about` || t === `${slug}-about`);
    if (clash) return { error: `round: "${name}" makes ${slug}, which shares a part name with ${clash}'s about block: give it another name` };
    if (here(`draw/${slug}`) && !fs.statSync(`draw/${slug}`).isDirectory()) return { error: `round: draw/${slug} is one of fold.js's own files: give "${name}" another name` };
    versions.push({ name, slug });
  }
  // The page's directions are round 1, and each round after takes the next number (a version without one counts as 2).
  const n = Math.max(1, ...all.filter((d) => d.of).map((d) => d.round || 2)) + 1;
  // A page made with about blocks gives each version one too, above it, so the row stands that much lower.
  const about = aboutsOf(page).length > 0;
  const top = Math.max(...all.map((d) => d.y + d.h)) + ROW_GAP + (about ? ABOUT_LIFT : 0), width = names.length * p.w + (names.length - 1) * FRAME_GAP;
  const left = Math.round(p.x + p.w / 2 - width / 2);
  const sections = versions.map((v, i) => `<section class="direction"${p.object ? " data-object" : ""} data-version-of="${p.slug}" data-round="${n}" data-ss-frame="${p.frame}" data-ss-section data-ss-id="direction-${v.slug}" data-ss-thing="direction/${v.slug}" data-ss-label="${esc(v.name)}" data-line="What it changes from ${p.label || p.slug}, and what that gives up." data-ss-x="${left + i * (p.w + FRAME_GAP)}" data-ss-y="${top}">
  ${cardMenu(esc(v.name))}
  <!-- part:${v.slug} --><div class="drawing" data-ss-id="${v.slug}-drawing"><h2>${esc(v.name)}</h2><p>Being drawn…</p><i></i><i></i><i></i></div><!-- /part:${v.slug} -->
</section>
`).join("\n");
  const { at, lead } = afterLast(page, all);
  let out = page.slice(0, at) + lead + "\n" + sections + page.slice(at);
  // Their about blocks go after the page's last one, where the starter keeps them, at the area's start.
  if (about) {
    const cut = aboutsOf(out)[0].end;
    out = out.slice(0, cut) + "\n\n" + versions.map((v, i) => aboutBlock(v.slug, esc(v.name), left + i * (p.w + FRAME_GAP), top, p.w).trimEnd()).join("\n\n") + out.slice(cut);
  }
  // The parent's tokens, as each version's own rule, in the page's <style> that sets them last (a part's own
  // <style>, inside its direction, is left as it is).
  const sel = `[data-ss-id="direction-${p.slug}"]`, inside = directionsOf(out);
  let tokens = [], home = null;
  for (const st of out.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi))
    if (!inside.some((d) => st.index > d.start && st.index < d.end)) for (const r of st[1].replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g))
      if (r[1].split(",").some((s) => s.trim() === sel)) {
        const decls = [...r[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+?)\s*(?:;|$)/g)].map((d) => `${d[1]}: ${d[2]};`);
        if (decls.length) { tokens = tokens.concat(decls); home = st.index + st[0].lastIndexOf("</style>"); }
      }
  if (home !== null) out = out.slice(0, home) + versions.map((v) => `  [data-ss-id="direction-${v.slug}"] { ${tokens.join(" ")} }\n`).join("") + out.slice(home);
  // A page made with an older starter gets the starter's switcher (the lines' rules are in it), so its phone tabs
  // follow the rounds.
  const kit = kitted(out);
  if (kit !== null) out = kit;
  if (!/\/\* rounds: start \*\//.test(out)) {
    const head = out.search(/<\/head>/i), style = out.indexOf("</style>");
    if (style < 0 || (head >= 0 && style > head)) return { error: "round: the page has no <style> in its <head> for the lines' rules" };
    out = out.slice(0, style) + baseHtml().match(/  \/\* rounds: start \*\/[\s\S]*?\/\* rounds: end \*\//)[0] + "\n" + out.slice(style);
  } else out = roundKit(aboutKit(out));
  const focused = withFocus(grouped(withLines(coded(out))), "all");
  if (focused === null) return { error: "round: the page has no <head> to put the canvas's focus in" };
  const codes = new Map(directionsOf(focused).map((d) => [d.slug, d.code]));
  for (const v of versions) v.code = codes.get(v.slug);
  return { page: focused, parent: { ...p, code: codes.get(p.slug) }, versions, tokens: home !== null };
}
if (cmd === "round") {
  const parent = plain("parent", argv[1]) || "", names = argv.slice(2).map((n) => plain("name", n).trim());
  if (!names.length || names.length > 5 || names.some((n) => !n)) { console.error('round: give the direction the versions come from, then each version\'s name, 1 to 5 of them: round night-watch "Bolder" "Quieter" "Wider"'); process.exit(2); }
  const page = read("work/index.html");
  if (page === null) { console.error("round: no work/index.html"); process.exit(2); }
  const made = rounded(page, parent.replace(/^direction-/, ""), names);
  if (made.error) { console.error(made.error); process.exit(2); }
  const frame = read("draw/frame.html"), framed = frame === null ? null : rounded(frame, made.parent.slug, names);
  if (framed && framed.error) { console.error(`${framed.error} (in draw/frame.html, the writer's frame)`); process.exit(2); }
  if (!rework(made.page) || (framed && !swap("draw/frame.html", framed.page))) process.exit(2);
  const list = made.versions.map((v) => `${v.code} ${v.name}`);
  const said = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0];
  console.log(`round: ${said} under ${made.parent.code} ${made.parent.label || made.parent.slug}, in a new row joined to it by lines (${made.versions.map((v) => v.slug).join(", ")}), ${made.tokens ? "each with its tokens" : `with no tokens: the page has no rule for [data-ss-id="direction-${made.parent.slug}"], so set each version's`}; the canvas shows every direction; nothing pushed`);
  process.exit(0);
}
// Its own space, only when the person asks for one in words: the page with that direction alone (its views with it),
// named after it, in a new private space. This space, its page and work/ stay as they are.
if (cmd === "copy") {
  const slug = (plain("direction", argv[1]) || "").replace(/^direction-/, ""), page = read("work/index.html");
  if (page === null) { console.error("copy: no work/index.html"); process.exit(2); }
  const all = directionsOf(page), d = all.find((x) => !x.view && x.slug === slug);
  if (!d) { console.error(`copy: give a direction on the page (${all.filter((x) => !x.view).map((x) => x.slug).join(", ") || "it has none"})`); process.exit(2); }
  let out = page;
  for (const x of all.slice().reverse()) if (x !== d && x.view !== slug) out = out.slice(0, x.start) + out.slice(x.end).replace(/^\n/, "");
  out = eachAbout(out, (b, of) => (of === slug ? b : ""));
  const name = (d.label || slug).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  out = titled(out.replace(LINES, ""), name);
  out = withFocus(out, `direction-${slug}`) || out;
  const dir = `draw/_copy/${slug}`;
  if (within(dir)) fs.rmSync(dir, { recursive: true, force: true });
  mkdir(dir);
  if (!write(`${dir}/index.html`, out)) process.exit(2);
  let j;
  try { const r = run(["deploy", dir, "--title", name, ...MADE_WITH, "--json"]); j = JSON.parse(r.slice(r.indexOf("{"))); }
  catch (e) { console.error(`copy: the new space wasn't made: ${String(e.stderr || e.message || e).trim().split("\n").pop()}`); process.exit(1); }
  console.log(`copy: ${name} alone in a new space, private: ${(j.space || {}).url || (j.space || {}).id}; this space is as it was`);
  process.exit(0);
}
if (cmd === "push") {
  nameParts();
  const page = read("work/index.html");
  if (page === null) { console.error("push: no work/index.html"); process.exit(2); }
  const ok = push("--html", page);
  console.log(ok ? `pushed the page (${page.length} bytes)` : "push refused: see draw/fold.log");
  process.exit(ok ? 0 : 1);
}
if (cmd === "brief") {
  const until = Date.now() + 100000;
  let b;
  while (!/end brief/.test((b = read("draw/BRIEF.md")) || "") && Date.now() < until) sleep(1000);
  console.log(/end brief/.test(b || "") ? b : "no brief yet: run brief again");
  process.exit(0);
}
if (cmd === "save" || cmd === "stop") { plain("message", argv[1]); plain("status", argv[2]); }
const crc32 = require("zlib").crc32 || ((b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; }); // Node < 22.2
// Why bytes aren't a whole PNG a person can look at, or null when they are: the signature, every chunk's
// length and CRC, IHDR first and well formed, image data that inflates to exactly what that size needs with
// a known filter on every row, and IEND. Only the one form the renderer sends and this file can read is taken:
// 8-bit RGB or RGBA, not interlaced. Any other form is refused by name, even a valid one.
function pngBad(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "not a PNG";
  let pos = 8, head = null, end = false;
  const idat = [];
  while (pos < buf.length && !end) {
    if (pos + 12 > buf.length) return "cut short";
    const len = buf.readUInt32BE(pos), kind = buf.toString("latin1", pos + 4, pos + 8);
    if (pos + 12 + len > buf.length) return "cut short";
    if (buf.readUInt32BE(pos + 8 + len) !== crc32(buf.subarray(pos + 4, pos + 8 + len))) return `a damaged ${kind} chunk`;
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (!head && kind !== "IHDR") return "a PNG without its header first";
    if (kind === "IHDR") head = data; else if (kind === "IDAT") idat.push(data); else if (kind === "IEND") end = true;
    pos += 12 + len;
  }
  if (!end) return "a PNG without its end";
  const w = head.length === 13 ? head.readUInt32BE(0) : 0, h = head.length === 13 ? head.readUInt32BE(4) : 0;
  if (!w || !h || head[10] || head[11] || head[12] > 1) return "a PNG with an unreadable header";
  const ch = { 2: 3, 6: 4 }[head[9]];
  if (head[8] !== 8 || !ch) return `a PNG at ${head[8]} bits, colour type ${head[9]}: only 8-bit RGB or RGBA is taken`;
  if (head[12]) return "an interlaced PNG: only one that isn't is taken";
  if (!idat.length) return "a PNG with no image";
  let raw;
  try { raw = require("zlib").inflateSync(Buffer.concat(idat)); } catch { return "a PNG whose image won't unpack"; }
  const row = w * ch + 1;
  if (raw.length !== h * row) return "a PNG whose image is the wrong size";
  for (let y = 0; y < h; y++) if (raw[y * row] > 4) return "a PNG with an unknown row filter";
  return null;
}
// A PNG's pixels: 8-bit RGB or RGBA, not interlaced (the form pngBad takes). { w, h, bpp, px } with rows unfiltered.
function pngPixels(buf) {
  const idat = [];
  let w = 0, h = 0, type = -1, pos = 8;
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos), kind = buf.toString("latin1", pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[8] === 8 && !data[12] ? data[9] : -1; }
    else if (kind === "IDAT") idat.push(data);
    else if (kind === "IEND") break;
    pos += 12 + len;
  }
  const bpp = { 2: 3, 6: 4 }[type];
  const raw = require("zlib").inflateSync(Buffer.concat(idat)), row = w * bpp, px = Buffer.alloc(h * row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], src = raw.subarray(y * (row + 1) + 1), at = y * row;
    for (let x = 0; x < row; x++) {
      const a = x >= bpp ? px[at + x - bpp] : 0, b = y ? px[at - row + x] : 0, c = y && x >= bpp ? px[at - row + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[at + x] = src[x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    }
  }
  return { w, h, bpp, px };
}
// RGB pixels at most `max` px on the long side, averaged down (box filter), any alpha laid on white.
function shrunk({ w, h, bpp, px }, max) {
  const k = Math.min(1, max / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), out = Buffer.alloc(W * H * 3);
  for (let Y = 0; Y < H; Y++) {
    const y0 = Math.floor(Y * h / H), y1 = Math.max(y0 + 1, Math.floor((Y + 1) * h / H));
    for (let X = 0; X < W; X++) {
      const x0 = Math.floor(X * w / W), x1 = Math.max(x0 + 1, Math.floor((X + 1) * w / W));
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * bpp, a = bpp === 4 ? px[i + 3] / 255 : 1;
        r += px[i] * a + 255 * (1 - a); g += px[i + 1] * a + 255 * (1 - a); b += px[i + 2] * a + 255 * (1 - a); n++;
      }
      const o = (Y * W + X) * 3;
      out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(b / n);
    }
  }
  return { w: W, h: H, rgb: out };
}
// A JPEG's 64 coefficients in the order they are sent (zigzag): ZZ[k] is the k-th one's place in its 8 × 8 block.
const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
// The 8-point DCT's basis, scaled so it is its own inverse's transpose: DCT8[x * 8 + u] = C(u) / 2 · cos((2x + 1)uπ / 16).
const DCT8 = []; for (let x = 0; x < 8; x++) for (let u = 0; u < 8; u++) DCT8[x * 8 + u] = Math.cos((2 * x + 1) * u * Math.PI / 16) * (u ? 0.5 : 0.5 * Math.SQRT1_2);
// A baseline JPEG (4:2:0, the standard Huffman tables) of RGB pixels, at a quality from 1 to 100; with `restart`,
// a restart marker after every that many 16 × 16 blocks, as some cameras and tools write them.
function jpeg({ w, h, rgb }, quality, restart = 0) {
  const LQ = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
  const CQ = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, ...Array(32).fill(99)];
  const s = quality < 50 ? 5000 / quality : 200 - quality * 2;
  const q = (t) => t.map((v) => Math.min(255, Math.max(1, Math.floor((v * s + 50) / 100))));
  const lq = q(LQ), cq = q(CQ);
  const H = (bits, vals) => ({ bits, vals });
  const DCL = H([0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const DCC = H([0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const ACL = H([0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d], Buffer.from("01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa", "hex"));
  const ACC = H([0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77], Buffer.from("000102031104052131061241510761711322328108144291a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa", "hex"));
  const codes = (t) => { const c = {}; let code = 0, k = 0; for (let len = 1; len <= 16; len++) { for (let i = 0; i < t.bits[len - 1]; i++) c[t.vals[k++]] = [code++, len]; code <<= 1; } return c; };
  const dcl = codes(DCL), dcc = codes(DCC), acl = codes(ACL), acc = codes(ACC);
  const out = [];
  let acc32 = 0, nbits = 0;
  const put = (code, len) => { for (let i = len - 1; i >= 0; i--) { acc32 = (acc32 << 1) | ((code >> i) & 1); if (++nbits === 8) { out.push(acc32); if (acc32 === 0xff) out.push(0); acc32 = 0; nbits = 0; } } };
  const COS = DCT8;
  const tmp = new Float64Array(64), co = new Float64Array(64);
  // One 8 × 8 block: the 2-D DCT (rows, then columns), quantized, then coded against the last DC.
  function block(b, qt, dc, ac, prev) {
    for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let t = 0; for (let x = 0; x < 8; x++) t += b[y * 8 + x] * COS[x * 8 + u]; tmp[y * 8 + u] = t; }
    for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let t = 0; for (let y = 0; y < 8; y++) t += tmp[y * 8 + u] * COS[y * 8 + v]; co[v * 8 + u] = t; }
    const z = new Int32Array(64);
    for (let i = 0; i < 64; i++) z[i] = Math.round(co[ZZ[i]] / qt[ZZ[i]]);
    const bitsOf = (v) => { let a = Math.abs(v), n = 0; while (a) { n++; a >>= 1; } return n; };
    const val = (v, n) => (v >= 0 ? v : v + (1 << n) - 1);
    const d = z[0] - prev, dn = bitsOf(d);
    put(...dc[dn]); if (dn) put(val(d, dn), dn);
    let run = 0;
    for (let i = 1; i < 64; i++) {
      if (!z[i]) { run++; continue; }
      while (run > 15) { put(...ac[0xf0]); run -= 16; }
      const n = bitsOf(z[i]);
      put(...ac[(run << 4) | n]); put(val(z[i], n), n); run = 0;
    }
    if (run) put(...ac[0]);
    return z[0];
  }
  const at = (x, y) => (Math.min(y, h - 1) * w + Math.min(x, w - 1)) * 3;
  const Yb = new Float64Array(64), Cb = new Float64Array(64), Cr = new Float64Array(64);
  let py = 0, pb = 0, pr = 0, mcu = 0;
  for (let my = 0; my < h; my += 16) for (let mx = 0; mx < w; mx += 16) {
    if (restart && mcu && mcu % restart === 0) { if (nbits) put((1 << (8 - nbits)) - 1, 8 - nbits); out.push(0xff, 0xd0 + ((mcu / restart - 1) & 7)); py = pb = pr = 0; }
    mcu++;
    for (const [ox, oy] of [[0, 0], [8, 0], [0, 8], [8, 8]]) {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = at(mx + ox + x, my + oy + y); Yb[y * 8 + x] = 0.299 * rgb[i] + 0.587 * rgb[i + 1] + 0.114 * rgb[i + 2] - 128; }
      py = block(Yb, lq, dcl, acl, py);
    }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      let cb = 0, cr = 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = at(mx + x * 2 + dx, my + y * 2 + dy), r = rgb[i], g = rgb[i + 1], b = rgb[i + 2]; cb += -0.168736 * r - 0.331264 * g + 0.5 * b; cr += 0.5 * r - 0.418688 * g - 0.081312 * b; }
      Cb[y * 8 + x] = cb / 4; Cr[y * 8 + x] = cr / 4;
    }
    pb = block(Cb, cq, dcc, acc, pb);
    pr = block(Cr, cq, dcc, acc, pr);
  }
  if (nbits) put((1 << (8 - nbits)) - 1, 8 - nbits);
  const seg = (m, data) => Buffer.concat([Buffer.from([0xff, m, (data.length + 2) >> 8, (data.length + 2) & 255]), Buffer.from(data)]);
  const dht = (cls, t) => [cls, ...t.bits, ...t.vals];
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    seg(0xe0, [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    seg(0xdb, [0, ...ZZ.map((i) => lq[i]), 1, ...ZZ.map((i) => cq[i])]),
    seg(0xc0, [8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]),
    seg(0xc4, [...dht(0x00, DCL), ...dht(0x10, ACL), ...dht(0x01, DCC), ...dht(0x11, ACC)]),
    ...(restart ? [seg(0xdd, [restart >> 8, restart & 255])] : []),
    seg(0xda, [3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0]),
    Buffer.from(out),
    Buffer.from([0xff, 0xd9]),
  ]);
}
// A baseline JPEG's pixels, as { w, h, bpp: 3, px } (the form shrunk takes), or a string saying why they can't be had.
// Only the kind image tools send is read: 8-bit, Huffman coded, in one scan, grey or YCbCr at any sampling up to
// 2 × 2, with or without restart markers. A progressive or other kind is refused by name.
function jpegPixels(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return "not a JPEG";
  const qt = [], dc = [], ac = [];
  let pos = 2, frame = null, ri = 0, scan = null, turn = 1;
  // A Huffman table as the decoder walks it: for each code length, the last code of that length and where its values start.
  const huff = (bits, vals) => { const max = new Int32Array(17).fill(-1), off = new Int32Array(17); let code = 0, k = 0; for (let l = 1; l <= 16; l++) { off[l] = k - code; k += bits[l - 1]; code += bits[l - 1]; if (bits[l - 1]) max[l] = code - 1; code <<= 1; } return { max, off, vals }; };
  while (!scan) {
    if (pos + 4 > buf.length) return "cut short";
    if (buf[pos] !== 0xff) return "a damaged JPEG";
    const m = buf[pos + 1];
    if (m === 0xff) { pos++; continue; }
    if (m === 0xd9) return "a JPEG with no image";
    const len = buf.readUInt16BE(pos + 2), d = buf.subarray(pos + 4, pos + 2 + len);
    if (len < 2 || pos + 2 + len > buf.length) return "cut short";
    if (m === 0xdb) for (let i = 0; i < d.length;) { const wide = d[i] >> 4, t = new Int32Array(64); for (let k = 0; k < 64; k++) t[ZZ[k]] = wide ? d.readUInt16BE(i + 1 + 2 * k) : d[i + 1 + k]; qt[d[i] & 15] = t; i += 1 + 64 * (wide ? 2 : 1); }
    else if (m === 0xc4) for (let i = 0; i < d.length;) { const bits = d.subarray(i + 1, i + 17), n = bits.reduce((a, b) => a + b, 0); (d[i] >> 4 ? ac : dc)[d[i] & 15] = huff(bits, d.subarray(i + 17, i + 17 + n)); i += 17 + n; }
    else if (m === 0xdd) ri = d.readUInt16BE(0);
    else if (m === 0xe1 && d.toString("latin1", 0, 6) === "Exif\0\0") turn = exifOrientation(d.subarray(6));
    else if (m === 0xc0 || m === 0xc1) {
      if (d[0] !== 8) return `a ${d[0]}-bit JPEG: only 8-bit is taken`;
      frame = { h: d.readUInt16BE(1), w: d.readUInt16BE(3), comps: [] };
      for (let k = 0; k < d[5]; k++) frame.comps.push({ id: d[6 + 3 * k], hs: d[7 + 3 * k] >> 4, vs: d[7 + 3 * k] & 15, q: d[8 + 3 * k] });
    } else if (m === 0xc2 || m === 0xc6 || m === 0xca || m === 0xce) return "a progressive JPEG: only a baseline one is taken";
    else if (m >= 0xc3 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return "a JPEG of a kind this can't read (lossless or arithmetic coded): only a baseline one is taken";
    else if (m === 0xda) scan = d;
    pos += 2 + len;
  }
  if (!frame || !frame.w || !frame.h) return "a JPEG with no frame before its image";
  const cs = frame.comps;
  if (cs.length !== 1 && cs.length !== 3) return `a JPEG of ${cs.length} colour channels: only grey or colour (YCbCr) is taken`;
  if (scan[0] !== cs.length) return "a JPEG in several scans: only one scan is taken";
  if (cs.length === 1) cs[0].hs = cs[0].vs = 1;
  for (let k = 0; k < cs.length; k++) {
    const c = cs.find((x) => x.id === scan[1 + 2 * k]);
    if (!c) return "a damaged JPEG";
    Object.assign(c, { dc: dc[scan[2 + 2 * k] >> 4], ac: ac[scan[2 + 2 * k] & 15], t: qt[c.q], pred: 0 });
    if (!c.dc || !c.ac || !c.t || c.hs < 1 || c.hs > 2 || c.vs < 1 || c.vs > 2) return "a JPEG whose tables or sampling this can't read";
  }
  const grey = cs.length === 1;
  const order = cs.map((_, k) => cs.find((x) => x.id === scan[1 + 2 * k])); // the scan's order
  const hmax = Math.max(...cs.map((c) => c.hs)), vmax = Math.max(...cs.map((c) => c.vs));
  const mx = Math.ceil(frame.w / (8 * hmax)), my = Math.ceil(frame.h / (8 * vmax));
  for (const c of cs) { c.W = mx * c.hs * 8; c.plane = new Uint8Array(c.W * my * c.vs * 8); }
  // The coded bits: a 0xff byte is followed by a 0 (dropped); at a marker the data has ended, so only zeros follow.
  let p = pos, cur = 0, nb = 0, past = 0;
  const bit = () => {
    if (!nb) {
      if (p + 1 < buf.length && !(buf[p] === 0xff && buf[p + 1] !== 0)) { cur = buf[p++]; if (cur === 0xff) p++; }
      else { cur = 0; if (++past > 1024) throw new Error("cut short"); }
      nb = 8;
    }
    return (cur >> --nb) & 1;
  };
  const read = (n) => { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | bit(); return v; };
  const ext = (v, n) => (n && v < 1 << (n - 1) ? v - (1 << n) + 1 : v);
  const code = (t) => { let c = 0; for (let l = 1; l <= 16; l++) { c = (c << 1) | bit(); if (c <= t.max[l]) return t.vals[c + t.off[l]]; } throw new Error("a damaged JPEG"); };
  const co = new Float64Array(64), tmp = new Float64Array(64);
  // One 8 × 8 block into its channel's plane at (bx, by): its coefficients, then the inverse DCT (rows, then columns).
  function block(c, bx, by) {
    co.fill(0);
    const s = code(c.dc);
    c.pred += ext(read(s), s);
    co[0] = c.pred * c.t[0];
    for (let k = 1; k < 64;) {
      const rs = code(c.ac), r = rs >> 4, n = rs & 15;
      if (!n) { if (r !== 15) break; k += 16; continue; }
      k += r;
      if (k > 63) throw new Error("a damaged JPEG");
      co[ZZ[k]] = ext(read(n), n) * c.t[ZZ[k]];
      k++;
    }
    for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) { let t = 0; for (let u = 0; u < 8; u++) t += co[v * 8 + u] * DCT8[x * 8 + u]; tmp[v * 8 + x] = t; }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      let t = 128; for (let v = 0; v < 8; v++) t += tmp[v * 8 + x] * DCT8[y * 8 + v];
      c.plane[(by * 8 + y) * c.W + bx * 8 + x] = t < 0 ? 0 : t > 255 ? 255 : Math.round(t);
    }
  }
  try {
    // One channel alone is sent block by block over the image; several, a unit of each channel's blocks at a time.
    const ux = grey ? Math.ceil(frame.w / 8) : mx, uy = grey ? Math.ceil(frame.h / 8) : my;
    for (let n = 0; n < ux * uy; n++) {
      if (ri && n && n % ri === 0) {
        nb = 0; past = 0;
        if (buf[p] === 0xff && buf[p + 1] >= 0xd0 && buf[p + 1] <= 0xd7) p += 2; else return "a damaged JPEG (a restart marker missing)";
        for (const c of cs) c.pred = 0;
      }
      const ox = n % ux, oy = Math.floor(n / ux);
      for (const c of order) for (let v = 0; v < c.vs; v++) for (let h = 0; h < c.hs; h++) block(c, ox * c.hs + h, oy * c.vs + v);
    }
  } catch (e) { return e.message; }
  const { w, h } = frame, px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = (c) => c.plane[Math.floor(y * c.vs / vmax) * c.W + Math.floor(x * c.hs / hmax)];
    const o = (y * w + x) * 3, Y = at(cs[0]);
    if (grey) { px[o] = px[o + 1] = px[o + 2] = Y; continue; }
    const cb = at(cs[1]) - 128, cr = at(cs[2]) - 128, clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
    px[o] = clamp(Y + 1.402 * cr); px[o + 1] = clamp(Y - 0.344136 * cb - 0.714136 * cr); px[o + 2] = clamp(Y + 1.772 * cb);
  }
  return upright({ w, h, bpp: 3, px }, turn);
}
// A JPEG's EXIF orientation (1 to 8; 1 when it has none or it can't be read), from its TIFF block.
function exifOrientation(t) {
  try {
    const le = t[0] === 0x49, u16 = (o) => (le ? t.readUInt16LE(o) : t.readUInt16BE(o)), ifd = le ? t.readUInt32LE(4) : t.readUInt32BE(4);
    for (let i = 0, n = u16(ifd); i < n; i++) if (u16(ifd + 2 + 12 * i) === 0x0112) { const o = u16(ifd + 2 + 12 * i + 8); return o >= 1 && o <= 8 ? o : 1; }
  } catch {}
  return 1;
}
// Pixels turned and flipped as EXIF orientation o says a viewer shows them, so a resize keeps a portrait upright.
function upright({ w, h, bpp, px }, o) {
  if (o === 1) return { w, h, bpp, px };
  const swap = o >= 5, W = swap ? h : w, H = swap ? w : h, out = Buffer.alloc(W * H * bpp);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [sx, sy] = [null, [x, y], [w - 1 - x, y], [w - 1 - x, h - 1 - y], [x, h - 1 - y], [y, x], [y, h - 1 - x], [w - 1 - y, h - 1 - x], [w - 1 - y, x]][o];
    px.copy(out, (y * W + x) * bpp, (sy * w + sx) * bpp, (sy * w + sx + 1) * bpp);
  }
  return { w: W, h: H, bpp, px: out };
}
// A phone picture is one strip, often 6,000 px tall, which shrinks to a sliver when viewed whole: cut it into
// columns at most 1,400 px tall, side by side, so it reads near full size. 8-bit RGB or RGBA PNGs only.
function columns(file, tall = 1400, gap = 24) {
  const buf = fs.readFileSync(file);
  if (pngBad(buf)) return;
  const { w, h, bpp, px } = pngPixels(buf), row = w * bpp, type = bpp === 4 ? 6 : 2;
  if (h <= tall) return;
  const n = Math.ceil(h / tall), W = n * w + (n - 1) * gap, line = W * bpp + 1, out = Buffer.alloc(tall * line, 0xdd);
  for (let y = 0; y < tall; y++) {
    out[y * line] = 0;
    for (let i = 0; i < n; i++) if (i * tall + y < h) px.copy(out, y * line + 1 + i * (w + gap) * bpp, (i * tall + y) * row, (i * tall + y + 1) * row);
  }
  const chunk =(kind, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(kind, 4, "latin1"); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(tall, 4); head[8] = 8; head[9] = type;
  fs.writeFileSync(file, Buffer.concat([buf.subarray(0, 8), chunk("IHDR", head), chunk("IDAT", require("zlib").deflateSync(out)), chunk("IEND", Buffer.alloc(0))]));
}
// A product's own font file (a repo's woff2), into the page as an @font-face with a data URI: the space works offline
// and the pictures draw the face, where a font named only by its family falls back on a screen without it.
if (cmd === "font") {
  const from = argv[1] && path.resolve(CALLED_FROM, argv[1]), family = (argv[2] || "").trim(), weight = argv[3] || "400", italic = argv[4] === "italic";
  if (!from || !family || /["'\\<>;{}]/.test(family) || !/^([1-9]00|[1-9]00 [1-9]00)$/.test(weight)) { console.error('font: give the file and its family, then its weight (400, or a range 100 900) and italic if it is: font app/fonts/CalSans-SemiBold.woff2 "Cal Sans" 600'); process.exit(2); }
  let st;
  try { st = fs.lstatSync(from); } catch { console.error(`font: no file ${from}`); process.exit(2); }
  if (!st.isFile()) { console.error(`font: ${from} is not a file (a link or a folder)`); process.exit(2); }
  if (st.size > 400 * 1024) { console.error(`font: ${from} is ${Math.round(st.size / 1024)} KB, over 400 KB: use the WOFF2 the app ships, or one weight of it`); process.exit(2); }
  const buf = fs.readFileSync(from), sig = buf.toString("latin1", 0, 4);
  const kind = buf.length < 12 ? null : sig === "wOF2" ? ["woff2", "font/woff2"] : sig === "wOFF" ? ["woff", "font/woff"] : sig === "OTTO" ? ["opentype", "font/otf"] : buf.readUInt32BE(0) === 0x10000 || sig === "true" ? ["truetype", "font/ttf"] : null;
  if (!kind) { console.error(`font: ${from} is not a WOFF2, WOFF, TTF or OTF file`); process.exit(2); }
  const rule = `@font-face { font-family: "${family}"; src: url(data:${kind[1]};base64,${buf.toString("base64")}) format("${kind[0]}"); font-weight: ${weight}; font-style: ${italic ? "italic" : "normal"}; font-display: swap; }`;
  const key = `/* font: ${family} ${weight} ${italic ? "italic" : "normal"} */`;
  const put = (html) => {
    const block = /<style data-ss-id="ss-fonts">([\s\S]*?)<\/style>/.exec(html);
    const kept = block ? block[1].split("\n").filter((l) => l.trim() && !l.startsWith(key)) : [];
    const css = `<style data-ss-id="ss-fonts">\n${[...kept, `${key} ${rule}`].join("\n")}\n</style>`;
    return block ? html.slice(0, block.index) + css + html.slice(block.index + block[0].length) : html.replace(/<\/head>/i, () => `${css}\n</head>`);
  };
  // A read can't bring back a file over 1 MB: the page with its fonts stays under 900 KB, so a revision can still read it.
  const PAGE = 900 * 1024, page = read("work/index.html");
  if (page !== null && Buffer.byteLength(put(page)) > PAGE) { console.error(`font: the page would be ${Math.round(Buffer.byteLength(put(page)) / 1024)} KB with it, over the ${PAGE / 1024} KB a revision can still read back: use fewer weights, or the app's WOFF2 of this one`); process.exit(2); }
  let done = 0;
  for (const f of ["work/index.html", "draw/frame.html"]) {
    const p = read(f);
    if (p === null || !/<\/head>/i.test(p)) continue;
    if (!(f === "work/index.html" ? rework(put(p)) : swap(f, put(p)))) process.exit(2);
    done++;
  }
  if (!done) { console.error("font: no page here yet (work/index.html): run start first"); process.exit(2); }
  console.log(`font: "${family}" ${weight}${italic ? " italic" : ""} (${Math.round(buf.length / 1024)} KB ${kind[0]}) in the page's head; name it first in the stacks that use it, as in --font-display: "${family}", <the stack you had>; the next push or save carries it`);
  process.exit(0);
}
// An image an image tool made, into work/assets/ as a JPEG small enough for a save to carry and a read to bring
// back (the store answers a read with files under 1 MB each): a PNG, or a JPEG over the limit, is shrunk and made
// a JPEG here, with no other program (turned upright first, as its EXIF orientation says); a JPEG or WebP is taken
// as it is, if it is small enough already.
// With --make, Spacesheep makes it first (`images generate`, on the person's own Gemini key): for an agent with no
// image tool of its own. A refusal (no key, a prompt it won't draw) makes nothing, and says the direction goes on.
// Its picture is kept byte for byte up to 768 KB (under the 1 MB a read gives, with room), so the content
// credentials signed into it stay; only a bigger one is made smaller, which drops them.
const ASPECTS = ["3:2", "2:3", "4:3", "3:4", "16:9", "9:16", "1:1", "21:9"];
if (cmd === "image") {
  const slug = argv[1];
  let from = argv[2] && path.resolve(CALLED_FROM, argv[2]), made = null;
  if (argv[2] === "--make") {
    const prompt = plain("prompt", argv[3]), aspect = argv[4] === "--aspect" ? argv[5] : "3:2";
    const shape = argv.length === 4 || (argv.length === 6 && argv[4] === "--aspect");
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug || "") || !(prompt || "").trim() || prompt.length > 2000 || !shape || !ASPECTS.includes(aspect)) {
      console.error(`image: give the direction's slug and what to draw, in one sentence of at most 2,000 characters: image night-watch --make "<subject, setting, light, lens, palette>, no text, logos or watermark" [--aspect ${ASPECTS.join("|")}] (3:2 when left out)`);
      process.exit(2);
    }
    mkdir("draw/made");
    made = `draw/made/${slug}-${Date.now()}.jpg`;
    if (!within(made)) { refuse(made); process.exit(2); }
    console.log(`image: asking Spacesheep for ${slug}'s picture (${aspect}), about 15 s`);
    try { run(["images", "generate", "--prompt", prompt, "--aspect-ratio", aspect, "-o", made], { timeout: 180000 }); }
    catch (e) {
      log(`image --make ${slug}: refused: ${why(e)}`);
      console.error(`image: no picture made for ${slug}: ${why(e)}\nnothing was added: the direction goes on without it, in type, colour and shape (references/directions.md, "Images")`);
      process.exit(2);
    }
    log(`image --make ${slug}: made ${made}`);
    from = path.resolve(made);
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug || "") || !from) { console.error("image: give the direction's slug and the image's file: image night-watch /path/to/image.png (or --make \"<what to draw>\")"); process.exit(2); }
  let st, buf;
  try { st = fs.lstatSync(from); } catch { console.error(`image: no file ${from}`); process.exit(2); }
  if (!st.isFile()) { console.error(`image: ${from} is not a file (a link or a folder)`); process.exit(2); }
  if (st.size > 40 << 20) { console.error(`image: ${from} is ${Math.round(st.size / 1048576)} MB: an image from an image tool is under 40 MB`); process.exit(2); }
  buf = fs.readFileSync(from);
  const LIMIT = 400 * 1024, KEEP = made ? 768 * 1024 : LIMIT;
  const kind = buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "png" : buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff ? "jpg" : buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP" ? "webp" : null;
  if (!kind) { console.error(`image: ${from} is not a PNG, JPEG or WebP`); process.exit(2); }
  let out = buf, ext = kind, size = "";
  if (kind === "png" || (kind === "jpg" && buf.length > KEEP)) {
    const p = kind === "png" ? pngBad(buf) || pngPixels(buf) : jpegPixels(buf);
    if (typeof p === "string") { console.error(`image: ${from} is ${p}`); process.exit(2); }
    for (const [max, q] of [[1600, 80], [1600, 70], [1280, 70], [1024, 65]]) {
      const s = shrunk(p, max);
      out = jpeg(s, q); ext = "jpg"; size = ` ${s.w} × ${s.h}`;
      if (out.length <= LIMIT) break;
    }
  }
  const most = out === buf ? KEEP : LIMIT;
  if (out.length > most) { console.error(`image: ${from} is ${Math.round(out.length / 1024)} KB as a ${ext.toUpperCase()}, over ${most / 1024} KB: ask the image tool for a PNG or JPEG, which this makes smaller`); process.exit(2); }
  mkdir("work/assets");
  let n = 1;
  while (["jpg", "webp", "png"].some((e) => here(`work/assets/${slug}-${n}.${e}`))) n++;
  const name = `${slug}-${n}.${ext}`;
  if (!within(`work/assets/${name}`)) { refuse(`work/assets/${name}`); process.exit(2); }
  fs.writeFileSync(`work/assets/${name}`, out);
  if (made) fs.rmSync(made, { force: true });
  const dims = size ? size.trim().split(" × ") : null;
  console.log(`image: work/assets/${name}${size} (${Math.round(out.length / 1024)} KB)\nin a part: <img src="assets/${name}" alt="<what it shows>"${dims ? ` width="${dims[0]}" height="${dims[1]}"` : ""}> with <span class="k-sample">Generated photograph</span> (or illustration) beside it\nit shows on the page once a save carries it: the frame's save, or the next`);
  process.exit(0);
}
if (cmd === "save" && !bg) {
  if (!argv[1]) { console.error('save: give a message, e.g. save "Three directions" "All three are up"'); process.exit(2); }
  const j = launchable("save", "save");
  if (j.state === "open") { console.error(`save: the last save (run ${j.id}) may still be running: ${j.why}. Nothing started; fold.js wait shows when it ends`); process.exit(1); }
  if (!work()) process.exit(2);
  nameParts();
  const run = begin("save", "draw/save.log", (id) => `save started (run ${id})\n`);
  console.log(`saving in the background (run ${run}): "${argv[1]}"${argv[3] === "pictures" ? ", then pictures" : ""}; fold.js wait shows how it ended`);
  const note = idle();
  if (note) console.log(note);
  process.exit(0);
}
if (cmd === "save") {
  const me = job("save");
  if (me.id !== THIS_RUN) process.exit(2); // not the save on record
  DEADLINE = me.deadline;
  process.on("exit", () => ack("save", "ended"));
  const say = (l) => console.log(`${new Date().toISOString().slice(11, 19)} ${l}`);
  const end = (l) => { say(l); ack("save", l); };
  (async () => {
    if (job("writer").state !== "open") {
      const f = foldOnce("before the save");
      if (f.refused) return end(`save failed: ${f.refused}`);
      if (f.line) say(f.line);
    }
    // A page from before the canvas area gets it now, with the starter's switcher, so this save puts it on the canvas.
    for (const f of ["work/index.html", "draw/frame.html"]) {
      const p = read(f);
      if (p === null || areaed(p) === p) continue;
      if (f === "work/index.html" ? rework(kitted(p) || areaed(p)) : swap(f, kitted(p) || areaed(p))) say(`${f}: its directions are now in the canvas area, in place of the whole-page canvas meta`);
    }
    // A save with pictures measures with the starter's layout check: a page with an older one (between its marks)
    // gets it now, so its pictures measure what this fold.js reads (its about blocks' words too).
    if (argv[3] === "pictures") {
      const p = read("work/index.html"), check = /\/\* check: start \*\/[\s\S]*?\/\* check: end \*\//, nowCheck = baseHtml().match(check)[0];
      if (p && check.test(p) && p.match(check)[0] !== nowCheck) say(rework(p.replace(check, () => nowCheck)) ? "layout check: the starter's, in place of the page's older one" : "layout check not brought up to date: the page couldn't be written");
    }
    const sent = read("work/index.html") || "", shown = held(sent);
    const d = deploy(argv[1]);
    if (!d.ok) return end(unsaved(d));
    card("down");
    // The same files as the newest version: no version is made, and the history keeps that one's name, so say which.
    if (d.lines.some((l) => /Already live/.test(l))) { const h = history(1), v = h.all && h.all[0]; say(`unchanged: ${v ? `version "${v.label || v.id}"` : "the newest version"} already holds this page, so no version "${argv[1]}" was made`); }
    else say(`saved: ${d.lines.filter((l) => /Updated|Created|Merged|⇄|^Saved as version/.test(l)).join(" ") || "ok"}`);
    // Every push must happen, or the save didn't do what it says: it ends "incomplete", never "done".
    // The status first: a deploy takes the page's work card down as done, so mid-run it goes straight back up.
    // The page goes again only if it changed during the upload (a writer's push), or the save carried an image a
    // push held back: the same page again would only mark the saved version live.
    let missed = 0;
    const one = drawnInOneGo(read("work/index.html"));
    if (one) say("no part's status reached the person: the directions were drawn in work/index.html, not as parts (references/build.md, steps 2 to 4), so this status names them");
    const status = one ? `${one}${argv[2] ? `. ${argv[2]}` : ""}`.slice(0, 200) : argv[2];
    if (status) say(push("--status", status) ? `status: ${status}` : (missed++, "status push didn't happen (draw/fold.log)"));
    const now = read("work/index.html") || "";
    if (now !== sent || held(now) !== shown) say(push("--html", now) ? `pushed the page again: ${now !== sent ? "it changed during the save" : "its images are saved now"}` : (missed++, "page push didn't happen (draw/fold.log)"));
    if (lost) return end(`save stopped: ${lost}`);
    if (missed) return end(`save incomplete: saved, but ${missed === 1 ? "a push" : `${missed} pushes`} didn't happen`);
    if (argv[3] !== "pictures") return end("save done");
    // Each whole direction at 1440 and at 390 px wide, from the page with ?ss-check: the starter's script then
    // measures the direction as it is drawn, and each layout fault comes back named in the picture's answer.
    // A device view (data-view-of) is drawn for one width, its frame's, so it gets that one picture.
    const saved = read("work/index.html") || "";
    const slugs = [...new Set([...saved.matchAll(/data-ss-id="direction-([a-z0-9-]+)"/g)].map((m) => m[1]))];
    // A view, a phone or tablet screen, or a frame of a set size is drawn for one width, its frame's: one picture.
    const sizes = new Map(), opens = new Map();
    for (const [tag, d] of saved.matchAll(/<section\b[^>]*data-ss-id="direction-([a-z0-9-]+)"[^>]*>/g)) {
      if (sizes.has(d)) continue;
      opens.set(d, tag);
      const f = (tag.match(/\sdata-ss-frame="([^"]*)"/) || [])[1] || "";
      if (!/\sdata-view-of="[^"]+"/.test(tag) && !/^(phone|tablet|\d{3,4}x\d+)$/.test(f)) continue;
      sizes.set(d, [{ phone: 390, tablet: 820 }[f] || Math.min(Math.max(+(f.match(/^(\d{3,4})x\d+$/) || [])[1] || 390, 320), 1920)]);
    }
    const widths = (d) => sizes.get(d) || [1440, 390];
    // A prototype's flow is pictured in each state the Prototype bar offers: each screen once more for every value
    // of each switch or choice but the one it opens on (<slug>-<token>-<value>-390.png), the page told which by its address.
    const faults = new Map(), notes = new Set(), aboutWords = new Map();
    let unfitted = false;
    // A page whose check script predates states (it reads no ss-state) would picture each as it opens: none is taken.
    const states = [], STATES = 48;
    let statesLeft = [];
    if (isFlow(directionsOf(saved))) {
      for (const m of saved.matchAll(/<input\b[^>]*\sdata-var="--([a-z0-9-]+)"[^>]*>/g)) {
        const kind = attrOf(m[0], "data-kind"), n = kind === "choice" ? (attrOf(m[0], "data-options") || "").split("|").length : kind === "switch" ? 2 : 0;
        for (const d of slugs) {
          const tag = opens.get(d) || "", own = attrOf(tag, `data-${m[1]}`) ?? ((tag.match(new RegExp(`--${m[1]}:\\s*(\\d+)`)) || [])[1]) ?? "0";
          for (let k = 0; k < n; k++) if (String(k) !== own) states.push({ d, token: m[1], k });
        }
      }
      // Read by the check script itself (between its marks, which fold.js kit replaces), not merely named on the page.
      const check = saved.slice(Math.max(0, saved.indexOf("/* check: start */")), saved.indexOf("/* check: end */") + 1 || 0);
      if (states.length && !(saved.includes("/* check: start */") && /\.get\(\s*["']ss-state["']\s*\)/.test(check))) { notes.add(`states not pictured: this page's check script predates them; fold.js kit brings it, then save with pictures again`); states.length = 0; }
      statesLeft = states.splice(STATES);
    }
    // A page without the starter's script (written whole, or a person's own page) has nothing to measure it.
    if (slugs.length && !saved.includes("ss-fault/")) notes.add("layout not measured: the page doesn't carry the starter's check script, so no fault can be reported; look at each picture closely");
    const KIND = { narrow: "words run under 4 characters a line", wide: "runs past the direction's edge", cut: "words cut off by the box around them",
      broken: "a word split across two lines with no hyphen of its own: give it room, or a smaller size; never nowrap",
      overlap: "its words lie under a picture or other words: give each its own room (a gap in %, or a fixed height, can let one run into the next)",
      redraw: "a live push puts it back as the source has it, and nothing draws it again: build it in the function the script runs with ssDraw" };
    const shot = async (d, w, state) => {
      const f = state ? `${d}-${state.token}-${state.k}-${w}.png` : `${d}-${w}.png`;
      if (!within(f)) { refuse(f); say(`picture ${f} refused: it is a link`); return false; }
      remove(f); // an earlier save's picture never stands in for this one
      for (let t = 1; t <= 2; t++) {
        const r = await runAsync(["spaces", "screenshot", space, "--path", state ? `/?ss-check=1&ss-state=--${state.token}:${state.k}` : "/?ss-check=1", "--width", String(w), "--height", String({ 390: 844, 820: 1180 }[w] || 1000), "--section", `direction-${d}`, "--json"]);
        let a = null;
        try { a = JSON.parse(r.out.slice(r.out.indexOf("{"))); } catch {}
        const png = !r.e && a && typeof a.png === "string" ? Buffer.from(a.png, "base64") : null, bad = png && pngBad(png);
        if (png && !bad) {
          fs.writeFileSync(f, png);
          if (w === 390) try { columns(f); } catch (e) { say(`${f} kept as one strip: ${e.message}`); }
          for (const x of a.resource_failures || []) {
            const m = String(x.url || "").match(/\/ss-fault\/([a-z0-9-]+)\/(narrow|wide|cut|broken|overlap|redraw)\/([^/?]+)\.png\?t=([^&]*)/);
            if (m && m[1] === d) faults.set(`${w} ${m.slice(1, 4).join(" ")}`, `fault at ${w} px: ${d}: ${decodeURIComponent(m[3])} "${decodeURIComponent(m[4])}": ${KIND[m[2]]}`);
            const ah = String(x.url || "").match(/\/ss-note\/about-h\/([a-z0-9-]+)\.png\?h=(\d+)/);
            if (ah) aboutWords.set(ah[1], Math.max(aboutWords.get(ah[1]) || 0, +ah[2]));
            const u = String(x.url || "").match(/\/ss-note\/redraw-unmeasured\.png\?t=([^&]*)/);
            if (u) notes.add(`redraw not measured: ${decodeURIComponent(u[1])}; the pictures still count`);
            const n = String(x.url || "").match(/\/ss-note\/font-missing\.png\?t=([^&]*)&d=([^&]*)/);
            if (n) notes.add(`font: the pictures lack ${decodeURIComponent(n[1])}, named first in ${decodeURIComponent(n[2])}'s stack, so they show the next face in it, as a phone without it does; check that face looks right, or put first a face both have`);
          }
          say(`picture: ${f}`);
          return true;
        }
        say(`picture ${f} refused (try ${t}): ${bad ? `the answer's picture is ${bad}` : (r.err || r.out).trim().split("\n").slice(-1)[0].slice(0, 200)}`);
        await new Promise((ok) => setTimeout(ok, 5000));
      }
      return false;
    };
    const files = [...slugs.flatMap((d) => widths(d).map((w) => `${d}-${w}.png`)), ...states.map((x) => `${x.d}-${x.token}-${x.k}-${widths(x.d)[0]}.png`)];
    // At most 8 pictures asked for at once: a flow in many states is many pictures.
    const jobs = [...slugs.flatMap((d) => widths(d).map((w) => () => shot(d, w))), ...states.map((x) => () => shot(x.d, widths(x.d)[0], x))], shots = [];
    for (let i = 0; i < jobs.length; i += 8) shots.push(...await Promise.all(jobs.slice(i, i + 8).map((j) => j())));
    for (const l of faults.values()) say(l);
    // The about blocks, fitted to the words the pictures measured: the page as it now stands is placed again and
    // pushed, and the next save keeps it (this one is saved already).
    if (aboutWords.size) {
      const now = read("work/index.html") || "", fitted = fitAbouts(now, aboutWords, ABOUT_TIGHT);
      if (fitted !== now && !(rework(fitted) && push("--html", fitted))) { unfitted = true; say("about blocks not fitted: the page couldn't be written or pushed (draw/fold.log)"); }
      else if (fitted !== now) say("about blocks fitted to their words and the rows placed again: pushed; the next save keeps it");
    }
    if (statesLeft.length && faults.size) say(`${statesLeft.length} state${statesLeft.length > 1 ? "s" : ""} not pictured, past the ${STATES} a save takes: look at them on the page itself`);
    for (const l of notes) say(l); // not a fault: the save passes or fails on the rest
    // The last line says what to do, in its first words: a picture missing means save again; a layout fault
    // means fix it once in its part, then stop. The fix isn't measured again, so a second save can't help.
    const missing = files.filter((f, i) => !shots[i]);
    if (!files.length) return end("save done, no pictures: the page has no direction to picture"); // a deck or prototype: saving again can't change it
    if (missing.length) return end(`pictures incomplete: ${missing.length} of ${files.length} missing (${missing.join(", ")}), each refused above: fix that, then save again`);
    const n = faults.size;
    if (n) return end(`layout check failed: ${n} fault${n > 1 ? "s" : ""}, listed above: fix each once in its part, then fold.js stop; don't save again for them`);
    if (unfitted) return end("about blocks not fitted: the page measured but couldn't be written or pushed (draw/fold.log): save again with pictures");
    // States past the ones a save pictures are named, so nobody takes the set for whole; saving again can't take them.
    const left = statesLeft.length ? `; ${statesLeft.length} state${statesLeft.length > 1 ? "s" : ""} not pictured, past the ${STATES} a save takes (${statesLeft.slice(0, 6).map((x) => `${x.d} --${x.token} ${x.k}`).join(", ")}${statesLeft.length > 6 ? ", …" : ""}): look at ${statesLeft.length > 1 ? "them" : "it"} on the page itself` : "";
    end(`pictures done: ${files.length} pictures, no layout faults${left}`);
  })();
  return;
}
if (cmd === "wait") {
  // A writer that stopped by itself (refused pushes, idle) is said first, before anything about a save.
  const note = idle();
  if (note) console.log(note);
  const w = job("writer");
  if (w.state === "unknown") { console.log(`can't tell whether a writer is running: ${w.why}; ${LOOK("write")}`); process.exit(1); }
  const j = job("save");
  if (j.state === "unknown") { console.log(`can't tell whether a save is running or how it went: ${j.why}; ${LOOK("save")}`); process.exit(1); }
  if (j.state === "none") { console.log("no save has run"); process.exit(note ? 1 : 0); }
  const e = settle("save", 100000);
  process.stdout.write(logText("draw/save.log") || "");
  if (e.state === "lapsed") { console.log(`the save (run ${e.id}) never said how it ended; its time ran out at ${at(e.deadline)}: run the save again`); process.exit(1); }
  if (e.state !== "done") { console.log(e.state === "open" ? `still saving: ${e.why}; run wait again` : `can't tell how the save went: ${e.why}`); process.exit(1); }
  // Success only for a save that did all it says: saved, pushed the page and status (and took every picture,
  // each a whole PNG, with no layout fault measured).
  process.exit(/^(save done|save done, no pictures: the page has no direction to picture|pictures done: \d+ pictures, no layout faults(; \d+ states? not pictured, .*)?)$/.test(e.how) && !note.includes("refused") ? 0 : 1);
}
if (cmd === "write" && !bg) {
  const j = launchable("writer", "write");
  if (j.state === "open") { console.log(`a writer (run ${j.id}) may still be running: ${j.why}. Nothing started`); process.exit(0); }
  // A new build takes the frame from the page; a writer that stopped while idle keeps its frame.
  if (!here("draw/frame.html") || here("draw/stop")) {
    nameParts();
    const page = read("work/index.html");
    if (page === null || !swap("draw/frame.html", page)) { console.error("write: no work/index.html to take the frame from"); process.exit(2); }
  }
  remove("draw/stop");
  const run = begin("writer", "draw/fold.out");
  console.log(`the writer is running (run ${run}): it folds draw/<slug>/*.html into draw/frame.html and pushes; log in draw/fold.log`);
  process.exit(0);
}
if (cmd === "stop") {
  // Success only on the writer's own word: it acknowledges, after its last push, for the run stop asked
  // to stop. Silence, or anything stop can't read, is a failure; then fold, push and save here.
  const fail = (l) => { console.error(`stop: ${l}; nothing saved`); process.exit(1); };
  const note = idle();
  if (note) console.log(note);
  sleep(3000); // the last edits fold within 2 s
  const w = job("writer");
  if (w.state === "unknown") fail(`${w.why}, so stop can't tell whether a writer is still running; it may be (${LOOK("write")})`);
  if (!write("draw/stop", w.id || "")) fail("draw/stop can't be written, so the writer can't be asked to stop");
  if (w.state === "lapsed") fail(`the writer (run ${w.id}) never said it stopped; its time ran out at ${at(w.deadline)}, so it can no longer push: \`fold.js write\` starts a new one, then stop again`);
  if (w.state === "none") console.log("no writer was started in this folder");
  else {
    const e = settle("writer", 30000);
    if (e.state !== "done" || e.id !== w.id) fail(`the writer (run ${w.id}) isn't confirmed stopped within 30 s: ${e.why || e.state}; it may still be running (draw/fold.log; ${LOOK("write")})`);
    console.log(`the writer (run ${w.id}) confirmed it stopped: ${e.how}`);
  }
  const s = settle("save", 60000);
  if (s.state === "unknown") fail(`${s.why}, so stop can't tell whether a save is still running; it may be (${LOOK("save")})`);
  if (s.state === "open") fail(`a save (run ${s.id}) isn't confirmed finished within 60 s: ${s.why}; it may still be running (draw/save.log)`);
  if (s.state === "lapsed") fail(`the last save (run ${s.id}) never said how it ended; its time ran out at ${at(s.deadline)}: \`fold.js save\`, \`fold.js wait\`, then stop again`);
  const f = foldOnce("stop");
  if (f.refused) fail(f.refused);
  if (f.line) console.log(f.line);
  if (!argv[1]) {
    // Nothing to save: the last save is the design. The status it put back for the look at its pictures would
    // keep every open tab, and every tab opened later, saying the page is being worked on. Take the card down.
    if ((read("draw/card") || "").trim() === "down") process.exit(0);
    if (!push("--status", "")) fail("the push that takes the work card down was refused (draw/fold.log), so open tabs still say the page is being worked on: the page isn't reaching the space");
    console.log("took the work card down: open tabs no longer say the page is being worked on");
    process.exit(0);
  }
  const d = deploy(argv[1]);
  if (d.ok) card("down");
  console.log(d.ok ? d.lines.filter((l) => !/^[↑]/.test(l)).join("\n") : unsaved(d));
  process.exit(d.ok ? 0 : 1);
}

// The writer itself (`write` starts it in the background, as one run).
const me = job("writer");
if (me.id !== THIS_RUN) process.exit(2); // not the writer on record
DEADLINE = me.deadline;
log(`the writer started (run ${THIS_RUN})`);
process.on("exit", () => ack("writer", "ended"));
// The idle clock follows the inputs (the folded parts and frame), whatever the pushes did; five refused
// pushes in a row stop it too, so nobody draws on into a page that isn't reaching the space. A push no tab
// confirmed isn't refused: a person who switches to another tab mustn't stop the build.
let input = "", shown = "", said = "", changed = Date.now(), refusals = 0, how = "";
// The cursors last sent (by id), when, and whether the door is still worth calling (a refusal for the key or the
// space ends them for this run; anything else is said in draw/fold.log and tried again on the next change or beat).
const door = doorKey(), doorSpace = (read("draw/space") || "").trim();
let sentCursors = new Map(), sentKey = "", sentAt = 0, doorOn = !!door && /^[0-9a-f-]{36}$/i.test(doorSpace), doorFails = 0;
if (!doorOn) log(`no agent cursors: ${door ? "no space in draw/space" : "no spacesheep key here (SPACESHEEP_KEY or the CLI's login)"}`);
function cursors(list) {
  const key = JSON.stringify(list), now = Date.now();
  const gone = [...sentCursors.keys()].filter((id) => !list.some((c) => c.id === id)).map((id) => ({ id, name: sentCursors.get(id).name, gone: true }));
  if (!doorOn || (key === sentKey && now - sentAt < DOOR_EVERY) || (!list.length && !gone.length)) return;
  const r = doorSend(door, doorSpace, [...list, ...gone]);
  sentAt = now;
  if (r.status >= 200 && r.status < 300) { sentKey = key; sentCursors = new Map(list.map((c) => [c.id, c])); doorFails = 0; return; }
  log(`agent cursors not sent: ${r.said}`);
  if ([401, 403, 404].includes(r.status) || ++doorFails >= 5) { doorOn = false; log("agent cursors off for this run"); }
}
const until = DEADLINE - 60 * 1000, IDLE = 5 * 60 * 1000; // 30 minutes after `write`
const stopped = () => here("draw/stop");
const tried = (ok) => { refusals = ok ? 0 : refusals + 1; return ok; };
for (;;) {
  if (job("writer").id !== THIS_RUN || lost) { log(`the writer stopped without a word: ${lost || "its record (draw/writer.run) was changed or removed"}`); process.exit(1); }
  if (stopped()) how = "stop";
  else if (Date.now() > until) how = "30 minutes";
  else if (Date.now() - changed > IDLE) how = "no change to any part or the frame for 5 minutes";
  else if (refusals >= 5) how = "5 pushes in a row were refused (draw/fold.log says why), so the page isn't reaching the space";
  if (how) break;
  const page = fold();
  if (page && page.html !== input) { input = page.html; changed = Date.now(); }
  const may = () => !stopped() && refusals < 5;
  // The status first: after a save the person's work card waits 3 s for one, and a page push can take longer.
  if (page && page.status && page.status !== said && may() && tried(push("--status", page.status))) said = page.status;
  if (page && page.html !== shown && may()) {
    setWork(page.html);
    if (tried(push("--html", page.html))) shown = page.html;
  }
  if (page && may()) cursors(cursorsOf(page.drawn, page.dirs));
  sleep(1000);
}
if (sentCursors.size) { sentKey = ""; cursors([]); } // every cursor leaves with the writer
log(`the writer stopped: ${how}`);
ack("writer", how); // the last act: no call to the CLI follows
process.exit(0);
