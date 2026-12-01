// SKILL.md is a router: the rules every design keeps, then a table of kinds, each with one file
// read only after the kind is picked. These tests keep the table and the files in step.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DESIGN = path.join(__dirname, "..", "design");
const SKILL = fs.readFileSync(path.join(DESIGN, "SKILL.md"), "utf8");
const read = (p) => fs.readFileSync(path.join(DESIGN, p), "utf8");

test("SKILL.md stays under 20,000 characters, so a kind's guide has room of its own", () => {
  const n = [...SKILL].length;
  assert.ok(n < 20000, `SKILL.md is ${n} characters`);
});

test("section 4's table names every kind file, and every named file exists", () => {
  const table = SKILL.slice(SKILL.indexOf("## 4. Each kind of design"), SKILL.indexOf("## 5.")).split("\n").filter((l) => l.startsWith("|")).join("\n");
  const named = [...table.matchAll(/references\/kinds\/([a-z-]+\.md)/g)].map((m) => m[1]).sort();
  const files = fs.readdirSync(path.join(DESIGN, "references", "kinds")).filter((f) => f.endsWith(".md")).sort();
  assert.deepEqual(named, files);
});

test("every kind file says what to read it for and that SKILL.md's rules still hold", () => {
  for (const f of fs.readdirSync(path.join(DESIGN, "references", "kinds"))) {
    const text = read(path.join("references", "kinds", f));
    assert.match(text, /^# .+\n\nRead this (when|before)/, `${f} starts with when to read it`);
  }
});

test("no file points at a reference that moved", () => {
  const gone = /references\/(product|prototypes|views)\.md|sections 3 and 4 of/;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  for (const file of walk(DESIGN)) {
    if (!/\.(md|html|js)$/.test(file)) continue;
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), gone, path.relative(DESIGN, file));
  }
});

test("the kit's list is the same for the lead (build.md) and for a helper (helper.md)", () => {
  const kit = (text) => text.slice(text.indexOf("## The kit"));
  assert.ok(read("references/build.md").includes("## The kit"));
  assert.equal(kit(read("references/build.md")), kit(read("references/helper.md")));
});

test("the helper's prompt sends it to its kind's file, not to SKILL.md's section 4", () => {
  assert.match(read("references/build.md"), /section 3 of `<this skill's folder>\/SKILL\.md` and `<this skill's folder>\/references\/kinds\/<the kind>\.md`/);
});

test("section 7 gives a folder with no space yet its way in before it sends anyone to fold.js read", () => {
  const s7 = SKILL.slice(SKILL.indexOf("## 7."), SKILL.indexOf("## 8."));
  assert.match(s7, /`fold\.js read "<what you'll change>"` first, or `fold\.js start <link> "<what you'll change>"` in a folder with no space yet/);
});

test("a brief of one kind plus a view reads both files, for the lead and for a helper", () => {
  const s4 = SKILL.slice(SKILL.indexOf("## 4."), SKILL.indexOf("## 5."));
  assert.match(s4, /one primary kind[\s\S]*also reads references\/kinds\/phone-view\.md/);
  assert.match(read("references/build.md"), /`<this skill's folder>\/references\/kinds\/phone-view\.md` for the view `night-watch-phone`/);
});
