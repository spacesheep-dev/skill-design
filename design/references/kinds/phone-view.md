# Phone and tablet views of a direction

Read this when the person asks for a direction's phone or tablet version ("the phone version", "responsive", "and on mobile"), in a new build or a revision.

Add a view only when the person asks ("the phone version", "responsive", "and on mobile"), for the directions they name, and to every direction only when they say so: never by default, since each view is a design of its own. A design only for phones (an app's screens) is made of phone frames from the start (references/kinds/prototype.md), not views.

- **Its place:** a section of its own after the last direction's, drawn under its own direction on the canvas: `<section class="direction" data-view-of="<slug>" data-ss-frame="phone" data-ss-section data-ss-id="direction-<slug>-phone" data-ss-thing="direction/<slug>/phone" data-ss-label="<Name> · Phone" data-ss-x="<its direction's x>" data-ss-y="896">`. A tablet view is the same with `tablet` (820 wide); with both, the tablet goes first and the phone at x + 892. Views come after every direction, in the directions' order, because the canvas numbers frames in page order: the directions keep 1 to n, their number keys and the switcher's tabs match, and the views take the numbers after. The switcher keeps one tab per direction; on the canvas a direction's number key, pressed again, steps through its views and back.
- **Its look:** its ids start `<slug>-phone-`, and the direction's token rule lists it beside the direction, `[data-ss-id="direction-<slug>"], [data-view-of="<slug>"] { … }`, as does any of the direction's CSS it shares.
- **Drawn for its width:** every fact, word, brand value and control of its direction, arranged for a hand: one column, the main action within a thumb's reach, the nav folded into the kit's bar. Never the desktop frame copied or scaled down.
- **In a new build,** add each view's section in the frame's Edits (references/build.md, step 2) with its own empty `<!-- part:<slug>-phone --><!-- /part:<slug>-phone -->`, and name it in its direction's helper prompt ("Its phone view: `night-watch-phone`"). On a page without the canvas (the client copy), the switcher shows Desktop / Phone buttons for a direction with views, and a phone opens on the phone view.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms. The full list, references/laws.md, is read only for a review the person asks for.

For a view, these lines win over its direction's kind file (a landing page's main action stays at the bottom here), except a law that file says is replaced: a product screen's phone view keeps the app's accent, control sizes and type, and the reply names any control under 44 px.

- **Contrast:** text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: same pairs as its desktop frame.
- **One place for the eye:** each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: one column, the same three levels.
- **One accent, one bold move:** the accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet. Here: accent marks the next tap.
- **Group with space, not boxes:** things that belong together sit close; groups and levels come from space, not borders. Here: tighter spacing, same groups.
- **Big targets near the thumb:** tap targets at least 44 px, the main action near the thumb. Here: 44 px, main action at the bottom.
- **Few choices at once:** decision time grows with each choice shown, so show few and put the rest a tap away. Here: fewer items than desktop; the rest one tap away.
- **Type you can read:** body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`). Here: 16 px fields, or iPhones zoom in.
- **Lay out in the order eyes move:** few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: one column, top to bottom.
- **First and last are remembered:** the first and last things are remembered best: put the main point and action there. Here: the main action stays at the bottom.
- **Use what people already know:** use the patterns people know from elsewhere, so nothing has to be learnt. Here: tab bar at the bottom on phones.
- **Keep words in the safe area:** words and logos stay inside the part that is always shown or printed. Here: clear of the notch and home bar.
- **Answer fast; move only to explain:** answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`. Here: each tap answers within 400 ms.
- **Real content, no filler:** every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: every fact of its desktop frame.
- **One system of tokens:** every colour, size and corner is a named token, so a change lands everywhere. Here: shares its direction's tokens.
- **Works for everyone:** real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images. Here: every tap works with a keyboard too.
