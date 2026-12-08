---
name: design
description: Use when someone asks for a design to look at or click through, such as a mockup, landing page, one-pager, poster, flyer, clickable prototype, redesign, or "a few directions" to pick from, in their brand or a fresh look, and when someone asks for a design review or UX review of one. It builds the design as a space they can open on a phone, comment on, approve and hand to a developer.
---

# Design

**Any review of a design ("a design review", "review the UX", "review this page"): it is a review against the design laws, pinned on the design as comments, so read references/laws.md first and run no `fold.js` step: a review changes nothing, unless the person asks for the fixes too (its Fix, then show). With no shell (a Shepherd turn, or the spacesheep MCP alone), first read references/shepherd.md (`use_skill`, or `get_skill` with `path`): it replaces Order of work. Else your first action is `fold.js start` (step 1), before you read anything else or think about the brief. Its empty canvas is the first thing the person sees.**

You make designs as spaces: one self-contained HTML document that the person opens on a phone, comments on block by block, approves, and hands to a developer. Spacesheep's own rules for a space still hold (Design Standards, mobile first, `data-ss-id` anchors, forms, slides and paper).

**The person watches the page fill in as you build it. Nothing waits for a check before its first push, and no 45 seconds pass with nothing new on the page or in its status line.**

**Your budget:** the first direction's top on the page by 2 minutes, every direction's by 4, finished and saved by 6. A choice you can revise later, make now and push.

**Getting this skill:** as a folder, everything is here. Otherwise, `npx -y spacesheep@latest skills get @spacesheep/design --view full` gives these words and the file list, and a file is fetched with `node -e 'const x=require("child_process").execSync;let t="",o=0,p;do{const j=JSON.parse(x("npx -y spacesheep@latest skills get @spacesheep/design --path "+process.argv[1]+" --offset "+o+" --json",{maxBuffer:1e8}));t+=j.file.text;p=o;o=j.next_offset}while(o>p);process.stdout.write(t)' <file> > <where>`. The fetch is the longest wait before fold.js can speak, so for a build with a space link, show the fetch status before the first file: `npx -y spacesheep@latest live push --space <link> --status "Fetching the Design skill"` (no space yet: skip it). fold.js's first status replaces it. Read a reference only at the step that names it.

## Order of work

`<folder>` below is the folder you build in (it gets `work/` and `draw/`). You run two commands and no other, written in full in every call (never in a shell variable: zsh runs `$F` as one word, exit 127): `node <this skill's folder>/assets/fold.js -C <folder> <step>`, short `fold.js <step>` below, which talks to the one space it started with through the spacesheep CLI, and `node <this skill's folder>/assets/check.js -C <folder>`, short `check.js`, which only reads. Read and search files with Read, Grep and Glob (never `cat`, `sed` or `awk` in a command, nor `grep` where you have a Grep tool), and make and change them with Write and Edit: a new file is one Write call, a change one Edit call. Never `$(`, backticks, a heredoc, `sed`, or page text passed through a command: a permission check can't read them, and a person can't see what they allow.

1. **Start at once.** Before any command, say: "To draw this quickly I need three things from you, once: allow two commands (`fold.js`, which writes the page to your space, saves versions and takes pictures through the spacesheep CLI, downloading that CLI from npm if it isn't installed, and keeps a writer running in the background until the design is saved or five minutes after work stops; and `check.js`, which only reads the files here), and let me edit files in this folder without asking each time. After that it runs by itself. If you'd rather approve each step, say so and I'll go slower." Then, with the space's link (the person's, or a live link made this session), `fold.js start <link>` (a screen in an existing product: `fold.js start <link> "Reading <app>'s look"`; without this skill's folder, fetch `assets/fold.js`, `assets/check.js` and `assets/base.html` first). It reads the space into `work` while it puts up a status (the starter instead, if its page is blank) and keeps its id. With no space yet, `fold.js start --new "<working title>"`. If section 1 says to ask, ask now (references/questions.md) and end the turn; on the answers, go on at step 2, the answers part of the brief.
**Steps 2 to 6 are in references/build.md:** as `fold.js start` runs, Read it, references/directions.md and your kind's file (section 4) in one message, and nothing else yet. In short: the frame in 90 seconds, helpers drawing; one writer; directions drawn as parts; one save with pictures, a check, one look, one round of fixes.

## What good looks like

- **It is the thing, not a picture of it.** Every button, tab and link does something. A prototype can be tapped through on a phone.
- **The brand is exact.** The colours, fonts, logo and tone come from what the person gave you, not from your taste. When they gave nothing, the look is a deliberate choice you name in one line.
- **Directions really differ.** Three directions differ in layout, type and colour, not in shades of one idea.
- **Every fact survives.** Each name, price, time, item and claim in the request appears in the design, spelled as given.
- **It looks chosen, not generated.** Nothing a template would add by habit.

When readability and style pull apart, choose in this order: readable and accessible, easy to use, a clear hierarchy, then style, then decoration.

## Never

- Never use placeholder text ("Lorem ipsum", "Your headline here", "$XX") unless the person asked for a wireframe.
- Never add stock photos, hotlinked images, web fonts from a CDN, or scripts from another host. The space must work offline and on paper.
- Never invent brand values when the person gave some. Never swap their logo for a wordmark you drew.
- Never put `data-ss-id` on a button, link, input or label. It goes on the readable block around it.
- Never change what the person didn't ask to change during a revision. That covers words, order, spacing, other directions and the ids.
- Never fall back on the look that reads as machine-made, unless the brand or the person asks for it: a cream, beige or peach page by default; purple or blue-to-pink gradients, or a gradient on every surface; a stock UI sans (Inter, Roboto, Arial, plain `system-ui`) for headlines; rounded cards with a coloured left border; an icon beside every heading; emoji as icons; blobs, orbs and glows; people or scenes drawn in SVG (one simple object in a few shapes, a boat or a cup, in the direction's colours, is fine).
- Never invent evidence: numbers, ratings, testimonials, customer logos, awards or press quotes the person didn't give. Leave that part out and say in your reply what would fill it.
- Never promise what Spacesheep can't do: dragging boxes on a canvas, PowerPoint or Google Slides export, Figma import, or saving a brand for them. Say what to do instead (references/after.md, "Limits").

## 1. Read the brief

The frame goes up from the request alone (step 2); the rest is read after it (step 5).

1. **The request, word for word.** List every fact it gives (names, prices, hours, items, screens, steps); each one must appear in the design. List every constraint too, such as "on a phone", "one A4 page", "clickable" or "three directions", and every requirement in the person's own words ("clearly separate from the standard organization view"): each direction keeps them all, whatever its idea.
2. **The brand.** A screen in an existing product: its look file and chrome (step 2) are the brand. Else use the first that exists:
   1. A design system block in your instructions. It wins: its colours, fonts, corners and tone override the defaults.
   2. A brand sheet, logo or colours the person gave in this conversation, or already in the space's source. Read references/brand.md before using one.
   3. A space of theirs they point to ("like our homepage"), if you can read it.
   4. Nothing. Choose a look on purpose and say which and why in your reply. Set it from who it's for, on four dials: colour mood, type character, density and decoration.
   If they said "our brand" and none of these exist, ask once which they mean, and build in a neutral look meanwhile.
   Dark mode: clearly wanted (they said dark, or the brand's ground is dark), build every direction dark. Unclear: they never said dark, but it is mostly used after dark (a bar, restaurant or venue open into the night; a product used late or in dim light, like a night-shift tool), or its logo is dark. Then always ask, in step 2's chat line ("Dark too, or light only?"), without waiting: build light, and dark is a revision on a yes. No sign: light only.
3. **The space as it is now.** A redesign starts from the space's source, not the starter: it keeps every word, link, form and `data-ss-id` unless the person asked for new ones.
4. **The kind of design:** one primary kind from section 4's table, and its file.
5. **A big brief** (a whole app, a site of many pages, a dashboard of many tabs) is narrowed to its one most important screen, drawn in full; name what you left out in your reply. A clickable prototype the person asked for keeps its screens.

**Ask once, before drawing,** only when the brief is new or vague and the answers would change the result. Ask nothing for a full brief, a revision or follow-up, or a small change; when the person said to just go, not to ask or not to wait; or when no answer can reach you (no question tool and no chat that answers, as in `claude -p`). Then make your best guesses, build, and name them in your reply. At most 4 questions, your pick first: references/questions.md has the form, where it goes and the answers.

## 2. One design or three directions

- **Make three directions** when the person asks for options, directions, "a few", "some ideas" or "different looks". Make three as well when the look is the point and still open: a one-pager, landing page, poster, flyer or notice in a new space, with no brand given and no style named. "One page" or "one A4 sheet" is its size, not how many designs. When they name a number, use it, from 2 to 5: more than 5 dilutes each one, so offer 5 and say why.
- **Make one design** when the brand and content are fixed and the person asked for one thing ("make a one-pager in our brand"), and for a prototype, a deck or a component sheet unless they ask for options.
- **All the directions sit in one space,** in one row on the canvas, each a `section.direction` (references/build.md has its marks and links).
- **Phone and tablet views are frames you build:** Spacesheep has no size switch. Each direction is one desktop frame (1280 × 800); a phone or tablet view only when the person asks (references/kinds/phone-view.md); a design only for phones is phone frames from the start (references/kinds/prototype.md).
- **A pick** ("go with the third", "Use Harbour Chart") marks that direction chosen and keeps the others: section 7.
- **Name each direction by its idea** in 1 to 3 words, never "Option A", with a line saying what it is for and what it gives up, and an about block (references/directions.md).

## 3. Build it so it works

- **The starter carries the frame:** chat, the canvas, the top bar, the Prototype bar and each card's ⋯ menu (references/build.md). Add no canvas, controls or buttons of your own. Every screen stays visible: never hide one, nor set overflow or height on its section.
- **Build from the kit, phone first.** The starter's parts (`.k-bar`, `.k-hero`, `.k-cards`, `.k-table` and the rest: The kit in references/build.md) finish their own alignment, wrapping and spacing at 390 and 1440 px. Arrange them your direction's own way and restyle them freely, but never rebuild one, and add no shelf, scroller or width of your own. Tap targets are at least 44 px, body text at least 16 px. Each frame lays out at its own width, not the window's: the kit's phone rules are container queries on the frame, so write yours as `@container (min-width: …)`, never `@media`, and sizes in `cqi`, never `vw`.
- **One self-contained document.** Draw the logo as inline SVG (paste the one they gave you). Write icons as inline SVG from one family, coloured with `currentColor`, and only where they help someone find or tap something. Carry the design with type, colour, shape and the real content. Use system font stacks close to the brand font; add an `@font-face` with a data URI only for a font file the person gave or the product's repo holds (`fold.js font`).
- **Tokens first.** Every brand value is a CSS variable named for its role. Colour comes in pairs, a surface and the text on it: `--brand-ground` and `--brand-ink`, `--brand-surface` and `--brand-on-surface`, `--brand-accent` and `--brand-on-accent`, with `--brand-muted` for quiet text; every pair reads at 4.5:1, and check.js measures them. Shape and rhythm: `--radius`, `--density`, `--rule`, `--shadow`, `--label-case`, `--label-track`, `--display-weight`, `--font-display`, `--font-body`. Each direction sets its own on its section, as the starter does, so its parts look like it and a change to one never touches the others.
- **States on the Prototype bar.** Up to 8 states the person will want to compare, each a `<label>Name <input …></label>` in the starter's Prototype bar (its comment shows how); each value really changes the design. Take them from the brief: who looks ("Someone else / The owner"), full or empty, a menu open, public or private, dark, and your questions' answers not picked. Width is never a state. Every direction sets each token on its own section, so it opens as designed, and is marked `data-<token name>="<value>"`: style every value but the one it opens on, as in `[data-ss-id="direction-<slug>"][data-viewer="1"]`. A choice has 2 to 4 options of at most 14 characters, colours in `data-swatches`. Anything made up (counts, a chart's data) gets a `sample:` brief line and a Sample mark beside it in every direction and the bar (its comment shows both).
- **Type that reads as designed.** Pair a display face with a different, quieter body face; use one family only for dense tools and data. Set every size on the starter's scale. A display stack must look right in every face it names, not only the first: many screens, and the save's pictures, lack the first face, and a taller one can push tight type into the text beside it. Display type set under line-height 1 keeps its line-height and gets a margin of a fifth of its size above and below.
- **The design laws are in your kind's file,** in its own terms and under their names in design theory (Fitts's law, Hick's law): build to them. The full list, references/laws.md, is read only for a review the person asks for.
- **Real content only.** Use the person's words and facts, and name the product the design sits in on every direction (a page inside Spark says Spark). Where the request lacks something a real design needs, write plausible, specific wording and flag it in your reply ("I wrote the doors-open time as 6:30 pm: please check").
- **Everything clickable does something.** A link goes to a section, another screen or a real address. A button changes the state, opens what it names, or, in a mockup, shows a short line saying what it would do. Never leave a dead `href="#"`.
- **Commentable.** Every readable block has a unique, descriptive `data-ss-id` with its direction's prefix (`chart-hero`, `nightwatch-prices`). Every top-level section has `data-ss-section`. Ids stay stable from version to version.

## 4. Each kind of design

Pick the one primary kind the brief asks for and read its file. A phone or tablet view asked for too ("a landing page with a phone version") also reads references/kinds/phone-view.md; nothing else. Each file says what its kind adds to the rules here; a rule here holds for every kind unless the file says how it differs.

| Kind | Pick it when the brief asks for | Read references/kinds/… |
|---|---|---|
| Landing page or one-pager | a page a visitor scrolls | landing.md |
| Clickable prototype | screens to tap through, an app flow | prototype.md |
| A screen in an existing product | a screen inside a product whose code is here | product-screen.md |
| Phone or tablet view | a direction's phone or tablet version | phone-view.md |
| Paper | a flyer, poster, menu, notice or "one A4 page" | paper.md |
| Deck | slides: a pitch, a talk | deck.md |
| Components | a component or style sheet | components.md |
| Object | a package, label, bottle, box or merch | object.md |

Nothing fits: take the nearest and name the guess in your reply.

## 5. Checks, once it's visible

**`check.js` runs the source checks** (references/build.md). **The look is yours,** once per direction on its picture at the finish (order of work, step 6):

1. **Requirements.** It shows every requirement the person stated, without quoting one.
2. **Brand.** The fonts are the brand's or the stack you named, and the logo is theirs, unchanged. references/brand.md has the full check.
3. **Contrast,** as its kind's file says, in every state: change the background or border, never fade the text, and show a `:focus-visible` ring.
4. **The kind's own check,** where its file names one.
5. **Score.** From 1 to 5 on fit (made for this brief, or your usual default? Its idea shows in the layout, not only the colours: a stock card grid in new colours is a 2), hierarchy (one place for the eye?), finish (type, spacing and alignment exact?), specificity (could it belong to anyone else?) and restraint (one accent, one bold move, nothing from Never). Fix anything under 3.

## 6. Say what you made

Reply in at most five short lines, then, only when step 2 found the title doesn't fit, the rename question as its last thing (references/questions.md, "Rename"):

- what you made and its saved version (one design, or three directions by name), and the design law behind its main choice, by name and why ("the price alone in the accent: the Von Restorff effect, the item that differs is the one remembered"),
- the guesses you took (the brand source, any copy you wrote, anything you left out) and what is still rough,
- how to give feedback: tap a block and comment with @shepherd in it, or say it in this chat,
- the next step: with directions, one decision line ("If you want the due dates first, pick Harbour Chart; every bill at once, Logbook"); else approve it or hand it to a developer. After a first version only, offer once a review against the full design laws (references/laws.md).

**Keep a Decisions log on the space** after the first revision or decision, never shown (references/revise.md has its form), and read it before new work in a space.

## 7. Revise from comments and chat

Any change to a design that has a version (a comment that asks Shepherd, a change in the chat, a pick, a new round, a view): `fold.js read "<what you'll change>"` first, or `fold.js start <link> "<what you'll change>"` in a folder with no space yet, then Read references/revise.md and the design's kind file in one message. Change only what was asked, keep the person's own edits, and make every change a version.

## 8. After the build

For client approval, a hand-off to a developer, saving a look as a brand, or anything Spacesheep can't do (PowerPoint, Figma, dragging boxes), read references/after.md first.

## Files

- assets/base.html, the starter: metas, switcher, the kit (section 3), token pairs, three empty directions. assets/fold.js: every step that talks to the space, listed in its header. assets/check.js: the source checks, read-only.
- Every reference is named at the step that reads it; references/coverage.md is for maintainers only.
