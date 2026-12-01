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
  const named = [...table.matchAll(/\| ([a-z-]+\.md) \|/g)].map((m) => m[1]).sort();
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

const LAWS = [...read("references/laws.md").matchAll(/^\d+\. \*\*([^*]+)\*\* \([^)]+\): /gm)].map((m) => m[1]);

test("laws.md lists the design laws once, and only a review the person asks for reads it", () => {
  assert.equal(LAWS.length, 15);
  assert.match(read("references/laws.md"), /^# The design laws\n\nRead this only for a review/);
  assert.match(SKILL, /After a first version only, offer once a review against the full design laws \(references\/laws\.md\)/);
  assert.doesNotMatch(read("references/build.md"), /laws\.md/, "a build never reads the full list");
});

test("every kind file names each design law, kept in its own terms or said not to apply", () => {
  for (const f of fs.readdirSync(path.join(DESIGN, "references", "kinds"))) {
    const text = read(path.join("references", "kinds", f));
    const laws = text.slice(text.indexOf("\n## Its design laws\n"));
    assert.ok(laws.length > 20, `${f} has its design laws`);
    for (const law of LAWS) assert.ok(laws.includes(`**${law}`) || laws.toLowerCase().includes(law.toLowerCase()), `${f} names ${law}`);
  }
});

test("a kind's difference is added to the law, never in its place, unless the line says the law is replaced", () => {
  const STATED = [...read("references/laws.md").matchAll(/^\d+\. \*\*[^*]+\*\* \([^)]+\): (.+)$/gm)].map((m) => m[1].replace(/\.$/, ""));
  for (const f of fs.readdirSync(path.join(DESIGN, "references", "kinds"))) {
    const text = read(path.join("references", "kinds", f));
    for (const line of text.slice(text.indexOf("\n## Its design laws\n")).split("\n").filter((l) => l.startsWith("- **"))) {
      if (/^- \*\*[^*]+\*\* \([^)]+\), replaced here: /.test(line)) continue;
      assert.ok(STATED.some((s) => line.toLowerCase().includes(s.toLowerCase())), `${f}: the law stated in full: ${line}`);
    }
  }
  for (const f of ["landing.md", "deck.md"]) assert.match(read(path.join("references", "kinds", f)), /off under `prefers-reduced-motion`/, f);
  assert.match(read("references/kinds/phone-view.md"), /For a view, these lines win over its direction's kind file[\s\S]*except a law that file says is replaced/);
});

test("each law goes by its name in design theory, with why it works and its source, and the person is told it", () => {
  for (const named of ["WCAG contrast ratio", "Visual hierarchy", "Von Restorff effect", "Gestalt law of proximity", "Fitts's law", "Hick's law", "Measure and leading", "F and Z patterns", "Serial position effect", "Jakob's law", "Safe area and bleed", "Doherty threshold", "Content precedes design", "Consistency and standards", "POUR principles"]) assert.ok(LAWS.includes(named), named);
  const laws = read("references/laws.md");
  assert.equal([...laws.matchAll(/^   Why: .+ Source: .+\.$/gm)].length, 15, "each law has its why and its source");
  for (const f of fs.readdirSync(path.join(DESIGN, "references", "kinds"))) {
    for (const line of read(path.join("references", "kinds", f)).split("\n").filter((l) => l.startsWith("- **") && / \(.+\)(:|, replaced here:) /.test(l) && LAWS.some((n) => l.startsWith(`- **${n}**`)))) {
      assert.match(line, / Why( it still matters)?: /, `${f}: ${line}`);
    }
  }
  assert.match(laws, /its law by name, why that law holds in a few words, and the fix/);
  assert.match(laws, /up to three lines where a law is visibly at work, by name/);
  assert.match(SKILL, /the design law behind its main choice, by name and why/);
  const docs = read("docs/laws.md");
  for (const named of LAWS) assert.ok(docs.includes(`## ${named}\n`), `docs/laws.md: ${named}`);
  assert.match(read("docs/SUMMARY.md"), /\[The design laws\]\(laws\.md\)/);
});

test("a review against the laws is read-only: routed before fold.js start, it runs no fold.js step and reads the saved page outside the design's folder", () => {
  assert.ok(SKILL.indexOf("references/laws.md first and run no `fold.js` step") < SKILL.indexOf("your first action is `fold.js start`"));
  const laws = read("references/laws.md");
  const review = laws.slice(laws.indexOf("## The review"), laws.indexOf("## The laws"));
  assert.doesNotMatch(review, /fold\.js [a-z]/, "the review names no fold.js step");
  assert.match(review, /`npx -y spacesheep@latest read <link> index\.html -o <folder>-review`/);
  assert.match(review, /never the design's own folder/);
  assert.match(review, /marked not checked, unless you have evidence/);
  assert.match(review, /nothing saved, nothing pushed/);
  assert.match(SKILL, /so for a build with a space link, show the fetch status before the first file/, "a review fetching the skill pushes no status");
});

test("asking for a design review routes to the laws review: the skill's description and its first line both name it", () => {
  const description = SKILL.match(/^description: (.*)$/m)[1];
  assert.match(description, /design review or UX review/, "the description loads the skill for a review");
  const first = SKILL.slice(SKILL.indexOf("# Design"), SKILL.indexOf("references/laws.md first"));
  for (const ask of ["a design review", "review the UX", "review this page"]) assert.ok(first.includes(`"${ask}"`), ask);
  assert.match(read("references/laws.md"), /asks for any review of a design \("a design review"/);
});

test("SKILL.md keeps the laws out of section 3 and points at the kind's file", () => {
  const s3 = SKILL.slice(SKILL.indexOf("## 3."), SKILL.indexOf("## 4."));
  for (const gone of ["**One place for the eye.**", "**One accent, one bold move.**", "**Accessible.**", "**Motion.**"]) assert.ok(!s3.includes(gone), gone);
  assert.match(s3, /The design laws are in your kind's file/);
});
