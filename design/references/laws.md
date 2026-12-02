# The design laws

Read this only for a review against the design laws: when the person asks for any review of a design ("a design review", "check it against design principles", "review the UX"), or says yes to the offer after the first version (SKILL.md, section 6). "Design review of <name>", what a frame's ⋯ menu says, asks for that direction alone: review it and its views, and pin only on them. A normal build never reads it: each kind's file carries the laws it keeps, and check.js runs its checks every time.

## The review

1. Change nothing while you review: no `fold.js` step and no push. With a shell, read the saved page into a folder of its own, `npx -y spacesheep@latest read <link> index.html -o <folder>-review` (the link the person gave, or the id in `<folder>/draw/space`; with no design folder, any new folder), and Read `<folder>-review/index.html`: never the design's own folder, whose `work/` can be older than the space. With no shell, read the page's source with the tool references/shepherd.md names. Go through each direction, law by law, in the terms of its kind's column below. This read and the `comments` commands in steps 4 and 6, with the files they post from, are the only commands a review runs (Fix, then show adds its revision's `fold.js` steps): check what you read with Read, never `ls` or `cat`.
2. Use a picture only when it is of that version: the last save's pictures can be older than the page, or missing. A law neither the source nor a picture can show (keyboard use, how fast a tap answers, motion) is marked not checked, unless you have evidence for it.
3. **The pins.** The review goes on the design itself, as comments pinned where each law acts: up to eight misses, then up to three passes, parts where a law is visibly at work, so a design that keeps the laws still shows them, spread across the directions where you can. One pin a finding, on its block's `data-ss-id`, quoting a few words copied exactly from that block when it has words; on the whole page only when no block holds it. In this shape, the law's name in bold:

   - A miss: `**<Law>:** <what it says, in a line>. Here: <what it means for this part>. Fix: <the fix>.` ("**Von Restorff effect:** the item that differs is the one remembered. Here: the badge and the button both take the accent, so neither stands out. Fix: keep the accent for the button.")
   - A pass: `✅ **<Law>:** <what it says, in a line>. Here: <how this part keeps it>.` ("✅ **Hick's law:** each choice shown slows the choice. Here: three plans, not five.")

   The page's comments show bold, `code` and pipe tables, so show a value rather than describe it: a colour, a size or a count goes in `code` (`#e5484d`, `40 × 36 px`), and a miss whose fix changes values can end with a two-column table, Now and Fix, a row a value. They show no blockquotes, strikethrough or nested lists, and a line that starts with a number and a full stop becomes a list numbered 1: start no line that way, and number nothing (the reply numbers the misses). In a Shepherd turn a pin is one line, so no table there.

4. **Post them.** Pins are seen by everyone who can open the page: say so in one line before you post, or first in your reply when nothing reaches the person before it. With a shell, each pin and its quoted words are written to files in the review folder through quoted heredocs, then posted from them, so backticks, `$`, quotes and line breaks reach the page as written (typed inside double quotes, the shell would run what is in backticks and drop the quotes):

   ```sh
   cat > <folder>-review/pin.md <<'PIN'
   <the pin>
   PIN
   cat > <folder>-review/quote.md <<'PIN'
   <words>
   PIN
   npx -y spacesheep@latest comments create "$(cat <folder>-review/pin.md)" --space <link> --block <data-ss-id> --quote "$(cat <folder>-review/quote.md)"
   ```

   In a Shepherd turn, one line a pin, at most 12: `@comment [<data-ss-id>] "<words>" <the pin>`. Through the MCP alone: `create_comment` with `space`, `block`, `quote` and `body` (an older connector lists `add_comment`, with `uuid`, `anchor_id`, `anchor_text` and `body`, and `parent_id` for a reply).
5. **Reply** in a few lines: how many pins, misses and passes; each miss as its number (in the order pinned), law and block ("2. Von Restorff effect, `nightwatch-hero`"); one line naming what wasn't checked; then ask which to fix ("fix 2 and 4", or all). No misses: say so in one line. The review ends there: nothing saved, nothing pushed.
6. **Fix on the person's word,** only the pins they name, as a revision (SKILL.md, section 7). Then answer each fixed pin under it, `Fixed: <before> → <after>.`, and resolve it: with a shell, `comments list --space <link> --json` for its id, `comments create "$(cat <folder>-review/pin.md)" --space <link> --reply-to <id>`, the line written to `pin.md` the same way, then `comments update <id> --space <link> --resolved`; through the MCP alone, `create_comment` with `reply_to`, then `update_comment` with `resolved`. A Shepherd turn's comments go out before its edits are saved, so there make the fixes and say them in your reply, then offer once to mark them on the page; on that next turn, `reply_comment` with the `Fixed:` line and `resolve_comment` for each. Pass pins stay.

## Fix, then show

Only when the person asks for the fixes with the review ("review it and fix what you find"). Find the misses as steps 1 to 3 say. Then, as one revision (SKILL.md, section 7), `fold.js read "Fixing <n> design-law misses"` in the design's folder, or `fold.js start <link> "Fixing <n> design-law misses"` in a new one, change them, save, and pin each change on its block: `**<Law>:** <what it says, in a line>. Before: <what it was>. After: <what it is now>.` Add the passes as step 3 says, and post as step 4. Leave these pins open: the person resolves them. Reply as step 5, saying the page's versions are the undo: the version before this one is the design as it was.

With no shell, the edits are references/shepherd.md's (After that: edits). Through the MCP alone: `get_file` for `index.html`, one `create_version` with `replacements`, then, once it answers with the new version, one `create_comment` a change. In a Shepherd turn, `@comment` lines are posted before the turn's edits are saved, so the fix turn pins nothing: make the fixes with `read_document_source` and `edit_document_source`, write no `@comment` line, and reply with each change in a line (`<n>. <Law>: <what it was> → <what it is now>`), then offer once to pin them on the page. On that next turn ("pin them"), read the saved page and pin each change, and the passes, as above.

## The laws

Each law goes by its name in design theory, with its everyday words in brackets, what it asks, why it works and where it comes from. Use the name and the why when you tell the person about a miss or a choice.

1. **WCAG contrast ratio** (contrast): Text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too.
   Why: low-vision readers, and anyone on a phone in sunlight, lose text too close in lightness to its ground. Source: W3C, WCAG 2.0, 2008: 4.5:1 for text, 3:1 for large text (18 pt, or 14 pt bold); WCAG 2.1, 2018: 3:1 for controls, their states and meaningful graphics. This skill counts only 24 px (18 pt) and up as large, bold included: stricter than WCAG.
2. **Visual hierarchy** (one place for the eye): Each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards.
   Why: the eye lands first on what stands out most, so one clear figure on a quiet ground says where to start; when everything stands out, nothing does. Source: figure and ground, Gestalt psychology, Edgar Rubin, 1915.
3. **Von Restorff effect** (one accent, one bold move): The accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet.
   Why: an item that differs from those around it is remembered better than the rest, so give that advantage to the main action alone. Source: Hedwig von Restorff, 1933, also called the isolation effect. The study found the memory advantage; one accent, at most twice a screen, is design advice built on it.
4. **Gestalt law of proximity** (group with space, not boxes): Things that belong together sit close; groups and levels come from space, not borders.
   Why: things close together are seen as one group before any line or box is read, so space alone groups them and boxes add noise. Source: Max Wertheimer, 1923.
5. **Fitts's law** (big targets near the thumb): Tap targets at least 44 px, the main action near the thumb.
   Why: the time to hit a target grows with its distance and shrinks with its size, so small, far buttons are slow and get missed. Source: Paul Fitts, 1954. 44 px is this skill's target, after Apple's 44 by 44 pt default for iOS and iPadOS; the thumb zone is from Steven Hoober's 2013 study of how people hold phones.
6. **Hick's law** (few choices at once): Decision time grows with each choice shown, so show few and put the rest a tap away.
   Why: the time to choose grows with the number of choices, so each extra option slows the one that matters. Source: William Hick, 1952; Ray Hyman, 1953.
7. **Measure and leading** (type you can read): Body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`).
   Why: on long lines the eye loses its place on the way back to the next one; short lines break the reading rhythm. Source: Robert Bringhurst, The Elements of Typographic Style, 1992.
8. **F and Z patterns** (lay out in the order eyes move): Few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it.
   Why: people scan before they read, so what sits on the path their eyes take is what gets seen. Source: the Z-pattern, a cousin of Edmund Arnold's Gutenberg diagram; the F-pattern, Jakob Nielsen's eye-tracking studies, 2006.
9. **Serial position effect** (first and last are remembered): The first and last things are remembered best: put the main point and action there.
   Why: people remember the start and the end of a sequence best and lose the middle. Source: Hermann Ebbinghaus first saw primacy and recency, 1885; Bennet Murdock measured the curve, 1962.
10. **Jakob's law** (use what people already know): Use the patterns people know from elsewhere, so nothing has to be learnt.
   Why: people spend most of their time in other sites and apps, so they expect yours to work like those. Source: Jakob Nielsen, 2000.
11. **Safe area and bleed** (keep words in the safe area): Words and logos stay inside the part that is always shown or printed.
   Why: screens crop, notches cover and the trim cuts a millimetre or two off, so anything at the edge can be lost. Source: broadcast title-safe areas, print trim and bleed, phones' safe-area insets.
12. **Doherty threshold** (answer fast; move only to explain): Answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`.
   Why: a quick answer keeps people working without losing their train of thought; motion that explains nothing only makes them wait. Source: Walter J. Doherty and A. J. Thadhani, IBM, 1982: faster computer responses improved productivity in IBM's studies. 400 ms is this skill's feedback target, and 150 to 300 ms its motion guidance.
13. **Content precedes design** (real content, no filler): Every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos.
   Why: a layout fits the words it was made with: filler hides the long name, the missing price and the line that wraps. Source: Jeffrey Zeldman: design without content is decoration.
14. **Consistency and standards** (one system of tokens): Every colour, size and corner is a named token, so a change lands everywhere.
   Why: the same thing looking the same everywhere is learnt once, and one token change lands everywhere. Source: Jakob Nielsen's fourth usability heuristic, 1994; design tokens, Salesforce, 2014.
15. **POUR principles** (works for everyone): Real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images.
   Why: real controls work with keyboards, screen readers and voice for free; a styled box that only looks like a button works with none. Source: W3C, WCAG 2.0, 2008: perceivable, operable, understandable, robust.

## How each kind keeps them

As written: the law holds as stated. Otherwise the cell says how it holds for that kind, on top of the law; Instead: replaces the law; Not here: it doesn't apply.

| Law | Landing page | Product screen | Prototype | Phone view | Deck | Poster, flyer | Components | Object |
|---|---|---|---|---|---|---|---|---|
| WCAG contrast ratio | As written | Instead: Keeps the app's own pairs, flagged under 4.5 | As written | As written | Projectors wash colour out: aim well above 4.5 | Ink on paper: no light grey small type | As written | Text on the product's real colour and material |
| Visual hierarchy | As written | As written | As written | As written | Each slide's takeaway is its headline | As written | Tokens table first, then each component | Brand, then product, then one claim |
| Von Restorff effect | As written | Instead: The product's own accent rules win | As written | As written | One bold move per slide, one accent throughout | As written | Not here: Shows every colour on purpose | One colour block owns the front face |
| Gestalt law of proximity | As written | Instead: Keep the app's own grouping | As written | As written | As written | As written | As written | Each face of the box is its own group |
| Fitts's law | As written | Instead: The app's own control sizes kept | As written | As written | Not here: Presented, not tapped | A QR code big enough to scan | As written | Not here: Nothing to tap |
| Hick's law | As written | Keep the app's menus; add no new choices | As written | As written | As written | As written | Not here: A reference: everything shown | One claim on the front, the rest on the back |
| Measure and leading | As written | Instead: The app's own type scale | As written | As written | Laid out at 1280 by 720 with 28 px text | Instead: Never under 9 pt | As written | Instead: 12 px or more at 4 px per mm (about 8 pt), or the market's legal minimum where it is larger |
| F and Z patterns | Z in the hero, F below it | F: tables scanned down the left | Per screen: Z for a form, F for a list | As written | As written | As written | Not here: A reference sheet | The front face read in a glance |
| Serial position effect | As written | Not here: A tool, used again and again | The last screen confirms what happened | The main action stays at the bottom | As written | As written | Not here: A reference sheet | Not here: Seen all at once |
| Jakob's law | As written | As written | As written | As written | As written | As written | As written | The cues shoppers expect of the category |
| Safe area and bleed | Not here: Pages reflow | Not here: Pages reflow | Clear of the notch and home bar | Clear of the notch and home bar | Margins; projectors crop the edges | As written | Not here: A reference sheet | Nothing on a fold, seam or glue flap |
| Doherty threshold | Entrances only; nothing loops | As written | As written | As written | Builds reveal one point at a time | Not here: Nothing moves on paper | As written | Not here: A printed object doesn't move |
| Content precedes design | As written | As written | As written | As written | As written | As written | Realistic sample labels | Real name and claims; legal text from the person |
| Consistency and standards | As written | The app's tokens, no new ones | As written | As written | As written | As written | As written | One set across every face |
| POUR principles | As written | As written | As written | As written | A real heading on every slide | Not here: Paper: contrast and size do the work | As written | Not here: A physical object |

A phone or tablet view follows the Phone view column, except where its direction's column says Instead: a product screen's phone view keeps the app's accent, control sizes and type.
