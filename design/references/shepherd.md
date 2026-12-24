# Design with no shell

Read this when you have no shell: a Spacesheep Shepherd turn, or an agent with only the spacesheep MCP's tools (then read Through the MCP, at the end, first). No fold.js, check.js, helpers, parts or pictures. You read this skill's files with `use_skill` (`file`, and `offset` for the next part), and the page you write is the design. This page replaces SKILL.md's Order of work. Its sections 1 to 4, 6 and 7 still say what to make and how to answer.

## Turn 1: the page, with the questions on it

For a new design on a blank page (or one showing only this skill's starter), read references/questions.md and `assets/shepherd.html` with `use_skill`, in one step. When SKILL.md section 1 says to ask nothing, skip to One turn below. These questions are the real ambiguity your own rules tell you to ask about, so ask them even when the request is a few words. They go on the page, never in the chat.

Your `@page` is shepherd.html, copied whole from `<!DOCTYPE html>` to `</html>`, with only two changes:

1. **The title:** the space's own, in `<title>` (the title is the person's: never change it unasked).
2. **The questions card** (`<div class="ss-questions" …>`, first in the body): its two example questions become yours, as questions.md says what to ask. Each is a `<fieldset>` with the question in its `<legend>` and a `<label><input …>Choice</label>` per choice, your pick first and `checked`. One answer: `type="radio"`, with the question's id as every input's `name`. Several (`multi`): `type="checkbox"`. A free answer (`other`): keep the text `<input>` after its choices. Keep the heading, the line under it and the button as they are.

Write it in order, as it streams onto the person's screen: the card shows within seconds, and the canvas fills in under it. Leave the bar, the canvas area (`<div data-ss-canvas-area>`) with its three sections, both `<style>`s, the script and the end mark exactly as they are: the button stays off until the page is whole. Then reply in one line: "Pick on the page, then press Start designing." End the turn.

## Turn 2: the answers make the design

The button sends "Start designing with my answers." and one answer per question (a typed answer comes last). On those, or on "go" (your picks), read the page once with `read_document_source` (`limit` 32000), then make the design with `edit_document_source`, in one call, copying each `old` exactly from what you read:

1. **The card:** `<div class="ss-questions` becomes `<div hidden class="ss-questions`.
2. **The tokens:** the `<style>` after the bar, with its three token rules, becomes each direction's tokens under its own selector (section 3, Tokens first). After it, one `<style>` per direction with every rule under `[data-ss-id="direction-<slug>"]`. This page has none of the kit's parts (`.k-bar`, `.k-hero`, `.k-cards` and the rest): where section 3 says to build from the kit, write those blocks and their styles yourself, under the same selector. Phone rules use `@container (max-width: 40rem)`, never `@media`, and sizes in `cqi`, never `vw`. Never set `overflow` or a height on a direction's section: the canvas scrolls its frame, and then can't.
3. **Each section, whole:** its `old` runs from `<section class="direction"` to the `</section>` after its own marker: `<!-- /part:first -->` for the first, `<!-- /part:second -->` for the second, `<!-- /part:third -->` for the third. Each stays inside the canvas area. In its `new`: the slug in `data-ss-id="direction-<slug>"` and `data-ss-thing="direction/<slug>"`, the name in `data-ss-label`, the line in `data-line`; its `data-ss-code` (A, B, C) as it is; the card menu after the name (`Menu for <name>`, `Use <name>`, `Another round of <name>: 3 more below it`, `Design review of <name>`); and the `<div class="drawing" …>` between the marks becomes the direction's design, its blocks with `data-ss-id="<slug>-<part>"`, the marks with the slug (`<!-- part:harbour-chart -->`). For one design, the second and third sections, each whole, become nothing.
4. **Each about block, whole:** its `old` runs from `<aside class="about` to its `</aside>`, before the sections, the first for the first direction. In its `new`: the slug in `data-about-of` and its ids (`<slug>-about`), and in place of its line, the intro, spec row and captions references/directions.md describes ("About blocks"). Its `data-ss-x` and `data-ss-y` stay, unless its direction moved: then its direction's x, and its y less 680 (less its style's height plus 120, when it has one).
5. **The states:** up to 8 `<label>Name <input …></label>` before the Keep these button, inside `.tweaks-body`, the Prototype bar (section 3, States on the Prototype bar). Every direction sets each state's token.
6. **The answers:** `<p class="switcher-answers"></p>` holds them, each in 1 to 3 words (questions.md, The answers).

Add no canvas, tabs or bar of your own. Keep each direction to about 4,000 characters. The page shows the design when the turn ends. Then reply as section 6 says.

## One turn: nothing to ask

When SKILL.md section 1 says to ask nothing (a full brief, or "go" or "just design it" before any questions), make the design in this turn. Read `assets/shepherd.html` with `use_skill`. Your `@page` is shepherd.html whole, with the title, the card written `<div hidden class="ss-questions` (it stays, hidden), and Turn 2's changes 2 to 6 made in place, the answers line from the brief. Then reply as section 6 says.

## After that: edits

The page now has a version, so change it with `read_document_source` and `edit_document_source`, in small edits (references/revise.md). When the person picks a direction ("Use Harbour Chart"), put `data-chosen` on its section and set `<meta name="ss-canvas-focus">` to `direction-<slug>`. When they ask for alternatives again, set it back to `all`.

## Another round: three new versions below

"Another round of Night Watch: 3 more below it" (from its ⋯ menu or the bar; an older page says only "Another round of Night Watch"), "more like this one" or "try it bolder" **adds three new directions in a row of their own. Night Watch, and everything else on the page, stays exactly as it is (but for a missing code): never redraw it in place, it is what they are compared with.** Three, or the number they name (1 to 5), of the direction they name, else the chosen one; with neither, ask which.

**What they are.** Each keeps Night Watch's idea, facts and brand, and takes one thing far enough to see on the canvas without opening it: the layout, what leads, the type, the density or the balance of colour. A different thing for each of the three, never the same design with small fixes, and never only a new colour: when colour is the change, the layout moves with it. (This stands in for the three axes in references/directions.md.) Keep the words and what works; where Night Watch breaks a rule of SKILL.md (small text, low contrast, a tick that changes nothing), the versions follow the rule, its accent a shade darker or lighter if the contrast needs it, and your reply says so in a few words. Name each for what it changes, in 1 to 3 words no other direction has.

**Their codes.** Each design's code, `data-ss-code` on its section, stands beside it on the canvas, and the person says it ("make B2 bolder"). Versions of B are B1, B2, B3, and the next round of B goes on at B4; versions of B2 are B2a, B2b, B2c. A code never changes once given. On an older page with no codes, first give the designs already there A, B, C in page order (a version there, its parent's code and a number; a view, its direction's): one replacement each, adding only ` data-ss-code="A"` to its opening tag.

**Where they go.** Beside this file, read only references/directions.md, "About blocks". Read the page whole first with `read_document_source` (`limit` 32000, then the next `offset` until its end). Each direction's place is its `data-ss-x` and `data-ss-y`, and its size its `data-ss-frame`: desktop 1280 × 800, tablet 820 × 1180, phone 390 × 844, or its own `<width>x<height>`.

- **y, one for all three:** the lowest bottom edge on the page (the largest `data-ss-y` + height of any direction or view), plus 1000. On a page with no about blocks, plus 320.
- **x:** the step is Night Watch's width + 320 (1600 on desktop). The three stand at its x − the step, its x, and its x + the step, so the middle one is right under it. Below 0 is fine. Another number is centred under it the same way.
- **Its about block:** the version's x, and its y − 680.

So for Night Watch at x 1600, y 0, in the page's one row of desktop frames: the versions at x 0, 1600 and 3200, y 1800, and their about blocks at y 1120.

**Write them** with `edit_document_source`, in one call: any missing codes, then two replacements for each version, version by version, so each appears as it is done. Each `old` is copied from the page as the replacements before it leave it.

1. `old`: the canvas area's opening tag (`<div data-ss-canvas-area…>`). `new`: a `<style>` with the version's tokens and every rule it needs, each under `[data-ss-id="direction-<slug>"]`, starting from Night Watch's own, its states' rules too; then that opening tag; then the version's about block (references/directions.md, "About blocks"): `<aside class="about no-print" data-about-of="<slug>" data-ss-id="<slug>-about" data-ss-x="…" data-ss-y="…" style="width:<its width>px">`, when the page has them. Its place in the source doesn't matter: x and y place it.
2. `old`: the end of the last direction on the page, its `<!-- /part:<its slug> -->` and the `</section>` after it (for the second and third version, the one you have just added). `new`: the same, then the version's whole section, written like Night Watch's: its frame, `data-ss-section`, `data-ss-id="direction-<slug>"`, `data-ss-thing="direction/<slug>"`, `data-ss-label`, `data-ss-code`, its x and y, `data-line` (what it changes from Night Watch, and what that gives up), its own card menu (with the new line, `Another round of <its name>: 3 more below it`, even when the page has the older one), its part marks and its drawing, every `data-ss-id` in it starting `<slug>-`. Add `data-version-of="night-watch"` and `data-round="2"` (or one more than the highest on the page), and leave out `data-chosen` and `data-default`.

Then, when `<meta name="ss-canvas-focus">` isn't `all`, one replacement sets it to `all`, so the canvas shows the new row. Draw no line or box between them, and add no `data-ss-group` and no decisions log. Reply in at most three short lines, in place of section 6's reply: the three codes and names ("B1 Harbour Chart"), each with what it changes, and which to pick for what.

## Through the MCP

Not Shepherd, with only the spacesheep MCP's tools (Claude.ai, ChatGPT): the page is the same, only the tools and the chat differ. An older connector lists the older names, given here in brackets.

- **Reading:** `get_skill` (`skill` `@spacesheep/design`, `path`, and `offset` for the next part) in place of `use_skill`. Read shepherd.html to its end.
- **Questions go in your own chat,** never on the page: the card's button, like the bar's Use this, Another round and Keep these, sends to Spacesheep's chat, which you don't hear. Ask as references/questions.md says for your own question tool, or numbered ("Anywhere else"), and end the turn.
- **The design** (One turn, above, on the answers or with nothing to ask): for a new space, first `create_live_link` (`live_link`: the title, an emoji, `status` "Drawing three directions"), and give its link in your reply at once, so the person watches; in a space they already have, skip it. Write the page as One turn says, the card hidden, then publish it whole: `create_version` with the space's id (a new one's from its link) as `space`, `files` `[{"path": "index.html", "content": <the page>}]`, `label` "Three directions", `skill` "@spacesheep/design" and `keep_others` true, so its other files stay. An older connector's `deploy` takes `uuid`, `files` and `version_name` instead, and drops the other files unless each is listed with its `staged_sha` from `list_files`. Between steps, `push_live` (`live_push`) with `space` (`uuid`) and `status` says each in a few words. In a space they already have, read it first and keep its title.
- **Edits:** `get_file` (`read_space`: `file` (`path`) `index.html`, `offset` for the next part), then `create_version` (`edit`) with `replacements` (`edits`), each `old_string` copied exactly, in place of `read_document_source` and `edit_document_source`.
- **Feedback:** section 6's line becomes "comment on any block, then tell me here", and you read them with `list_comments`. A pick ("Use Harbour Chart") comes in your chat.
