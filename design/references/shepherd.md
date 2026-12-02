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
3. **Each section, whole:** its `old` runs from `<section class="direction"` to the `</section>` after its own marker: `<!-- /part:first -->` for the first, `<!-- /part:second -->` for the second, `<!-- /part:third -->` for the third. Each stays inside the canvas area. In its `new`: the slug in `data-ss-id="direction-<slug>"` and `data-ss-thing="direction/<slug>"`, the name in `data-ss-label`, the line in `data-line`; the card menu after the name (`Menu for <name>`, `Use <name>`, `Another round of <name>`); and the `<div class="drawing" …>` between the marks becomes the direction's design, its blocks with `data-ss-id="<slug>-<part>"`, the marks with the slug (`<!-- part:harbour-chart -->`). For one design, the second and third sections, each whole, become nothing.
4. **Each about block, whole:** its `old` runs from `<aside class="about` to its `</aside>`, before the sections, the first for the first direction. In its `new`: the slug in `data-about-of` and its ids (`<slug>-about`), and in place of its line, the intro, spec row and captions references/directions.md describes ("About blocks"). Its `data-ss-x` and `data-ss-y` stay, unless its direction moved: then its direction's x, and its y less 680 (less its style's height plus 120, when it has one).
5. **The states:** up to 8 `<label>Name <input …></label>` before the Keep these button, inside `.tweaks-body`, the Prototype bar (section 3, States on the Prototype bar). Every direction sets each state's token.
6. **The answers:** `<p class="switcher-answers"></p>` holds them, each in 1 to 3 words (questions.md, The answers).

Add no canvas, tabs or bar of your own. Keep each direction to about 4,000 characters. The page shows the design when the turn ends. Then reply as section 6 says.

## One turn: nothing to ask

When SKILL.md section 1 says to ask nothing (a full brief, or "go" or "just design it" before any questions), make the design in this turn. Read `assets/shepherd.html` with `use_skill`. Your `@page` is shepherd.html whole, with the title, the card written `<div hidden class="ss-questions` (it stays, hidden), and Turn 2's changes 2 to 6 made in place, the answers line from the brief. Then reply as section 6 says.

## After that: edits

The page now has a version, so change it with `read_document_source` and `edit_document_source`, in small edits (references/revise.md). When the person picks a direction ("Use Harbour Chart"), put `data-chosen` on its section and set `<meta name="ss-canvas-focus">` to `direction-<slug>`. When they ask for alternatives again, set it back to `all`.

## Through the MCP

Not Shepherd, with only the spacesheep MCP's tools (Claude.ai, ChatGPT): the page is the same, only the tools and the chat differ. An older connector lists the older names, given here in brackets.

- **Reading:** `get_skill` (`skill` `@spacesheep/design`, `path`, and `offset` for the next part) in place of `use_skill`. Read shepherd.html to its end.
- **Questions go in your own chat,** never on the page: the card's button, like the bar's Use this, Another round and Keep these, sends to Spacesheep's chat, which you don't hear. Ask as references/questions.md says for your own question tool, or numbered ("Anywhere else"), and end the turn.
- **The design** (One turn, above, on the answers or with nothing to ask): for a new space, first `create_live_link` (`live_link`: the title, an emoji, `status` "Drawing three directions"), and give its link in your reply at once, so the person watches; in a space they already have, skip it. Write the page as One turn says, the card hidden, then publish it whole: `create_version` with the space's id (a new one's from its link) as `space`, `files` `[{"path": "index.html", "content": <the page>}]`, `label` "Three directions", `skill` "@spacesheep/design" and `keep_others` true, so its other files stay. An older connector's `deploy` takes `uuid`, `files` and `version_name` instead, and drops the other files unless each is listed with its `staged_sha` from `list_files`. Between steps, `push_live` (`live_push`) with `space` (`uuid`) and `status` says each in a few words. In a space they already have, read it first and keep its title.
- **Edits:** `get_file` (`read_space`: `file` (`path`) `index.html`, `offset` for the next part), then `create_version` (`edit`) with `replacements` (`edits`), each `old_string` copied exactly, in place of `read_document_source` and `edit_document_source`.
- **Feedback:** section 6's line becomes "comment on any block, then tell me here", and you read them with `list_comments`. A pick ("Use Harbour Chart") comes in your chat.
