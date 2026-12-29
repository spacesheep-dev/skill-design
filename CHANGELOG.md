# Changelog

Each release is a heading with its tag. The release workflow uses the words under it as the release's notes.

## v1.2.70

- A big canvas opens sooner. The script that keeps the about blocks tidy (their colour swatches, their type size) read and wrote one block at a time, which restyled the whole canvas each time. It now reads all the blocks, then writes them all. On a 15-frame canvas in Chromium the first picture comes at 0.26 s instead of 0.61 s, and the blocks look the same.
- Pages made before this take the new script on their next save with `fold.js`.

## v1.2.69

- Every design has a code, shown beside it on the canvas in place of its number: A, B, C, then B1, B2, B3 for a round of B and B2a, B2b, B2c for a round of B2. It is written in the space as `data-ss-code`, so it never changes when a design is added or taken away, and "make B2 bolder" names one design. The tabs and the frames menu show it too. `fold.js` gives a space made before this its codes on the next save. The canvas needs Spacesheep's side of this; until that is live it shows numbers as before.
- Another round draws three new versions in a Shepherd turn too. They stand in a row of their own below everything on the canvas, the middle one right under the design they came from, and that design stays as it was. Before, a turn with no shell had no steps for a round, and Shepherd redrew the design in place. references/shepherd.md now has them, with the same places `fold.js round` uses; SKILL.md and revise.md say never to redraw the design itself.
- The menu item and the bar's button say what they do: "Another round of Night Watch: 3 more below it", in the tooltip and in the chat. The button's label is still Another round.
- Pages made before this keep the shorter line until `fold.js push` or `kit` brings them up to date. Shepherd reads the shorter line the same way.
- A Shepherd turn's versions have no line drawn to the design they came from. `fold.js` draws it on its next save.

## v1.2.68

- The skill's page shows its explainer: spacesheep.yaml names the space, `space: "@james/design-skill"`. It has three live directions made with the skill, the same request without it, and a comment turned into a change. Nothing in the skill's words or scripts changes.

## v1.2.67

- A choice of colours on the Prototype panel (a Background, an Accent) now has to name its colours. check.js flags a choice whose label or token says background, ground, colour, accent, tint, palette or bg and has no `data-swatches`, so the panel draws a palette of swatches instead of word buttons. SKILL.md's States paragraph says colours go in `data-swatches`.
- Pages made before this keep word buttons until `data-swatches` is added to their colour choice by hand.

## v1.2.66

- On a phone the Prototype panel loads folded to its one line at the top, with its values ("Beige · Dark · The owner"), instead of open with its rows above the design. The starter's markup no longer opens it; the panel's script opens it on a window wider than 41.5rem, the same edge where it moves to the side, so a phone never shows it open first. It does this once for each panel, so a panel someone folded or opened stays that way as the page changes. In Chromium, fresh loads at 390 and 664 px start folded (a 45 px line at 390) and 680 and 1440 px start open at 280 px.
- Pages made before this keep `open` on their panel until edited by hand.

## v1.2.65

- The frame pager's ‹ and › no longer move as you step through frames. The name and the place (`9 of 13`) each keep one width, the longest they can say, with the name centred in it, so the arrows stay put whichever frame is open. A name over 24ch ends in … and the name's tooltip holds it whole. The place uses even-width figures, so `10 of 13` is as wide as `13 of 13`. On a 13-frame page in Chromium, › sat at one position for every frame at 1440 and at 390, also after a resize; before, it had 13.
- h or k steps to the previous frame, l or j to the next, beside ← →. The keys are skipped while typing in a field, in a menu that shows, in the Prototype panel, with a modifier held, or when a frame's own script already took the key. The arrows' tooltips name them.

## v1.2.64

- The Prototype bar becomes a side panel: an inspector at the page's right, under the bar, with one row per state (its name on the left, its value on the right). At desktop width it is 280 px wide, and its head folds it to a 44 px rail. The page's content gives up that width, so nothing sits under it, and on the canvas the zoom controls move left with it. A choice is drawn as segments (two or three in a line, four as a 2×2 grid), a colour choice (`data-swatches`) as a palette of named swatches, a switch as a toggle, and sliders run the full width. Keep these and the Sample note sit at the foot. On a phone (bar under 40rem) the panel is one line at the top: folded, it shows the values ("Beige · Dark · The owner"); tapped, it opens and pushes the design down, with 44 px targets. The arrow keys move and pick within a choice, and Esc on a control returns focus to the panel's head (Esc on the head still goes Back). It reuses `wire()`'s controls. With `?ss-check` the layout check hides the bar, so each direction is measured at full width.
- Pages made before this keep the black strip: `fold.js kit` leaves the controls block as the page has it. A tab left open across the update keeps the older Esc until it is reloaded once.

## v1.2.63

- The layout check no longer calls words "cut off by the box around them" when the page truncates them on purpose or keeps them a scroll away. Now a word past the first box that clips it is a cut only where that box hides it (`overflow` `hidden` or `clip`) and the browser draws no sign of the cut. Words in a box that scrolls that way (`auto`, `scroll`) are a scroll away. An ellipsis (`text-overflow`) counts on a block container's own lines, at the side where it is drawn: a flex or grid box draws none. A line clamp counts when it, not a height, ends the box, and the box is tall enough to show the line that ends with its marker. The check finds this out by taking the box's heights off for a moment, then putting its style back as it was. So an inactive clamp on a fixed-height block, or a clamp in a box too short for its lines, is still a cut. On a 13-frame page with clamped descriptions, ellipsis pills and a sideways-scrolling table, cut faults go from 44 to 0 at 390 px. A page made before this release keeps its own check until `fold.js kit` writes it again.

## v1.2.62

- A page with more than 3 frames no longer wraps its frame tabs over several rows of the header (four or more on a phone). One compact pager takes their place: `‹ name · n of N ▾ ›`. ‹ and › step to the previous and next frame; on the canvas with none open it reads "All N frames" and › opens the first. The name opens a menu of every frame, numbered in the page's order, under its `data-ss-group` name, with frames that have no group under "Other frames" (no headings when the page has no groups). The open frame is checked, and over 8 frames the menu gets a filter. Keys: ↓ opens the menu and ← → step; in it ↑ ↓ Home End move, Enter or Space opens a frame, Enter in the filter opens the first match, and Esc or Tab closes it with focus back on the name. The menu opens in the top layer, so a frame's own fixed bar or nav can't draw over it. On a phone with a frame open the pager takes its own row. 3 frames or fewer keep their tabs. The pager is part of the switcher, so `fold.js kit` brings it to an older page.

## v1.2.61

- A choice of colours on the Prototype bar (a background, an accent) shows each option's colour as a chip before its name, like a palette. The page gives the colours with `data-swatches="#f8f7f4|#ffffff|…"` on the choice, one per option, in the order of its `data-options`; the starter's bar comment shows how. Each chip is 20 by 12 px with a 1 px grey ring, so a white or near-black option stays visible on the bar's black and on the chosen segment's white. The option's name stays the button's words and its accessible name; a value the browser can't read as a colour gets no chip. check.js flags a choice whose `data-swatches` count differs from its options, or that has a blank entry. A page made before this release keeps its own bar script, so it shows chips once that script is written again. shepherd.html may be 33,000 characters (was 32,500).

## v1.2.60

- A round's line no longer cuts across frames, their label rows or about blocks' words when a version sits beside its parent's row or above it. Before, `fold.js` drew every line as if the version sat below: up to a turn, across, and up into the parent, so a version moved up beside its parent got a line through the row's frames and words. Now such a line, and any line whose plain route and detour are both blocked, takes the shortest way with the fewest turns along the gaps between frames, about blocks and group names, 24 px clear of each, from the parent's bottom or side to the version's top or side; a line with no clear way is left out. The plain route and its detour also keep off other frames' label rows now. Lines end square, so no dot shows at a line's start; an older page gets the square ends at its next push or save. references/directions.md (Groups, Rounds) says a version can be moved anywhere and its line follows.

## v1.2.59

- Two canvas groups whose frames sit among each other's no longer push frames off the canvas. Before, `fold.js` moved one frame right at a time, which left part of that frame's own group behind, so its box stretched across the other group and the moves never ended (frames reached x ≈ 365,000 before the 200-move cap). Now, when a move would split a group, the later group in reading order moves down as one, under the earlier box, with room for its name to show at Fit. If 200 moves still don't settle it, the page keeps its own positions. A group's name now sits on the canvas's own background, with a little padding, above the rounds' lines and every box's line, so no line runs through it; `fold.js` writes the boxes after the rounds' lines. An older page gets the new order and the new group style at its next push or save. references/directions.md (Groups) names the 200-move fallback.

## v1.2.58

- A Design canvas can hold named groups: a dotted box behind a set of frames with its name over the top-left corner, like a section in Figma ("Icon design", "Kanban views v1", "Kanban views v2"). Each frame in a group carries `data-ss-group="<Name>"` on its section's opening tag, and `fold.js` draws every box in one block (`<div data-ss-groups>`, behind the frames) at each push, fold, round and save: 32 px round the frames and their about blocks, a 1 px dotted line and 13 px name on screen at any zoom (the name down to 10%), in light and dark, left out of export and print. To keep boxes clear it moves frames only as needed: a group's frames in a row come together, a frame or row a box would cover moves right or down, and a group whose box would cross another's moves right, 64 px clear of it, so two boxes never overlap. Round lines go round boxes their ends aren't in. A page with no group is unchanged. The canvas's number box is opaque, so a box's line never shows through it, and an older page gains the groups style, the number box ground and the box fit at its next push or save. references/directions.md (Groups) says when to make one (more than one kind of thing on a canvas, or two or more rounds) and revise.md gives a new round's versions their own group on a canvas with groups.

## v1.2.57

- Each direction's helper shows on the Design canvas as a named cursor on the block it is drawing, with its status beside the name (the canvas's pill reads `Name · status`). While the writer runs, `fold.js` posts every direction's newest block and its status line to the space's agents door (`/api/space/<id>/agents`) with the CLI's own key, on each change and every 15 s; it takes a cursor down after 2 minutes with no change, and all of them when the writer stops. The name is the status line's words before its colon (else the direction's slug), and a newest part with no status line clears that cursor's line. `SPACESHEEP_APP_ORIGIN` sends the cursors to another app, and `SPACESHEEP_BETA=1` sends the beta cookie so a beta build takes them. A 401, 403 or 404, or five failures in a row, turns cursors off for that run, and the log names only the door's HTTP status. With no key, nothing is sent.

## v1.2.56

- Dragging or zooming a big Design canvas no longer restyles every block on each move. The stat row's rule for a last third item, `.k-stats:has(> :nth-child(3):last-child) > :last-child`, is now `.k-stats > :nth-child(3):last-child`, which picks the same item without `:has`; under a container query the `:has` form made the browser re-check every block's style on each pan and zoom. On a large Design page in headless Chromium, style time per paint on a drag went from 157 to 14 ms and zoom from 83 to 50 ms, with no visible change. base.html and starter.html have the new rule; `fold.js kit` rewrites the old one in an older page's starter style.

## v1.2.55

- Each direction's ⋯ menu has Design review, under Use this and Another round. It says "Design review of <name>" in the chat, and the agent reviews that direction alone (with its views) against the design laws, pinning its findings on it (references/laws.md). New pages have it from the starter and rounds; `fold.js kit` adds it to an older page's menus, last in each, leaving whatever else a menu holds as it is.

## v1.2.54

- An about block no longer holds 560 px whatever its words need, and rows of frames no longer stand far apart. A save with pictures now measures each block's words at their largest type (36 px, the canvas's under 36% zoom), and fits the block to them: its height (a `height` in its style) is those words plus 80 px, the room they leave over the frame at 20% zoom, within 120 to 560 px (under 20% the about script takes their type down, as before, and under 10% the blocks hide), and it stands that height plus 120 px above its direction. Then each row of frames moves up to 320 px under everything above it (the gap rounds use), never down and never so close a block meets the row above; the first row stays put, and anything else on the canvas moves with its row. Round lines end at a block's real top. The page is placed again and pushed after the pictures; the next save keeps it. check.js takes a fitted block's own height as its place. A save with pictures brings the starter's layout check to a page with an older one (between its marks), so an older page measures its blocks at its next save; a save whose fitted page can't be pushed fails, saying so. Rows are bands of frames whose heights overlap, so frames side by side at slightly different heights move together; a row with no block keeps 240 px over its frames for the canvas's label row; a row with anything else on the canvas in the gap above it comes up only by its blocks' slack. On a page laid out like PROJ-28's, the canvas goes from 13,224 to 9,156 px tall.

## v1.2.53

- A design review's pins read better in the page's comments. A pass starts with ✅ instead of ✓, which was easy to miss. No pin starts with a number any more: the comments show a line like `2. ...` as a list numbered 1, so every pin read `1.`; the reply still numbers the misses, in the order pinned, for "fix 2 and 4". The law's name is in bold, and a pin shows values rather than describing them: colours, sizes and counts in `code`, and a miss whose fix changes values can end with a small Now / Fix table (not in a Shepherd turn, where a pin is one line). With a shell, a pin and its quoted words are written to `pin.md` and `quote.md` in the review folder through quoted heredocs and posted with `"$(cat ...)"`, so backticks, `$`, quotes and line breaks reach the page as written; typed inside double quotes, the shell ran what was in backticks and dropped inner quotes, which broke the exact match of a quote. (`pin=$(cat <<'PIN' ...)` was not used: macOS's bash 3.2 can't parse it when the pin holds an apostrophe, as in Fitts's law.)
## v1.2.52

- A round's line no longer runs through other frames. `fold.js round` drew each version's line straight up its column to its parent, so a version placed rows below its parent crossed every frame and about block in between. Now, when that straight route would come within 24 px of a frame or an about block, the line leaves the parent 96 px under its bottom, runs down the nearest clear gap between columns, and comes across above the version. A line with nothing in its way is drawn as before. Pages built before get the new route at their next round.

## v1.2.51

- A frame's caption in its about block no longer carries the frame's number. The canvas already shows that number twice (its number box and the frame's label row), so the caption list was a third copy. The about script stops writing `data-n`, and the caption's `::before` is gone, in base.html, starter.html and shepherd.html. Pages built before keep their own copy of the old rule until their next kit update.

## v1.2.50

- A space made as a live link before Design starts (another skill's first step, or the MCP's `live_link`) is now a new build: `fold.js start <link>` treats its "Spacesheep is working on it" page as blank only while it is that page as made (its own lines in `<main data-ss-work>`, nothing else a person could see), so the starter and the empty canvas go up instead of a revision of the placeholder. Before, the build skipped the starter. A design written into the placeholder (its description and main kept) is still a revision.
- `fold.js start <link>` on a blank page opens the space in the person's browser, as `start --new` does, so they watch it fill in rather than finding the link in the chat. The same guards hold: never over SSH, in CI, on a Linux with no display, or with `SPACESHEEP_NO_OPEN` set. A page with a design on it is a revision and opens nothing.
- SKILL.md's first step names a live link made earlier in the session as the space to start on, so a build never makes a second space beside it.

## v1.2.49

- A review against the design laws is now pinned on the design: one comment a finding, on the block it is about, quoting its words. Up to eight misses (`<n>. <Law>: <what it says>. Here: <this part>. Fix: <the fix>.`) and up to three passes where a law is visibly at work (`✓ <Law>: ... Here: ...`), so a design that keeps the laws still shows them. The reply lists the misses by number and asks which to fix; nothing changes until the person says ("fix 2 and 4"), and each fixed pin gets a `Fixed: before → after` reply and is resolved. Pins go through `spacesheep comments create --block --quote` with a shell, Shepherd's `@comment` line, or the MCP's `create_comment`. The reply says pins are seen by everyone who can open the page.
- "Review it and fix what you find" runs Fix, then show: the fixes as one revision, then a pin per change with before and after; the page's versions are the undo. Through the MCP alone the pins follow the saved version. In a Shepherd turn, whose comments go out before its edits are saved, the fix turn pins nothing and lists the changes; the pins (and `Fixed:` replies) come on the next turn, on the saved page.

## v1.2.48

- Asking for "a design review" (or "review the UX", "review this page") now runs the review against the design laws. The skill's description names a design review, so it loads for one, and its first line sends any review of a design to references/laws.md. Before, only "review the UX" or "check it against design principles" did, and a design review could get a general review instead.

## v1.2.47

- Each of the 15 design laws now goes by its name in design theory, with its everyday words in brackets: WCAG contrast ratio, visual hierarchy, the Von Restorff effect, the Gestalt law of proximity, Fitts's law, Hick's law, measure and leading, F and Z patterns, the serial position effect, Jakob's law, safe area and bleed, the Doherty threshold, content precedes design, consistency and standards, and the POUR principles. references/laws.md gives each one why it works and its source (who, and when), and says where the skill's own number is advice or stricter than the source (24 px as large text, 44 px targets, the two-accent cap, 400 ms and 150 to 300 ms); each kind's file gives the why beside the law, and for a replaced law why it still matters.
- The reply after a design names the law behind its main choice and why, in a few words (section 6). A law review names each miss's law and why it holds, then up to three lines where a law is visibly at work in the design.
- docs/laws.md: the laws for people, each with what it asks, why and where it comes from, linked from SUMMARY.md.

## v1.2.46

- docs/ holds the skill's user docs, for people rather than the agent: index.md (why to use it, how to start, the typical flow, every kind of design), one short page per kind (landing.md, prototype.md, product-screen.md, phone-view.md, components.md, deck.md, paper.md, object.md) and SUMMARY.md, their order in mdBook's shape.

## v1.2.45

- A new kind, an object (a package, label, bottle, box or merch), in references/kinds/object.md and section 4's table: each direction is the object itself, drawn in CSS at its real proportions on a set-size frame (`data-object data-ss-frame="1000x1000"`), with two or three views of its own size after the directions: its flat artwork at 4 px per mm, and one view the front can't show (a lid from above). A label keeps a shop's hierarchy, each fact once on its panel, back-panel type at 12 px or more, and nothing clickable. Its design laws are in the file's own terms: type is replaced by the 12 px floor (or the market's legal minimum), and tap targets, first-and-last, motion and access don't apply. references/laws.md gains its column.
- check.js: a direction marked `data-object` is an object, whatever its frame's size (a web screen may have a set size too, 800x600). The brief's facts count across the object and all its views together, of any size, so a fact sits once where a real label puts it, and its frames wider than a phone skip the phone's width rules. Unmarked set-size frames keep every web rule. fold.js round gives an object's versions its mark, and a version with no views of its own counts its facts with the views of its nearest ancestor that has some, a round after a round included.
- Directions stay inside the look the person picked, with no gimmick the brief didn't ask for (references/directions.md).

## v1.2.44

- Each kind's file ends with its design laws, in its own terms: the 15 laws (contrast, one place for the eye, one accent, grouping with space, tap targets, few choices, readable type, reading order, first and last, familiar patterns, the safe area, motion, real content, tokens, access), each stated in full with how this kind keeps it on top ("Here:"), or marked "replaced here" where the kind's own rule stands instead (a product screen's own accent, control sizes and type; paper's 9 pt floor), or why it doesn't apply. A phone or tablet view's lines win over its direction's kind file, except a law that file replaces. SKILL.md's section 3 no longer carries the hierarchy, accent, access and motion rules or the body type sizes: the kind's file does.
- references/laws.md holds the full list and a grid of how each kind keeps each law. A build never reads it: only a review the person asks for, or says yes to when offered once after a first version (section 6). A review request is routed at the top of SKILL.md, before `fold.js start`, and changes nothing: no `fold.js` step and no push. Fetching the skill for a review puts up no status either: SKILL.md's fetch status is for a build. It reads the saved page with `spacesheep read <link> index.html -o <folder>-review`, outside the design's folder (or with the source tool, with no shell), uses a picture only when it is of that version, and marks what neither source nor picture can show (keyboard use, tap speed, motion) as not checked. check.js still runs every time.
- SKILL.md is 19,445 characters, from 19,989: section 4's table names each kind's file without its folder, and section 5's contrast look points at the kind's file.

## v1.2.43

- The same files as v1.2.42: this tag was set on v1.2.42's commit by mistake. v1.2.44 carries the changes meant for it.

## v1.2.42

- SKILL.md is a router, 19,989 characters from 39,967: the rules every design keeps (the brief, one design or directions, building it so it works, the checks, the reply), then a table of kinds. The agent picks one primary kind and reads its file: references/kinds/landing.md, prototype.md, product-screen.md, phone-view.md, paper.md, deck.md or components.md, each with its worked example. prototypes.md, product.md and views.md moved there word for word.
- Order of work's steps 2 to 6, the save, the helpers, the starter's frame and the kit's list moved word for word to references/build.md, read with the kind's file and references/directions.md as `fold.js start` runs. Step 1, the commands rule and a line per step stay in SKILL.md. A helper reads helper.md, SKILL.md section 3 and its kind's file; helper.md carries the kit's list too.
- Revising (section 7, the pick, the Decisions log's form) moved word for word to references/revise.md, read with `fold.js read`. SKILL.md keeps change only what was asked, keep the person's edits, every change a version.
- A brief of one kind plus a phone or tablet view ("a landing page with a phone version") reads its primary kind's file and references/kinds/phone-view.md, and a helper's prompt names the view's file when it draws one. Section 7 names `fold.js start <link> "<what you'll change>"` for a folder with no space yet, beside `fold.js read`.
- `fold.js save` or `stop` as the only way to make a version moved from Never to build.md, since a no-shell turn makes its version through the MCP.

## v1.2.41

- An agent with no shell that has only the Spacesheep MCP (a Claude.ai or ChatGPT connector) takes the no-shell path, as a Shepherd turn does: SKILL.md's first line sends it to references/shepherd.md, read with `get_skill` and its `path`. Its new Through the MCP section says how: questions in the agent's own chat, never on the page; for a new space, `create_live_link` first and its link in the reply at once; the page published whole with `create_version` and `keep_others`, so a space's other files stay; `push_live` between steps. Today's tool names come first, an older connector's in brackets (`deploy` with `uuid` and `version_name`, keeping other files by `staged_sha`; `live_push` with `uuid`).

## v1.2.40

- `fold.js start --new` opens the new space in the person's browser as soon as the space is kept, before the empty canvas goes up, so they watch it fill in. It opens nothing over SSH, in CI, on a Linux with no display, or with `SPACESHEEP_NO_OPEN` set, and runs detached, so a slow browser never holds the run. The link stays in the `made a new space` line either way.

## v1.2.39

- SKILL.md's command rule says the `fold.js` and `check.js` commands are never kept in a shell variable: zsh doesn't split an unquoted `$F` into words, so it looks for one program named by the whole command and the call fails with exit 127.

## v1.2.38

- An about block's words sit at the foot of its 560 px, just over its direction's label, instead of at the top, so a short intro no longer leaves an empty band between the words and the design. They end 40 px on screen over the frame at any zoom, clear of its label row: zoomed in they come down into the 120 px under the block, zoomed out (under 33%) they go up into it, and under 10% zoom, where they would be 3 px tall with no room left, the block hides. A row's blocks now end on one line. Words that would run out of the block's top take a smaller type, as before, so zoomed in they also get the room under it (base.html, starter.html, shepherd.html; references/directions.md).

## v1.2.37

- Pictures without an image tool. `fold.js image <slug> --make "<prompt>" [--aspect 3:2]` has Spacesheep draw a direction's image from the prompt (`spacesheep images generate`, CLI 1.42 or later, on the person's or their group's Gemini key, about 15 s), then takes it as it takes an image tool's: into `work/assets/<slug>-<n>.jpg` with the `<img>` to use. An agent with no image tool of its own (Claude Code) runs one per direction, all at once, right after the frame's push. With no Gemini key it adds nothing, says so, and the directions carry themselves; the lead says once that Settings → Integrations gives pictures. Shapes are the ones Spacesheep draws: 3:2, 2:3, 4:3, 3:4, 16:9, 9:16, 1:1 and 21:9 (3:4 for a phone). Its picture is kept byte for byte up to 768 KB, so the content credentials Spacesheep signs into it stay; a bigger one is made smaller like any other. The visible Generated photograph mark stays either way.
- `fold.js image` shrinks a JPEG over 400 KB as it does a PNG (at most 1600 px on its long side, under 400 KB), with a baseline JPEG decoder in plain Node; before, it refused one. The pixels are turned upright first, as the file's EXIF orientation says, so a phone's portrait stays a portrait. A progressive JPEG is still refused, by name. Re-encoding drops the file's metadata; the page's Generated photograph mark stays.

## v1.2.36

- A landing-page direction is the whole page a visitor scrolls, not one screen: its top, then the 2 to 4 sections its facts need (how it works, the price, the closing action), each its own part. The 2-minute budget is for the top. SKILL.md section 4 and helper.md say so.
- One simple object drawn in a few SVG shapes (a boat, a cup), in the direction's colours, is allowed; people and scenes drawn in SVG still aren't. directions.md's Imagery axis has it between photographs and type alone.

## v1.2.35

- Helpers keep the lead's look. check.js names a part that sets its direction's tokens (ground, ink, surface, accent, muted, `--font-display`, `--font-body`) to other values than the lead's in draw/frame.html, or names a font family the lead's stacks don't hold (a helper's cream ground and Impact), once per part. A part repeating the lead's own values passes. helper.md says the look is the lead's, and that nothing from the Never list goes in.
- The lead writes the Prototype bar's Sample note, naming each `sample:` line; helpers never write the bar.
- `fold.js -C <folder> start --new "<title>"` makes its folder when it isn't there yet. Any other step in a missing folder still stops.
- `grep` in a command is allowed where the client has no Grep tool (Codex has none); Read, Grep and Glob stay first.

## v1.2.34

- A screen in an existing product puts the frame up first. `fold.js start <link> "Reading <app>'s look"` shows what's happening, the frame goes up from the brief within 90 seconds as for any design, and only then come the look file and chrome (references/product.md), before the helpers. Its first top is due by 3 minutes, not 2. Before this, the frame waited for the look and took 217 s.
- The app's own font comes along. `fold.js font <file> "<family>" [weight] [italic]` puts a font file the repo holds (WOFF2, WOFF, TTF or OTF, under 400 KB) in the page's head as an `@font-face` with a data URI, in work/index.html and draw/frame.html. So every direction and every picture draws it, and the space still works offline. The same family, weight and style again replaces it. A font that would take the page past 900 KB is refused, since a revision's read can't bring back a file over 1 MB. product.md says a font file in the repo counts as given.
- The app's own colours stay as they are. A pair the product itself sets under 4.5:1 gets a brief line with its values, `app: --brand-muted #64748b on --brand-surface #f1f5f9`, and check.js prints it as a `note:` instead of failing it while the tokens hold those values, so nobody lightens the brand to pass; a changed colour fails as any other. Without the line, the failure says how to add it when the page has a look file.
- The hand-off maps to the app. For a product screen, handoff.md asks for each token with the app's token or class it came from (leaving out the starter's bar and scale), each part with the app's component file, the route and page file it becomes, and says the header, sidebar and footer are the app's: build only what sits in the content area.

## v1.2.33

- The pictures are honest about type. The save's layout check names a word split across two lines with no hyphen of its own (Cangg/u) as a fault, `broken`, at the width it happens. check.js names the CSS that causes it, `overflow-wrap: anywhere` and `word-break: break-all`, with the fix: room for the column or a smaller size, never `nowrap`.
- The layout check also names words a picture or other words are drawn over (`overlap`): a photo run into the next section, its caption on a line of text. It looks where a line (held to its own block) meets a picture or another line, then asks the browser what it draws on top in the middle of where they meet, so words set on a photo on purpose pass, and a picture over only part of a line is caught. A word in a script that breaks between letters anyway (Chinese, Japanese, Korean, Thai and their neighbours) is never `broken`, and a page language the browser won't take (`en_US`) falls back to its default.
- A save of the same files as the space's newest version makes no version, and now says so: `unchanged: version "Frame" already holds this page, so no version "Three directions" was made`, where it used to say `saved: ok`.
- A face a direction names first for its display or body type, and the picture's browser lacks, is a `font:` line of its own after the save. The pictures show the next face in that stack, as a phone without it does, so the look checks that face. It is measured by text width, since the browser's font check says yes to any name. It is a note, not a fault.

## v1.2.32

- Prototypes have their own mode. A page whose every direction is a phone frame is one flow of screens: check.js asks for each fact in the brief on some screen (not on every one) and the Sample tag on one, and no screen needs an about block (push takes the starter's away). On design-run-a's booking prototype that is 22 failures down to none.
- The save pictures a phone, tablet or fixed-size frame once, at its frame's width (a phone screen at 390, never stretched to 1440). A prototype's flow is pictured once more in each other value of every switch or choice on the Prototype bar (`dates-full-1-390.png`), so Full is seen as well as Empty: the starter's check reads `?ss-state=--full:1` from the picture's address, sets that value on every direction as the bar does, and runs each ssDraw function again. A save takes at most 48 state pictures, 8 pictures at a time, and its last line names any states past them; a page whose check script doesn't read `ss-state` (one from before) gets none, and a line saying `fold.js kit` brings it. A page with a device view is no flow.
- A switch or choice a script reads (`dataset.full`, `data-full`, `getPropertyValue('--full')`) counts as drawn: check.js no longer asks for a CSS rule per value then.
- references/prototypes.md: each screen is a `section.direction` phone frame (`direction-<screen>`), so it gets parts, a status, a menu and pictures; links go to `#direction-<screen>`; each screen draws a state from its own section, since on a phone a value lands only on the screen that's open.

## v1.2.31

- Images made for the brief. With an image tool (Codex's image generation today), the lead asks it for each direction's lead image in the frame's message, in that direction's own art direction (references/directions.md, "Images"), and `fold.js image <slug> <file>` puts each in `work/assets/<slug>-<n>.jpg`. A PNG becomes a JPEG at most 1600 px on its long side and under 400 KB, in plain Node with no other program. The frame's save waits for them, so the first version carries them; each helper's prompt names its image, which leads its top with a "Generated photograph" Sample mark. Without an image tool, nothing changes. Never a likeness of a real person, nor of a real place or product the person named.
- A live push sends the page alone, so an image no save has carried yet is pushed as an empty image holding its place (`data-ss-held`), never a broken one; the save that carries it pushes the page again.
- A space too big to read whole (images over the store's limits) no longer stops `fold.js read` or `start <link>`: every file is read from one version, the newest when the read starts, page by page of its file list, by its path (an image's bytes too), and the next save builds on that version (`--base`). A file over the 1 MB a read gives is kept if the folder has it; one it lacks is named. Either way a save refuses while it isn't in the folder, since a save without it would take it out of the space.
- A save fails, before anything is sent, while the page uses an image (`src`, `href`, `poster` or `url()`) that isn't in `work/assets/`: a save without it would take it out of the space, or never put it there. Once nothing uses an image, a save may drop it.
- How to make images moved to references/directions.md ("Images"), and a direction's phone and tablet views, word for word, to a new references/views.md, so SKILL.md stays under the 40,000 characters a version may hold. SKILL.md keeps one line pointing at each.
- check.js: an `<img>` from another host, one whose file isn't in `work/assets/`, one with no alt, a direction whose made image has no Generated mark, and a file over 1 MB in `work/assets/` are each a failure. So is a heading said twice in one direction (a band's heading repeated as the closing one); the same heading in two directions is fine.

## v1.2.30

- fold.js names the skill on every deploy (`--skill @spacesheep/design`): the new space at start, each save and a copy. A Design space then counts as made with Design on the skill's page. A CLI or server without the field publishes as before; spacesheep 1.39.0 is the first CLI that sends it.

## v1.2.29

- States sit on a Prototype bar: a black strip under the tabs, always shown, where each switch or choice is a row of labelled segments (Screen: Skill page | Author page). Tapping one changes every direction on the canvas, or the open one. The hidden Tweaks pane is gone. Keep these shows only when the bar holds a value to settle (a colour, a slider); a bar of states only has none. Up to 8 states.
- A screen inside a product that already exists starts from that product (references/product.md): a look file, `draw/DESIGN.md`, with every value copied from the app's code, and its chrome, `draw/CHROME.html`, the app's real header and sidebar. Every direction sits inside that chrome and keeps the app's type, colours and buttons. Directions differ in the screen, not the look. The chrome's styles are scoped under its root class, it uses no colour in a style attribute, and the logo is in the frame once, as a hidden symbol.
- Dark, when the app has a dark theme: the look file has a Dark column taken from the theme, and a Theme switch (Light | Dark) draws the whole screen dark, chrome included. Parts keep every colour in tokens, so nothing stays light.
- What a state hides is never a link in it. When Private hides the files, a fact that pointed at a file is plain text.
- Sample marks for made-up data: a `sample:` line in the brief, and a Sample tag beside each made-up value in every direction and on the bar. check.js asks for both, reading `sample:` lines only from the brief itself. A Sample tag takes the design's muted ink.
- An about block's words take a smaller type, in steps down to 60%, rather than run past the block's 560 px into the frame's label. shepherd.html leaves this out for its size; `fold.js kit` brings it.
- The layout check skips the hidden contents of a closed `<details>`.
- Keep these names only the values the person changed, where they changed them: in the open direction, or on the canvas for every direction. The bar shows the first direction's values, so an untouched one would have overwritten the others' own, and one direction's edit is never offered for another. It is disabled until a value changes.
- A bar that holds only a Sample note still shows (base.html and shepherd.html).
- For a screen in an existing product, SKILL.md's step 2 makes the look file and chrome before the helpers start, or before your own tops without helpers.
- shepherd.html may be 32,500 characters (was 30,000), for the Prototype bar. use_skill reads up to 40,000.

## v1.2.28

- Each direction says what it is, on the canvas above it. Its about block holds an intro of 2 or 3 sentences (what it is for, and how to try it), a spec row (Type, Colour with the direction's swatches, Density, Modes) and a numbered caption for each of its frames, the direction's and each view's, with its size ("Ledger, light · Desktop 1280 × 800 · six bills, the next due on top"). The canvas numbers the captions as it numbers the frames.
- The block is `<aside class="about no-print" data-about-of="<slug>">`, at the start of the canvas area: commentable, and outside the design, so no picture, PDF, HTML export or build prompt carries it, and without the canvas it doesn't show. Its type stays 13 px on screen at any zoom (20 to 36 px on the canvas), so it reads at Fit. A row's blocks start on one line, so their intros read across.
- Under 600 px of canvas width (a phone at Fit) the blocks hide, and while a direction is open full page the bar's line shows its intro instead of its one-line summary, in base.html and shepherd.html alike.
- base.html and shepherd.html have one per direction, with an empty `part:<slug>-about`. `fold.js push` renames the starter's with their directions, keeps each 680 px above its direction and as wide as its frame, and drops those of directions a single design removed. `fold.js round` gives each version one and joins its line to the block's top; `fold.js copy` keeps only its direction's; an older page moved into the canvas area takes its blocks with it.
- check.js names a direction whose block is missing, still a placeholder, out of place or the wrong width, an intro outside 2 or 3 sentences or over 60 words, a spec row missing a field, a frame with no caption or one without its size, a block outside the canvas area, a caption outside the block's numbered list, a direction whose slug is another's about part (`<slug>-about`, which `fold.js round` also refuses as a name), and a block that quotes the request. A page made before about blocks (no blocks and no about script) isn't asked for them; one whose blocks were all taken out is. fold.js reads and writes only the blocks inside the canvas area, never one quoted in a comment or script.
- SKILL.md points to references/directions.md, "About blocks", which says what each part holds; references/helper.md (the about part is a helper's last, and a view adds its caption) and references/shepherd.md (Turn 2 writes each block whole) say how.
- shepherd.html may be 30,000 characters (was 26,000), for the about blocks, their styles and the script that numbers them.
- The bar wears Spacesheep's own buttons. Every key on it (Back, the tabs, Tweaks, Use this, Another round, Export, the device views, Keep these) is the app's button at its small size, 28 px (on a touch screen each answers a finger 44 px tall): a face, a 1px edge and a lip along its foot, light and dark, with the app's hover, press and focus ring. Use this and Keep these are the primary; the rest are secondary. The open tab, an open Tweaks or Export, a device view and the chosen Use this are pressed in with the purple edge, no longer filled black. Use this and Another round are two keys side by side, so they no longer break apart when the bar wraps on a phone (base.html, starter.html, shepherd.html).
- The ⋯ chips on the cards take the same focus ring.
- shepherd.html may be 26,000 characters (was 25,000), for the keys' light and dark values. use_skill reads up to 40,000.

## v1.2.27

- Every card's ⋯ menu shows at Fit in a narrow window. The canvas hides a card's menu when the next card's number would sit on it, and with directions 72 px apart that happened to all but the last card below about 1,000 px wide. The starter's three directions (base.html, shepherd.html) and each new round's versions now stand 320 px apart: at Fit in a 360 px window that is still about 22 px, room for the number. A page made before keeps its places.
- A card's menu nearer the window's left edge than its own width opens rightward, so the first card's Use this and Another round stay in view (base.html, starter.html, shepherd.html).
- The chosen card's mark beside its ⋯ is a bare ✓, named Chosen for screen readers and as its tooltip, rather than the words ✓ Chosen. The canvas hides a menu wider than its card on screen allows, so in a narrow window the chosen card lost its ⋯, and Another round with it. The tab and the card's line still say Chosen (base.html, starter.html, shepherd.html).

## v1.2.26

- The canvas is one block of the page, under the bar, not the whole page. Spacesheep's canvas now takes only what sits in `<div data-ss-canvas-area>`, and its whole-page `<meta name="ss-canvas">` is gone. base.html, starter.html and shepherd.html put every direction inside that block, after the bar, and drop the meta (`ss-canvas-focus` stays).
- While the canvas runs, the page is one screen: the bar, then the area filling the rest, inside whatever padding the viewer gives the page (64 px under its header), so the page never scrolls. The rule sets `html` to border-box and `body` margin to 0, so it holds on shepherd.html too. Without the canvas (a client copy, the save's measured pictures) the area is an ordinary block.
- The starter's canvas tests, in its styles and scripts, look for the area instead of the meta. The save's layout check (`?ss-check`) turns the canvas off by taking the area's attribute away.
- A page from before the area keeps working: its next save, `fold.js kit` and `fold.js round` drop the meta, put its directions, views, versions and round lines in the area, and bring its switcher up to the starter's.
- check.js flags a direction outside the area, with its line, and an area that is never closed.
- shepherd.html's questions card is a block above the bar and the area, and both stay hidden while it shows.
- The bar no longer shows the canvas's zoom %: the area draws its own zoom and Fit. On the canvas no tab is filled, as before. `fold.js kit` takes the old figure out of an older page's bar.
- The canvas hears keys only inside its area, and the bar sits above it, so the bar takes its own: on a tab, Esc goes Back from a direction open full page and a number key opens that direction, in base.html, the starter and shepherd.html.
- `fold.js round` puts a new round, and its lines, after the last direction inside the area even when that direction's `</section>` and the area's `</div>` share a line.
- SKILL.md, references/shepherd.md, references/after.md (the client copy drops the area's attribute and keeps its div) and references/prototypes.md say where the area is.

## v1.2.25

- A Shepherd turn asks its questions on the page, not in the chat. Turn 1 writes `assets/shepherd.html` whole, with the questions card first in the body: each question a row of toggles with the pick already chosen, an Other field where a free answer fits, and one Start designing button. The canvas fills in under the card as the turn writes.
- The card is pinned above the canvas at screen size. It and its styles come within the page's first 4,000 characters, so it shows a few seconds into the write. While it shows, the bar, the empty frames and the canvas's labels and chip are hidden, so the card stands alone at the top. Its button reads "Getting ready…" and stays off until the page's script, the turn's last write, has run, so an answer never arrives while the turn is still writing. Pressed, it says every answer in one line (`data-ss-say`), and the card says "Designing… the directions come next".
- A say the viewer refuses (`ss:say-refused`) opens the card again with the picks kept and the viewer's reason under them, so a second press sends. The viewer sends the line only while the button's title shows it, and puts its reason in the title for a moment: until the title is the answers again, the button stays off and a press never reaches the viewer, so a quick retry can't drop the answers in the chat box while the card says "Designing…". Answers changed in that moment are the line the title comes back to. A press the viewer greys (it can't take a say) leaves the card open with its reason.
- A full brief, or "go" before any questions, is one turn: shepherd.html with the card written hidden and the design filled in, in the first `@page`.
- Turn 2 matches each section whole, from its opening tag to the `</section>` after its own part marker, so one design removes the other two with no closing tag left behind.
- Overflow or a height on a direction's own section stops its frame scrolling on the canvas, so the wheel pans instead and the rest of the design can't be reached. SKILL.md section 3 and references/shepherd.md say never to set them, and check.js flags them in a direction's own styles and in the page's (the head, or a style between directions).
- Turn 2 reads the page once and makes the design with one `edit_document_source` call: the card is hidden, and the tokens, sections, drawings, controls and the answers line are filled in. A page that already has a version can't be written again with `@page`, so the starter goes on the page in turn 1.
- references/questions.md names the card as the place for a Shepherd turn's questions. The CLI path keeps its chat form.
- `assets/shepherd.html` is 24,767 characters, one `use_skill` read. New tests: the card is the body's first element and ends within 4,000 characters, pinned, with its button off; the page's script turns the button on, says every answer in one line, follows a change, and leaves a sent card as it is; a refused say opens the card with the picks and the reason, keeps the button off until the viewer's title is the answers again, and a retry sends; answers changed meanwhile are the ones sent; a greyed press leaves it open; the hiding rule names the bar, frames and canvas labels, never the card; each section is matched whole by its own marker; check.js flags overflow or a height on a section, in the page's styles too.

## v1.2.24

- Design works in a Shepherd turn, which has no shell for fold.js. SKILL.md's first line now sends that turn to the new references/shepherd.md, which replaces Order of work there.
- A new design asks first: turn 1 reads references/questions.md, asks in the chat and writes no page. Turn 2 reads the new `assets/shepherd.html` (18,810 characters, one `use_skill` read) and writes it whole as the page, with the title, tokens, sections, drawings and controls filled in.
- `assets/shepherd.html` is base.html's metas (`ss-chat`, `ss-canvas`, `ss-canvas-focus`), bar, tokens, sections and Tweaks, with a slim switcher: tabs, Back, Use this · Another round and the card menus. It keeps the rule that hides the card menu on the drawing, behind an open direction and for a single direction. It has no Export, device row, rounds, kit parts or layout check, and no `ss-workspace` meta, so references/shepherd.md has the turn write each drawing's blocks and styles itself, under its direction's selector. `tools/shepherd.js` makes it from base.html, and CI fails when the two differ. Its switcher marks stay, so `fold.js kit` later brings such a page up to the full starter.
- New tests: shepherd.html is what base.html makes; it keeps the metas and base.html's sections keeps the card menu's hide rule and has no Export; its script parses and can run twice; and `fold.js kit` turns it into the starter's switcher, Export, device row and layout check.

## v1.2.23

- A save whose deploy the CLI calls failed now checks, as a save stopped at its time limit already did, whether its version was made all the same (only its answer lost, for example when the server restarted mid-call). If it was, the save is a save: it says `Saved as version N`, goes on to its status and pictures, and nothing says failed. If not, the save ends with the CLI's own words, as before.
- A refusal on purpose (`Nothing was published` or `Nothing was deployed`) is never checked: that save made no version, so it ends `save refused` as before, whatever lands meanwhile.
- A version counts as the save's only when its message matches, it is newer than the space's newest before the save, and its page is byte for byte the `work/index.html` the deploy sent (read back with the CLI's `get_file`). Another writer's version with the same message and another page is not this save's. The same holds for a save stopped at its time limit, which matched on the message alone until now.
- New tests: a deploy that answers `deploy failed:` after its version is made, after another writer's same-message version, and after none; a refusal while a same-message version with the same page lands; a timed-out save with only another writer's same-message version. 64 tests, one skipped as before.
- The folder's hash is `f84feb75f907`.

## v1.2.22

- Spacesheep no longer has a Design workspace, so the page no longer declares one: `<meta name="ss-workspace" content="design">` is gone from base.html and starter.html, and from the first version `start --new` puts up. `start` still knows a first version from before, with that meta, as a blank page.
- The frame's Tweaks pane no longer waits to be hidden by Spacesheep's own Tweaks: it is the design's Tweaks wherever the page opens. Its CSS drops the `[hidden]` checks that were only there for that, and its comments say so.
- SKILL.md names the starter's two metas, `ss-chat` and `ss-canvas`, and says the bar's Tweaks button opens the controls. references/after.md: values set in Tweaks stay in that tab until Keep these sends them to the chat; nothing saves them on close. An older page's `ss-style` rules from Spacesheep's Tweaks are still changed or removed with their token.
- `fold.js kit` adds no workspace meta, as before; an older page keeps its own, which nothing reads now.
- One new test case (an older first version is still blank) and two new checks (no workspace meta in the first version or the starter): 62 tests, one skipped as before.
- The folder's hash is `2b87dca2e00f`.

## v1.2.21

- The design's own bar has Export, the last pill in its row, outlined like Back; on a phone it is its icon alone, with a 44 px tap. Its menu has the four exports a design had in Spacesheep's workspace: a PDF of one direction, a PDF of every direction, that direction as one HTML file, and a prompt for a coding agent. The one-direction items are for the direction open full page, else the chosen one, else the one the tabs show, and each names it.
- PDFs come from Spacesheep, not the page: each PDF item carries `data-ss-pdf` with the sections' `data-ss-id`, filled when the menu opens, and the viewer makes one sheet per direction at its own size, in page order. A refusal's why is said beside Export.
- HTML is made in the page from its own source: that direction alone, shown, with the person's Tweaks values, without the bar, the card menus, the round lines, `ss-` metas, or anything after the page's new end mark, `<!-- design: end -->`, which stays the body's last node.
- The prompt (sign in, read the space, build that section by its id, report what didn't match) is copied inside the tap, and says Copied only once it is; otherwise the prompt is shown to copy by hand.
- The menu takes the card menu's keys. `fold.js kit` brings Export and the end mark to an older page. SKILL.md's frame line names Export and asks for no download button of the design's own; the paper and flyer lines drop their Download PDF button. starter.html is made again from base.html.
- On staging, Spacesheep's PDF route given the PDF items' ids made one sheet for one direction and three, in page order, for every direction, each whole at its own size. The tap itself was checked in Chromium, Firefox and WebKit against a stand-in listener, not on staging.
- Tweaks' button is Keep these, one tap, where it was Copy for the chat. It carries the line `Keep these for <direction>: <Name> <value>, …` as `data-ss-say` and as its title, set again whenever a value or the shown direction changes and as the tap begins, so Spacesheep sends it to the chat as it does Use this's. A page opened outside Spacesheep, with no frame around it, still copies the line. SKILL.md reads the line as before.
- A chat button's `show-direction` action (`{"emit": {"name": "show-direction", "data": {"id": "direction-<slug>"}}}`) is handled by the page: the switcher opens the direction its id names, as its `#direction-<slug>` link does, and an id the page hasn't got changes nothing. It is in the switcher's script, so `fold.js kit` brings it to an older page.
- SKILL.md says `ss-workspace` adds Spacesheep's Tweaks; it no longer names a files bar.
- Three new tests (62 in all, one skipped as before).
- The folder's hash is `10b0f10a0399`.

## v1.2.20

- Each direction's card has a small ⋯ menu on its canvas label row, at the labels' own type and size, with two items: Use this (`Use <name>`) and Another round (`Another round of <name>`). Each sends its line to the chat through `data-ss-say`, as shown on the button. The chosen card reads `✓ Chosen ⋯`, and its Use this reads Chosen and can't be pressed again. On a touch screen ⋯ takes a 44 px tap.
- The menu works from the keyboard: Return, Space or ↓ on ⋯ opens it on its first item, ↑ and ↓ move with wrap-around, Esc closes back to ⋯ without leaving the open direction, and Tab closes it. A tap outside or on an item closes it.
- With a direction open full page, the bar shows Use this · Another round as one pill in two halves, one tap each, beside Back. It fits on Back's row at 390 px.
- A direction gets a space of its own only when the person asks for it in words: `fold.js copy <slug>` (new) deploys that direction alone, with its device views, as a new private space named after it. `work/` and the current space stay as they are. It is not a menu item.
- fold.js names each menu after its direction, and a round's versions get one. A page from an older starter keeps its lone pill, still renamed, with no menu put in.
- SKILL.md's pick, frame and rounds lines say the same. starter.html is made again from base.html.
- Two new tests (59 in all, one skipped as before).
- The folder's hash is `59d6e130d6c2`.

## v1.2.19

- Less code, the same pages: 146 lines of source come out of fold.js, check.js and the starter, with no change to what the skill makes.
- Parts are read only from `draw/<slug>/NN.html`, the form SKILL.md has taught since 14 Nov. fold.js and check.js no longer read the older single file (`draw/<slug>.html` with its `.status`), and a revision's read puts aside only a direction's frame and part folders.
- `fold.js round` takes the rounds' line rules from base.html, as `kit` already takes the switcher and check spans, so there is one copy and no test comparing two. base.html is read in one place, and only by the commands that need it.
- fold.js no longer writes `draw/<job>.pid`. Nothing read it: `draw/<job>.run` already holds the run's process group.
- The starter answers only to the kit's names, `.k-cards` and `.k-table`. The pre-kit `.cards` and `.stack` aliases are gone, and check.js's scroller message names the `k-` classes. Pages made before keep their own CSS, since `kit` replaces only the switcher and check spans. The chosen pill's rules are written once for the bar's pill and the cards' pills. starter.html is made again from base.html.
- `assets/switcher.html`, the old standalone switcher no step used, is gone, with its line in SKILL.md. Spacesheep's canvas check now starts from base.html.
- Three test assertions that pinned switcher source text go, each covered by a test that runs the script. Tests: 57 (56 pass, one skipped as before).
- The folder's hash is `bf47c368a70a`.

## v1.2.18

- A starter page Spacesheep can show at once. `spacesheep.yaml` names `assets/starter.html`: `base.html` without its directions, the same empty canvas `fold.js start` pushes on a blank page. A Spacesheep that takes the `starter` key shows it the moment Design is picked on a blank space, before the session has started, and `start`'s own push then changes nothing on screen. A space with no title now gets Untitled in its page (it was Design), as Spacesheep's starter does. A test fails if `starter.html` and `base.html` drift apart.
- More versions are a new round on the same canvas. `fold.js round <slug> "<Name>"…` (1 to 5 names) adds each version after the last direction. Each version gets its parent's frame and tokens, a pill and an empty part. They sit in a row of their own below everything, each joined to its parent by a line. The lines are one block behind the frames: 1.5 px at any zoom, stopping 24 px above each version's label, shown only on the canvas. Earlier rounds, and their comments, stay as they are. On staging, a comment pinned to a round 1 block stayed on it through two more rounds.
- On a phone, once a page has rounds, the tabs on the canvas are the newest round and the direction it came from. With eight frames the bar is 151 px of 844, where it was 250. The older ones stay on the canvas under their number keys, and one opened full page keeps its tab until Back. Without the canvas, and on a desktop, every tab shows. `round` numbers each round (`data-round`) and brings an older page's switcher up to date.
- A save pictures every direction, versions too. On staging, 6 pictures took 16 s, 12 took 32 s and 16 took 42 s.
- The chosen direction's ring is its frame's own edge (`outline-offset: 0`), 2 px at any canvas zoom, so it no longer runs through the canvas's label row.
- Seven new tests (57 in all, one skipped as before).
- The folder's hash is `642b92a710cb`.

## v1.2.17

- Use this design is quieter. A card's pill is a small outline chip in the canvas labels' type: 11 px mono, 24 px tall, with the number boxes' 1 px edge and 5 px corners, in the page's ink. On a touch screen it takes a 44 px tap without growing. The bar's pill is the same outline pill as Back, so the only filled thing in the bar is the open tab. Chosen keeps the outline and can't be pressed again.
- A pick from a Use this design pill carries no reason, so the reply asks once, in words, what made them pick it. An answer goes on the pick's Decisions line; nothing waits for it.
- Text on text. `check.js` flags display type set under line-height 1 with less than a fifth of its size clear above or below (margin and padding counted together; drop caps and floats aside). Its message says to give the type that room and keep its line-height. SKILL.md says a display stack must look right in every face it names, since a face the picture's renderer lacks can be taller, and the picture's look checks for text on text.
- One new test (50 in all, one skipped as before).
- The folder's hash is `a90bb6a4d426`.

## v1.2.16

- The starter's top bar is the frame, ready-made. While a direction is open full page it shows Back (`data-ss-canvas-back`, which the canvas takes; Esc too). It also has the tabs, Tweaks, and the zoom % in canvas view (`ss.canvas.zoom` and its `ss:canvas` event). There is no Reload button. The bar takes light or dark from the page's colour scheme, and its tabs wrap rather than being cut at a phone's width. In canvas view, with no direction open, no tab is filled.
- Use this design. Each direction's card has a pill on its canvas label row (`data-ss-canvas="label"`), and the bar has one while a direction is open. A tap opens the direction and sends Use <name> to the chat through `data-ss-say`. The chosen direction (`data-chosen`) has its edge and tab marked, and its pill says Chosen and can't be pressed again. fold.js names each pill after its direction.
- Faster start. `start` reads the page beside the space's details, puts its status up as soon as the id is known, and pushes a blank page's empty canvas the moment the read is back. SKILL.md's first line makes `start` the agent's first action. In one staging run, the empty canvas went up 19 s after the session got the ask (34 s before).
- The space's title is the person's. `start` keeps it in the page and says so, and step 2 no longer sets one. When it clearly doesn't fit the work, the agent asks once, at the end of its last reply: one question with three titles and Don't change, so a tap is the whole answer. `fold.js title` (new) renames the space and the page on the person's pick.
- Six prompt rules. Every direction shows the same real content, so the pick is about structure, not copy. An existing screen or mock shapes one direction only. Each direction's line says what it gives up, and the reply ends on one decision line. A big brief is narrowed to its most important screen, and the reply says what was left out. The Decisions log keeps the reason beside each pick and is read before new work. Dark mode is built when clearly wanted. When it's unclear, such as a venue open into the evening, the agent asks while light is drawn. Otherwise the page stays light. In a blind test against v1.2.15 (two people, two requests, one run each), rules 1, 2 and 6 were picked over v1.2.15, and nobody picked v1.2.15's designs.
- `check.js` passes the ids Spacesheep gives unmarked lines on save (`auto-<tag>-<hash>`), so a revision's check no longer fails on blocks the agent can't rename.
- Names and titles holding `$&`, `` $` `` or `$'` are written as they are.
- Seven new tests (49 in all, one skipped as before).
- The folder's hash is `7cb411fc95b4`.

## v1.2.15

- Phone and tablet views are part of the design. Spacesheep's Design bar no longer has a Desktop / Tablet / Phone switch. When the person asks for one ("the phone version", "responsive"), the session builds it as a frame of its own (`data-view-of="<slug>"`, `data-ss-frame="phone"` or `"tablet"`), after the last direction and drawn under its own on the canvas. Views are never built by default. The directions keep the canvas's numbers 1 to n, matching the tabs, and a direction's number key, pressed again, steps through its views and back.
- Each frame lays out at its own width. The starter's phone rules are `@container` rules, and the headline uses `5cqi`, not `5vw`. Before, a 390 px frame on a wide window got the wide layout, and a 1280 px frame on a phone got the phone layout.
- Without the canvas (the client copy), a direction with views gets Desktop / Phone (/ Tablet) buttons under the tabs, and a narrow window opens on the phone view. A one-design page keeps the switcher's script, so its buttons work too.
- A view gets one picture, at its frame's width (390 for a phone, 820 for a tablet).
- `fold.js kit` (new) brings a page made before views up to date: the switcher's styles and script, the device row, the container rules, and the layout check the save's pictures run. It changes nothing else, pushes nothing, and says "already current" when run again.
- A folder made before v1.2.0 has no `draw/writer.run` or `draw/save.run`, so `save` refused it. Now the next `start`, `read`, `kit`, `save`, `write`, `wait` or `stop` sets a missing record up as `none`, but only when no save, writer, deploy or live push for the space is running in that folder; otherwise the line names the process. A record is made only where none is, so one another command writes meanwhile is never replaced. In one recorded run on a pre-1.2.0 page, the phone view took 6:51 and one save, but the session wrote both records by hand and its pictures said "layout not measured".
- `check.js` flags a view without its direction's tokens, a `data-view-of` that names no direction, a view before a direction, and a direction's `@media` width rule or `vw` size.
- Twelve new tests (42 in all, one skipped as before), including a stand-in `ps` that writes a save's record while fold.js lists the processes. That one fails on a version that replaces the record.
- The folder's hash is `04e640de3111`.

## v1.2.14

- A session without the skill's folder now says what it is doing while it fetches the files. SKILL.md's "Getting this skill" asks, before the first file and when the person gave a space's link, for `npx -y spacesheep@latest live push --space <link> --status "Fetching the Design skill"`. fold.js's first status (`start` or `read`) replaces it. With no space yet there is nothing to show it on, so it is skipped. In one recorded revision the page said "Reading your request" for 72 s while the files were fetched; earlier runs that named the fetch did so on their own.
- One new test runs that command from SKILL.md against a stand-in CLI and checks what it sends. It fails on v1.2.13 (no such command).
- The folder's hash is `a7fcb4f823a3`.

## v1.2.13

- SKILL.md's command for fetching one of the skill's files now writes the whole file. The store sends about 40,000 characters a call, with `next_offset` saying where the next page starts (0 once the file has ended). The old command read one answer and wrote its text, so `assets/fold.js` (57,910 bytes) came out at 36,683 and `assets/base.html` (39,357 bytes) at 37,266. In one recorded run the first `fold.js` was cut, failed to run, and fetching the rest by hand took about 1.5 minutes. The new command asks with `--offset` from each answer until the file ends; checked against the store, both files come out byte for byte.
- SKILL.md arrives in pages too: `--view full` stops at about 29,300 characters of these words. The same line now says to fetch `SKILL.md` with that command when `--view full` shows a `next_offset` above 0.
- One new test runs the fetch command from SKILL.md against a stand-in CLI that serves 20,000-character pages, and checks fold.js, base.html and SKILL.md come out whole, one call a page. It fails on v1.2.12 (fold.js is cut).
- The folder's hash is `13af36f6b20c`.

## v1.2.12

- A revision's save sends the page as the session edited it. `fold.js read`, and `start <link>`, put the last build's frame and parts aside in `draw/_old/<time>/` (moved, not deleted), so nothing is left to fold over the page just read. Only a part's own files move (its folder of parts, or an older page's `<slug>.html` and `<slug>.status`), so a part named `space` or `old` leaves fold.js's files where they are. In one recorded run ("Make the Programme poster start at 3pm") the save folded the first build back over the edit and published the old 2pm times as a version of its own.
- A fold never goes over an edit made in `work/index.html`. `draw/work.sha` holds the page fold.js last put there. If the page was changed since and a fold would change it, `save` ends `save failed: work/index.html was changed after fold.js last wrote it…`, says where to make the change, and saves and pushes nothing; `stop` fails the same way. A folder from before this version keeps the old behaviour until its next read.
- A save pushes the page again only if `work/index.html` changed during the upload. Before, every save pushed the same bytes again after its deploy, and the viewer showed LIVE after each save and after the run.
- SKILL.md section 7: a revision's change and the "Keep these" values go in `work/index.html`. A change to a value a control sets changes the control: the option it opens on says the new value, the others still read as choices, and the brief's `control:` line changes with it.
- Four new tests: read, edit and save carries the edit (a later `write` and `stop` too), with the frame and part in `draw/_old/`; a read with parts named after fold.js's own files (`space`, `card`, `stop`, `starter`, `old`, `_old`) moves only the parts' files and the folder still saves; a save over a hand edit fails with nothing deployed or pushed; a save of an unchanged page makes no page push after the deploy, and one changed during the upload pushes the newer page. The first three fail on v1.2.11.
- The folder's hash is `6a9c3a6631b7`.

## v1.2.11

- A save fold.js stops at 60 s no longer ends with a bare `save failed:`. Before each deploy, fold.js notes the space's newest version. If the deploy is still running at its time limit, it reads the history again. The save counts as saved only if a version with its message is newer than that one: "Saved as version N. The server answered late: fold.js stopped the CLI at 60 s, after the version was made." It then goes on as usual (status, page push, pictures). In one recorded run the version existed 3 s into the deploy, the answer took 79 s, and the session saved a second time.
- There's no clock in that match, so an earlier version with the same message (an earlier save, or a retry) never passes for this one. Otherwise the save fails and says why: no new version with its message, or which history read failed and how. Saving again is safe: if the first one landed after all, the second makes no new version.
- A deploy that exits non-zero without printing anything now says how it ended (`the CLI ended (exit N) without saying why`), not an empty `save failed:`.
- `fold.js read` with no words says "Reading your design", not "Reading the page".
- Each save makes one extra history call before its deploy: about 0.5 s, at most 15 s.
- One new test hangs the stand-in CLI's deploy in five cases: landed (saved as version 2, then status and push), no new version with only an older one carrying the same message, history refused throughout, refused only before, and refused only after. On v1.2.10 the no-new-version case exits 0 with "Saved as version 1".
- The folder's hash is `2a2771351d98`.

## v1.2.10

- A revision says what will change before anything is read. `fold.js read "<what you'll change>"` puts that status on the page ("Making Big Day's 18 red"), then reads the current source into `work/`. Before, `read` pushed nothing, so after a person asked for a change the page said nothing until the save: 2 min 41 s in one recorded run. Without words it says "Reading the page". A refused push is said, and the read goes on.
- `fold.js start <link> "<status>"` takes the same words, for a revision in a folder that has no space yet. A new build still says "Reading your brief".
- SKILL.md section 7 opens every revision with that one command, and no longer asks for a status push fold.js couldn't make.
- One new test: start's and read's words are pushed before the source is read, read defaults to "Reading the page", the work card is up afterwards, and a status that starts with `-` is refused. It fails on v1.2.9.
- A save that fold.js stops at 60 s still reports "save failed", even when its version landed. That message changes in a later release.
- The folder's hash is `e9ea0585a301`.

## v1.2.9

- A pick keeps the other directions. "Go with the third" makes it the one the space opens on, points the canvas at it and records the pick in Decisions; the others stay, to compare or come back to. They are removed only when the person says so ("drop the others", "just that one").
- The Decisions log no longer shows on the canvas. The canvas draws any block outside a direction as a frame of its own, so the log appeared as a bare "Decisions" line over the first frame's top-left corner. It is now written `data-ss-canvas="pin" style="display:none"`: kept off the canvas and read from the source. `check.js` flags a log that would show, reading its tag as the browser does (spaces around "=", any quotes, the `display` that wins), and the hand-off copies its lines in.
- The switcher no longer writes the default direction into the address when the page loads. `ss-canvas-focus` decides what the canvas opens on, and the canvas took that written address as the person moving the view, then kept a zoomed-in view as the chat drawer narrowed the window. A tab click still writes it.
- Three new tests: an unpinned or visible Decisions log is flagged with its line (eight ways of writing it), a pinned and hidden one passes (three ways), and the starter's only address write is in its tab click.
- The folder's hash is `03bc0e9b61f9`.

## v1.2.8

- The canvas can follow the work. The starter carries `<meta name="ss-canvas-focus" content="all">`, and `fold.js focus <all|slug>` points it at every direction or at one (`direction-<slug>`). It sets the meta in `work/index.html` and in the writer's frame, then pushes the page; with a writer running, the writer pushes it. A slug that isn't one of the page's directions is refused, and nothing is changed or pushed. A page from before this version gets the meta beside its `ss-canvas` meta.
- The skill sets the focus as the work moves. While the person chooses, it shows every direction. When they pick one or ask for a change to one, it focuses that direction. When they ask for alternatives again, or a new direction is added beside it, it shows all again. "Go with the third" focuses the one left. The client copy drops the meta.
- Spacesheep's canvas opens the focused frame, or all of them, at load and whenever the meta changes, and a person's own pick in their tab holds until it changes again. Until the canvas reads the meta, nothing changes on screen.
- Three new tests: `focus` changes only the meta and pushes that page, and `all` puts it back; an unknown slug is refused with nothing pushed; a page without the meta gets it in `work/` and in the frame.
- The folder's hash is `9cf31cbb1d88`.

## v1.2.7

- `fold.js start <link>` lays down the starter on Spacesheep's own new page (sheep.new, or a space made with no page). That page is `<html data-ss-id="root">` with an empty `<body data-ss-id="body">`, and start used to count any `data-ss-id` as a design, so it skipped the starter there and the agent had to add it by hand. Blank now means the page's source is one of the few known to be empty, whatever its title: an empty file, Spacesheep's new page as it is stored, or `start --new`'s first version. Every other page is a design and is kept, so start never lays the starter over a page with anything on it. If the platform changes its new page, start reads it as a design and the starter is laid by hand, as before; a test that compares fold.js's copy with the platform's (`SPACESHEEP_SRC=<the spacesheep repo>`) catches that.
- A page with content but no `data-ss-id`, such as one written by hand, used to read as blank, and start put the starter over it. It is kept now.
- The starter's Tweaks button sits at the right end of the direction tabs' row. Spacesheep's comment button holds the page's bottom-right corner and covered it there in a tab that had watched a blank page being built. Open, its pane drops down from the button, over the directions without moving them. A one-design page keeps the nav while it holds Tweaks or the answers line.
- Two start tests: the four known empty pages get the starter, and fifteen other pages are kept. The fifteen include a head script, CSS `content` and `url()`, a `background` attribute, an outside stylesheet, any `.ss-*` element and words after `</body>`.
- Checked on staging and in the local viewer. One real poster run (`claude-opus-5-5`) went into a copy of sheep.new's page: start laid the starter, no starter was laid by hand, and each direction showed by name from 2:03, with the run ending at 4:30. Stills on that path (blank page open, then the design pushed in) at 1440 and 390: on v1.2.6 the comment button covers "Tweaks"; now the button sits in the tabs row clear of every control, and the open pane doesn't move the directions.
- The folder's hash is `d125fc644407`.

## v1.2.6

- fold.js names the starter's placeholders after their sections: `push`, `save` and `write` rename `part:first`, `part:second` and `part:third` (and the placeholder's id and heading) with the slug and name of the section holding them. Step 2's Edits now stop at the directions' tokens and each section's opening tag, so they never reach a placeholder, and the directions are drawn as parts, each with its own status.
- `start` says the next step when the starter is in `work/`: leave the placeholders, push, the Frame save, `write`, then each direction as `draw/<slug>/01.html`.
- A new build saved with no part marker left was drawn straight into `work/index.html`. Its status names the directions ("Sunny Bunting, Stacked Type and Long Table are up. Checking details"), and `draw/save.log` says no part's status reached the person. A revision of a space that already held a design keeps the save's own status.
- Three new tests: the next step and the renaming (nothing else in the page changes), the one-go status and its log line, and the parts and revision cases keeping the save's own status.
- Checked in one real poster run on staging, with a tab open from the start: the agent left the placeholders, saved the Frame ("Drawing three directions"), started the writer and wrote one part per direction. The tab showed five statuses: reading the brief, drawing three directions, the three directions by name, "All three are up. Checking details", then the work card gone. All three posters showed 68 s after the start, and the run ended at 88 s. A run on v1.2.5 that drew in one go showed two statuses.
- The folder's hash is `b3c15489be34`.

## v1.2.5

- The starter's scripts run again after a live push in a tab that was already open. A push that changes a script swaps the page in the same window, so its scripts run a second time, and a name a script declared at its top with `const`, `let` or `class` was declared twice: the browser skipped that whole script. The switcher shared a script with two such names, so a tab open from the first version never drew the direction tabs. They are functions now.
- `check.js` flags a direction's script that declares a name at its top with `const`, `let` or `class`, names it, and says to put the code inside `(() => { … })();`. It runs each script twice in an empty context behind a first line that throws, so the names are declared and none of the code runs. Helpers are told the same.
- A new test pins the check: `const`, `let` and `class` flagged; names inside a function, an arrow or a block passed, and so are top-level functions and `var`; the starter passes; v1.2.4's lines fail.
- Checked in headless Chrome 157 by swapping pages into one window as a live push does (`document.open`, `write`, `close`): the short first version, the starter, the starter with three directions drawn as parts and two controls, then a push that changes a script and a tab's name. With v1.2.4 the tabs bar was empty after the second swap and the third, and the browser reported `ssControls` already declared. With this version it showed the new names after both, the controls ran, and no error was reported.
- The folder's hash is `b680dfb405e5`.

## v1.2.4

- `fold.js stop` with no message takes the work card down. Before, it exited before calling the CLI, so a run that finished with nothing to fix left open tabs saying "spacesheep is working on this page" for minutes. It now waits for the save and the writer to settle, then sends an empty status. A refused clear fails the step, and a second `stop` sends nothing.
- The directions are drawn only as parts, each with its own status. The skill keeps each section's placeholder in `work/index.html` and never draws a direction there, so the person sees the build move. A run that drew straight into the page sent two statuses in 85 seconds. The same poster ask, run again on staging from this version, kept the placeholders and sent five statuses in 1:28, never more than 33 seconds apart.
- Checked with a stand-in CLI in the tests: start, a background save, wait, then `stop` with no writer and no message sends `{space, status:""}`. Then by hand on staging, the same steps with a tab open on the page: the card came down when the empty status went out.
- The folder's hash is `bd8487db239c`.

## v1.2.3

- On Spacesheep's canvas, the starter's Tweaks pane stays pinned to the screen's bottom corner, like the direction tabs, instead of being laid out over the first direction. Before, it covered the first direction's heading in the page, its screenshot, a shared link and its gallery card.
- The pane starts closed, as a small Tweaks button. Its corners are 8 px.
- Open, the pane is at most half the screen's height and its controls scroll under a fixed Tweaks heading. Without the cap, six controls on a 390 px phone reached above the screen's middle, and the canvas took the pane for a header and squeezed the directions under it.
- Checked with staging's screenshots at 1440 and 390: closed, and open with two and with six controls.
- The folder's hash is `1ec86f364132`.

## v1.2.2

- A new space's first version is a short page saying the design is being drawn, not the 38 KB starter, which stays in the folder. Before, a small design such as a notice was refused for cutting the page to a fraction of the starter, and the agent then published another way, skipping the pictures and the layout check.
- A save the platform refuses on purpose ends `save refused: <why>`. Nothing was saved and saving again can't help, so the agent tells the person why in one line and stops. The refusal's own advice to publish another way is left out, and the skill says never to make a version except through `fold.js save` or `stop`.
- A notice gets three directions, like a flyer or a poster: "one page" or "one A4 sheet" is its size, not how many designs. One design keeps the starter too, with one section, so its layout check still runs.
- A page without the starter's check script says its layout wasn't measured, rather than passing with no faults.
- The writer sends a part's status before the page, because the work card waits 3 seconds for a status after a save and a page push can take longer. On staging, every save had its status within 2.63 seconds.
- Run again on staging with the notice ask that was refused: five versions, all through `fold.js save` and `stop`, three directions, and the layout check passed after one round of fixes.
- The folder's hash is `aa3e83da9194`.

## v1.2.1

- The helpers start in the same message as the frame, so the first direction's top goes up sooner. Before, they started only after the frame was pushed and saved, 1:20 later in a measured run.
- Measured on the bench, with the same ask and the same answers to its questions: the first direction's top went up 2:25 after the answer (3:20 on v1.2.0), and the final save came at 4:58 (6:26). Of the 2:25, 0:38 is the bench's own wake and re-read, which a person's chat doesn't have.
- A helper's prompt is a few lines: the direction, the facts and the answers. Its standing rules moved to `references/helper.md`, which it reads.
- A save puts the status back straight after the version, then pushes the page again. Before, the page went first, so the work card could say "Done" for a few seconds mid-run.
- A push no tab confirms in time no longer stops the build. A tab behind another one can't confirm within the platform's wait, and a tab in front sometimes misses it too: six in a row in one measured run. The writer counted those as refused, so five in a row stopped it, and a save ended "incomplete". Now they count as sent. Any other refusal still counts.
- A part a direction's script hides stays hidden, even when the direction gives it a display of its own, such as a grid row. Before, a filter could hide rows that stayed on screen.
- v1.2.0's known gap is fixed on Spacesheep's side, with no change to the skill: a live push on the canvas keeps each direction in place, so drawn parts and controls stay. Staging has it now; production gets it with its next release.
- The folder's hash is `dc16699e5817`.

## v1.2.0

- The page fills in as the design is built: the frame and each direction's top go up first, helpers draw the directions at once, and one writer folds their parts into the space (`assets/fold.js`).
- Directions start from a kit of finished parts (`assets/base.html`), with colour in checked pairs.
- A new or vague brief gets a few questions first, as one chat form whose `pick` is the skill's own (`references/questions.md`). A run told not to wait, or one nobody can answer, builds on its best guesses.
- Up to six controls sit beside the design, drawn by Spacesheep's Tweaks. At least two are a switch or choice taken from the questions' other answers. They replace `assets/tweaks.html`.
- A save pictures each whole direction at 1440 and 390 px, and fails on layout faults, cut-off content or a bad picture (`assets/check.js`).
- The direction tabs survive a link with a malformed `#` part and a direction with no name; before, either one hung the page. They also come back after a live push on the canvas, which left them empty, and a direction id like `direction-%41` selects itself.
- A direction's script builds what it shows (cards, rows, lists, counts) in one function run with `ssDraw(fn)`, which draws it again after every live push. Before, a push left those parts empty until a reload. The save's check pushes the page into itself and fails a direction whose words, parts or their order change.
- Known gap: in an open tab, while the design is still being built, what a direction's script drew can go missing, and its tabs, filters and buttons can stop responding, until a reload or the next save. A live push on the canvas puts a fresh copy of each direction in place of the one on the page; the fix is Spacesheep's.
- Needs Spacesheep's chat forms with `pick` and Tweaks' switches and choices.
- The folder's hash is `7cb11305ecab`.

## v1.1.0

- Design reviews sit on Spacesheep's canvas: a design adds `<meta name="ss-canvas" content="on">` and marks each direction with `data-ss-frame`. The directions sit side by side, with pan, zoom and Fit.
- The direction tabs stay pinned above the canvas (`data-ss-canvas="pin"`), and the directions sit in one level row.
- A client copy drops the canvas meta, shows one direction at a time, and prints only the selected one.
- The folder's hash is `c194d2581770`.

## v1.0.0

- Moved out of the app's repo, with its history. The words are unchanged: the folder's hash is `07c4e6a3bed3`.
