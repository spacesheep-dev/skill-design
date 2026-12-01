# Paper: a flyer, poster, menu or one A4 page

Read this when the design is printed or pinned up: a flyer, a poster, a menu, a notice, "one A4 page". SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds.

Nothing hidden behind motion or a click, no blurred shadows, fonts the server has. Add `@page { size: A4; margin: 12mm }` (or the size they name). Write no `@media print` rules: the platform adds them. Inside 12 mm margins an A4 sheet is about 700 × 1,030 px, and "one page" means it fits: shorten the copy or tighten the spacing, never text below 9 pt.

**The look at the finish** (SKILL.md section 5) adds one check: it fits the sheet, and nothing needed depends on motion or is hidden.

## Worked example

**"Brand sheet and logo attached. We need a flyer for Harbour Lane Library's winter talks: a title, four talks with dates and speakers, the address and a book-a-seat button. People will read it on a phone, and we'll pin it up printed on one A4 page."**
One design, because the brand and content are fixed. Push the frame at once, then read the brand sheet (references/brand.md) and push the shared look: its tokens and the logo inline. Draw top down: the title block, the four talks with the date first, the address, the button. Add `@page { size: A4; margin: 12mm }`. Save it, look at its picture, and check: 4 talks, every colour a token, one A4 sheet. Reply: "Flyer in your brand. I wrote the title as 'Winter talks at Harbour Lane'. Comment on any block with @shepherd to change it."

## Its design laws

Build to these: the design laws this kind keeps, in its own terms. The full list, references/laws.md, is read only for a review the person asks for.

- **Contrast:** text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: ink on paper: no light grey small type.
- **One place for the eye:** each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: headline readable from across a room.
- **One accent, one bold move:** the accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet. Here: one element seen from across the street.
- **Group with space, not boxes:** things that belong together sit close; groups and levels come from space, not borders. Here: details grouped: when, where, how.
- **Big targets near the thumb:** tap targets at least 44 px, the main action near the thumb. Here: a QR code big enough to scan.
- **Few choices at once:** decision time grows with each choice shown, so show few and put the rest a tap away. Here: one action: call, scan or come.
- **Type you can read,** replaced here: never under 9 pt.
- **Lay out in the order eyes move:** few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: Z: headline, picture, details, action.
- **First and last are remembered:** the first and last things are remembered best: put the main point and action there. Here: headline first, action last.
- **Use what people already know:** use the patterns people know from elsewhere, so nothing has to be learnt. Here: menus and timetables in their usual order.
- **Keep words in the safe area:** words and logos stay inside the part that is always shown or printed. Here: 3 mm bleed, words inside 12 mm.
- **Real content, no filler:** every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: every time, price and address.
- **One system of tokens:** every colour, size and corner is a named token, so a change lands everywhere. Here: tokens, plus print colour where asked.

Not for this kind: answer fast; move only to explain (nothing moves on paper); works for everyone (paper: contrast and size do the work).
