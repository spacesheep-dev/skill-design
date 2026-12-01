# The design laws

Every design follows a few laws from design theory and psychology. Each has a name you can look up, and a reason. Ask for "a design review" and the agent pins its findings on the design itself: each law the design misses, on the part it is about, with why it matters and the fix, and a few it keeps. Nothing changes until you say which to fix ("fix 2 and 4"). Ask it to "review it and fix what you find" and it makes the fixes first, each pin saying before and after.

Each kind of design keeps them in its own way: a deck is presented, not tapped, so Fitts's law doesn't apply; a poster's type floor is 9 pt, not 16 px.

## WCAG contrast ratio

**Contrast.** Text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too.

Why: low-vision readers, and anyone on a phone in sunlight, lose text too close in lightness to its ground.

From: W3C, WCAG 2.0, 2008: 4.5:1 for text, 3:1 for large text (18 pt, or 14 pt bold); WCAG 2.1, 2018: 3:1 for controls, their states and meaningful graphics. This skill counts only 24 px (18 pt) and up as large, bold included: stricter than WCAG.

## Visual hierarchy

**One place for the eye.** Each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards.

Why: the eye lands first on what stands out most, so one clear figure on a quiet ground says where to start; when everything stands out, nothing does.

From: figure and ground, Gestalt psychology, Edgar Rubin, 1915.

## Von Restorff effect

**One accent, one bold move.** The accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet.

Why: an item that differs from those around it is remembered better than the rest, so give that advantage to the main action alone.

From: Hedwig von Restorff, 1933, also called the isolation effect. The study found the memory advantage; one accent, at most twice a screen, is design advice built on it.

## Gestalt law of proximity

**Group with space, not boxes.** Things that belong together sit close; groups and levels come from space, not borders.

Why: things close together are seen as one group before any line or box is read, so space alone groups them and boxes add noise.

From: Max Wertheimer, 1923.

## Fitts's law

**Big targets near the thumb.** Tap targets at least 44 px, the main action near the thumb.

Why: the time to hit a target grows with its distance and shrinks with its size, so small, far buttons are slow and get missed.

From: Paul Fitts, 1954. 44 px is this skill's target, after Apple's 44 by 44 pt default for iOS and iPadOS; the thumb zone is from Steven Hoober's 2013 study of how people hold phones.

## Hick's law

**Few choices at once.** Decision time grows with each choice shown, so show few and put the rest a tap away.

Why: the time to choose grows with the number of choices, so each extra option slows the one that matters.

From: William Hick, 1952; Ray Hyman, 1953.

## Measure and leading

**Type you can read.** Body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`).

Why: on long lines the eye loses its place on the way back to the next one; short lines break the reading rhythm.

From: Robert Bringhurst, The Elements of Typographic Style, 1992.

## F and Z patterns

**Lay out in the order eyes move.** Few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it.

Why: people scan before they read, so what sits on the path their eyes take is what gets seen.

From: the Z-pattern, a cousin of Edmund Arnold's Gutenberg diagram; the F-pattern, Jakob Nielsen's eye-tracking studies, 2006.

## Serial position effect

**First and last are remembered.** The first and last things are remembered best: put the main point and action there.

Why: people remember the start and the end of a sequence best and lose the middle.

From: Hermann Ebbinghaus first saw primacy and recency, 1885; Bennet Murdock measured the curve, 1962.

## Jakob's law

**Use what people already know.** Use the patterns people know from elsewhere, so nothing has to be learnt.

Why: people spend most of their time in other sites and apps, so they expect yours to work like those.

From: Jakob Nielsen, 2000.

## Safe area and bleed

**Keep words in the safe area.** Words and logos stay inside the part that is always shown or printed.

Why: screens crop, notches cover and the trim cuts a millimetre or two off, so anything at the edge can be lost.

From: broadcast title-safe areas, print trim and bleed, phones' safe-area insets.

## Doherty threshold

**Answer fast; move only to explain.** Answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`.

Why: a quick answer keeps people working without losing their train of thought; motion that explains nothing only makes them wait.

From: Walter J. Doherty and A. J. Thadhani, IBM, 1982: faster computer responses improved productivity in IBM's studies. 400 ms is this skill's feedback target, and 150 to 300 ms its motion guidance.

## Content precedes design

**Real content, no filler.** Every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos.

Why: a layout fits the words it was made with: filler hides the long name, the missing price and the line that wraps.

From: Jeffrey Zeldman: design without content is decoration.

## Consistency and standards

**One system of tokens.** Every colour, size and corner is a named token, so a change lands everywhere.

Why: the same thing looking the same everywhere is learnt once, and one token change lands everywhere.

From: Jakob Nielsen's fourth usability heuristic, 1994; design tokens, Salesforce, 2014.

## POUR principles

**Works for everyone.** Real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images.

Why: real controls work with keyboards, screen readers and voice for free; a styled box that only looks like a button works with none.

From: W3C, WCAG 2.0, 2008: perceivable, operable, understandable, robust.
