# Directions: three that really differ

Read this before making any set of directions.

**With no brand, the four dials** (colour mood, type character, density and decoration) are set from who it's for: a plumber's page is plain, sturdy and quick to scan; a wine bar is dark, fine and spare; a kids' swim club is bright and rounded.

## What makes directions different

A direction is a different answer to "what should this feel like, and what should it lead with". Two directions that differ only in colour are one direction. Make each pair differ on at least three of these axes:

| Axis | One end | Other end |
|---|---|---|
| Layout | One long column, one idea per screen | A dense grid, everything visible at once |
| Lead | The product or the facts first | The promise or a story first |
| Type | A serif or display face, large and expressive | A plain sans, small and quiet |
| Colour ground | Light ground, colour as accent | Dark or saturated ground, colour as field |
| Density | A lot of air, few elements | Information-rich, many elements |
| Shape | Soft: round corners, organic shapes | Hard: square edges, rules and lines |
| Imagery | Images made for the brief (an image tool, or `--make`) | Type only, no imagery (shapes, rules, colour fields and one simple drawn object between) |

With a brand given, all three directions use the brand's colours, fonts and logo. They differ in layout, lead, density, shape and how the brand's colours are balanced (mostly ground, mostly accent, mostly ink).

## Images

Images come from an image tool (one that makes images, such as Codex's image generation) or, with none, from `fold.js image <slug> --make`, which has Spacesheep draw each on the person's (or their group's) Gemini key. When neither can (`--make` says there's no key), the directions carry themselves with type, colour and shape, and you say once, at the end of your reply: "Pictures need a Gemini key: add one in Spacesheep, Settings → Integrations." Then each direction leads with its own image, one or two, never one image shared, art-directed as its direction: the same subject, a different photograph.

| Direction's idea | Its image |
|---|---|
| Sunlit and editorial | Morning light, the thing whole at rest, warm whites, film grain |
| Loud and sporty | Low angle, hard midday sun, saturated sky, flash |
| Quiet and premium | Wide, empty space, muted palette, the thing small in its setting |

1. **Ask for them in the frame's message** (references/build.md, step 2), all at once where your client lets you. With no image tool, run `fold.js image <slug> --make "<prompt>" [--aspect 3:2]` once per direction, all at once (each in the background where your client allows; one takes about 15 s), right after the frame's push. Write each prompt from the direction's tokens and line: the subject in plain words, the setting, the light, the lens and framing, its palette named from its colours, the shape (landscape 3:2 for a desktop top, portrait 4:5 for a phone; `--make` draws 3:2, 2:3, 4:3, 3:4, 16:9, 9:16, 1:1 or 21:9, so 3:4 for a phone), then "no text, logos or watermark". A kind of thing, never a real one: no likeness of a real person, nor of a real place or product the person named (an e-bike on a palm-lined lane, not their shop's bike or their street).
2. **Into the space:** as each comes back, `fold.js image <slug> <the file the tool saved>` (`--make` does this itself). It makes it a JPEG under 400 KB in `work/assets/<slug>-1.jpg`, turned upright as its EXIF says (a revision's read can't bring back a file over 1 MB), and prints the `<img>` to use; a `--make` picture up to 768 KB is kept as it came, with its content credentials. Run nothing else to copy, convert or shrink one.
3. **In the design:** its helper's prompt names it ("Its image: `assets/night-watch-1.jpg`, <what it shows>"), and it leads the direction's top with `<span class="k-sample">Generated photograph</span>` (or illustration) beside it. Until a save carries an image, pushes keep its place empty; the frame's save, once every image is in, shows them all. The only images in a design are these: never stock photos or hotlinked ones.

## A way to get three

Take each direction from a different source, then give each its own skeleton:

1. **The subject:** what the thing does for the person, made visible (a ledger for comparing, steps for a setup, a feed for what's new).
2. **The brand found in the product:** its own colours, type and habits, pushed further than the product dares.
3. **A deliberate departure from both:** a structure neither of the others uses, such as one card at a time, a single dense table, a story told in steps, or an editorial front page.

An existing screen or mock (the current page, a screenshot, a sketch) shapes one direction only, the one that keeps its layout; the others take its content and none of its layout.

A skeleton is the page's arrangement: one column, a lead item over a list, a grid, a table, steps, a split screen. Before you write the three lines, check that no two share a skeleton, and rewrite one that does: colour and type alone make one direction.

## Naming

- 1 to 3 words that name the idea: "Harbour Chart", "Night Watch", "Logbook", "Paper Lantern".
- Never "Option A", "Version 2", "Modern" or "Clean": those name nothing.
- One line under each name gives its skeleton, what it leads with and what it gives up: "A ledger of every bill, due date first; for owners who only open it when one comes; no totals at a glance." A card grid in new colours is no idea.
- Name a direction for its idea, never for the product's own name or metaphor: a page called Orbit gets no star charts.

## Every direction is complete

- Every direction keeps its own tokens on its own section (`[data-ss-id="direction-night-watch"] { --brand-accent: …; --font-display: … }`). A revision to one direction changes only its section's tokens.
- Every direction shows the same real content: the request's facts and the same headline, words, items and numbers, so the pick is about structure, not copy. Don't drop the price from the bold one to make it look cleaner.
- Every direction works at 390 px wide and has working links and buttons.
- Every direction gets its own `data-ss-id` prefix (`chart-hero`, `nightwatch-hero`), so a comment says which one it's about.

## Mistakes to avoid

- Three colour swaps of one layout.
- A "safe" direction that is the default template: a hero, three feature cards and a cream page. Safe means clear, not generic; the look in SKILL.md's Never list is out in every direction.
- One strong direction and two weak ones, made to push the person towards the strong one.
- A direction that breaks the brand's own rules.
- A direction that leaves the look the person picked ("clean and clinical") to stand out, or a gimmick the brief didn't ask for (a lab certificate, a receipt): each differs inside their answer.
- Directions that need explaining: if you need a paragraph to say why it's different, it isn't different enough.
- Changing all three when the person comments on one.

## After the pick

- A pick, with a change or without ("go with the third", "the third, but bolder"): change only the third, mark it chosen (`data-chosen`), make it the one the space opens on, point the canvas at it (`fold.js focus <slug>`), record the pick in Decisions, and leave the others untouched. The canvas shows the pick large, and the others stay to compare or come back to.
- "Drop the others" ("just the third", "delete the rest"): only then remove the other directions and the switcher's tabs and script, in one new version (keep its nav while it holds the Prototype bar or the answers line), point the canvas at the one left, and record it in Decisions. Older versions still hold the others.
- "Mix them" ("the layout of one with the colours of three"): add it as a new direction named for what it combines, and keep the originals until they choose.

## About blocks

Each direction has an about block on the canvas above it, `<aside class="about no-print" data-about-of="<slug>">`, for the person choosing. It is commentable and outside the design: no picture, PDF, export or build prompt carries it. The starter has one per direction at the start of the canvas area, with an empty `<!-- part:<slug>-about -->`; fold.js keeps each above its direction and as wide as its frame: 680 px above at first, then, once a save's pictures have measured its words, its own height (a `height` in its style) plus 120 px, with the rows of frames pulled up to 320 px under what is above them, and `fold.js round` gives each version one. One design keeps its section's block; push drops the starter's others.

Its words go in last, once the direction can be tried: its helper writes them (references/helper.md), else you do, as `draw/<slug>-about/01.html`. In your own words, never quoting the person:

| Part | Markup | What it says |
|---|---|---|
| Intro | `<p class="about-intro">` | 2 or 3 sentences, at most 60 words: what it is for and gives up, then how to try it with its real controls ("Tap a bill to open it; Paid hides the rest") |
| Spec row | `<dl class="about-spec">` | Type (the faces), Colour (ground and accent, in words: the block adds swatches), Density (Roomy, Regular or Compact), Modes (Light, Dark or both) |
| Captions | `<ol class="about-frames">` | One `<li data-frame="direction-<slug>">` per frame, the direction's then each view's: name or state, size, what it shows: "Ledger, light · Desktop 1280 × 800 · six bills, the next due on top" |

The canvas numbers the captions as it numbers the frames. A block's words sit at its foot, just over its direction's label, so a row's blocks end on one line and a short intro leaves no empty band above the design. Under 600 px of canvas width (a phone at Fit) the blocks hide, and the bar shows the intro of the direction open full page instead, so keep its first sentence able to stand alone. A block is the part `<slug>-about`, so no direction's slug is another's with `-about` after it. check.js names a direction without them. A revision that changes what a direction does, or adds a view, changes its block too.

## Groups

A group is a named dotted box behind a set of frames, like a section in Figma: "Icon design", "Kanban views v1", "Kanban views v2". Make one per topic when a canvas holds more than one kind of thing (an icon set beside app screens), and one per round when it holds two or more rounds of the same thing. Also when the person asks. Not for one set of three directions: the box adds nothing there.

- **Mark each frame:** `data-ss-group="<Name>"` on its section's opening tag (direction, version or view), the same name, word for word, on every frame in it. Name it in 1 to 4 of the person's words; write `&`, `<`, `>` and `"` in it as `&amp;`, `&lt;`, `&gt;` and `&quot;`.
- **fold.js draws the box** on the next push or save: 32 px round the frames and their about blocks, the name over its top-left corner, behind the frames, in one block of its own (`<div data-ss-groups>`). Never draw one yourself, and never wrap sections in an element for it: the canvas would no longer place them.
- **It moves frames only to keep boxes clear:** a group's frames in a row come together, a frame or row that a box would cover moves right or down, two groups with frames among each other's part (the later, in reading order, moves down as one, under the earlier box, with room for its name to show at Fit), and a group whose box would cross another's moves right, 64 px clear of it, so two boxes don't overlap. If no layout is found in 200 moves, the frames stay where they are, and boxes may then overlap. Take a group off by deleting its names: its box goes on the next push.
- **Rounds:** on a canvas with groups, or with a second round of the same thing, give `fold.js round`'s versions their own group in the same Edits as their `data-line` ("Kanban views v2"), and the round they came from one too if it has none ("Kanban views v1"). Naming earlier frames' group changes nothing else of them. Move a version anywhere (beside its parent's row, in a group of its own): each save draws its line again, round every frame and about block between them.
