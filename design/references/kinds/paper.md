# Paper: a flyer, poster, menu or one A4 page

Read this when the design is printed or pinned up: a flyer, a poster, a menu, a notice, "one A4 page". SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds.

Nothing hidden behind motion or a click, no blurred shadows, fonts the server has. Add `@page { size: A4; margin: 12mm }` (or the size they name). Write no `@media print` rules: the platform adds them. Inside 12 mm margins an A4 sheet is about 700 × 1,030 px, and "one page" means it fits: shorten the copy or tighten the spacing, never text below 9 pt.

**The look at the finish** (SKILL.md section 5) adds one check: it fits the sheet, and nothing needed depends on motion or is hidden.

## Worked example

**"Brand sheet and logo attached. We need a flyer for Harbour Lane Library's winter talks: a title, four talks with dates and speakers, the address and a book-a-seat button. People will read it on a phone, and we'll pin it up printed on one A4 page."**
One design, because the brand and content are fixed. Push the frame at once, then read the brand sheet (references/brand.md) and push the shared look: its tokens and the logo inline. Draw top down: the title block, the four talks with the date first, the address, the button. Add `@page { size: A4; margin: 12mm }`. Save it, look at its picture, and check: 4 talks, every colour a token, one A4 sheet. Reply: "Flyer in your brand. I wrote the title as 'Winter talks at Harbour Lane'. Comment on any block with @shepherd to change it."

## Its design laws

Build to these: the design laws this kind keeps, in its own terms, each under its name in design theory. When you explain a choice, name its law and say why in a few words: the person learns why it looks the way it does. The full list, references/laws.md, is read only for a review the person asks for.

- **WCAG contrast ratio** (contrast): text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: ink on paper: no light grey small type. Why: low-vision readers, and anyone on a phone in sunlight, lose text too close in lightness to its ground.
- **Visual hierarchy** (one place for the eye): each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: headline readable from across a room. Why: the eye lands first on what stands out most, so one clear figure on a quiet ground says where to start; when everything stands out, nothing does.
- **Von Restorff effect** (one accent, one bold move): the accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet. Here: one element seen from across the street. Why: an item that differs from those around it is remembered better than the rest, so give that advantage to the main action alone.
- **Gestalt law of proximity** (group with space, not boxes): things that belong together sit close; groups and levels come from space, not borders. Here: details grouped: when, where, how. Why: things close together are seen as one group before any line or box is read, so space alone groups them and boxes add noise.
- **Fitts's law** (big targets near the thumb): tap targets at least 44 px, the main action near the thumb. Here: a QR code big enough to scan. Why: the time to hit a target grows with its distance and shrinks with its size, so small, far buttons are slow and get missed.
- **Hick's law** (few choices at once): decision time grows with each choice shown, so show few and put the rest a tap away. Here: one action: call, scan or come. Why: the time to choose grows with the number of choices, so each extra option slows the one that matters.
- **Measure and leading** (type you can read), replaced here: never under 9 pt. Why it still matters: on long lines the eye loses its place on the way back to the next one; short lines break the reading rhythm.
- **F and Z patterns** (lay out in the order eyes move): few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: Z: headline, picture, details, action. Why: people scan before they read, so what sits on the path their eyes take is what gets seen.
- **Serial position effect** (first and last are remembered): the first and last things are remembered best: put the main point and action there. Here: headline first, action last. Why: people remember the start and the end of a sequence best and lose the middle.
- **Jakob's law** (use what people already know): use the patterns people know from elsewhere, so nothing has to be learnt. Here: menus and timetables in their usual order. Why: people spend most of their time in other sites and apps, so they expect yours to work like those.
- **Safe area and bleed** (keep words in the safe area): words and logos stay inside the part that is always shown or printed. Here: 3 mm bleed, words inside 12 mm. Why: screens crop, notches cover and the trim cuts a millimetre or two off, so anything at the edge can be lost.
- **Content precedes design** (real content, no filler): every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: every time, price and address. Why: a layout fits the words it was made with: filler hides the long name, the missing price and the line that wraps.
- **Consistency and standards** (one system of tokens): every colour, size and corner is a named token, so a change lands everywhere. Here: tokens, plus print colour where asked. Why: the same thing looking the same everywhere is learnt once, and one token change lands everywhere.

Not for this kind: Doherty threshold (nothing moves on paper); POUR principles (paper: contrast and size do the work).
