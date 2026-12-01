# A deck

Read this when the design is a set of slides: a pitch, a talk, a deck. SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds.

Follow the house presentation rules for slides. With directions, show a title slide and one content slide in each, then the full deck in the one they pick.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms, each under its name in design theory. When you explain a choice, name its law and say why in a few words: the person learns why it looks the way it does. The full list, references/laws.md, is read only for a review the person asks for.

- **WCAG contrast ratio** (contrast): text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: projectors wash colour out: aim well above 4.5. Why: low-vision readers, and anyone on a phone in sunlight, lose text too close in lightness to its ground.
- **Visual hierarchy** (one place for the eye): each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: each slide's takeaway is its headline. Why: the eye lands first on what stands out most, so one clear figure on a quiet ground says where to start; when everything stands out, nothing does.
- **Von Restorff effect** (one accent, one bold move): the accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet. Here: one bold move per slide, one accent throughout. Why: an item that differs from those around it is remembered better than the rest, so give that advantage to the main action alone.
- **Gestalt law of proximity** (group with space, not boxes): things that belong together sit close; groups and levels come from space, not borders. Here: each slide: at most three groups. Why: things close together are seen as one group before any line or box is read, so space alone groups them and boxes add noise.
- **Hick's law** (few choices at once): decision time grows with each choice shown, so show few and put the rest a tap away. Here: one point per slide. Why: the time to choose grows with the number of choices, so each extra option slows the one that matters.
- **Measure and leading** (type you can read): body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`). Here: laid out at 1280 by 720 with 28 px text. Why: on long lines the eye loses its place on the way back to the next one; short lines break the reading rhythm.
- **F and Z patterns** (lay out in the order eyes move): few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: Z per slide: headline, visual, takeaway. Why: people scan before they read, so what sits on the path their eyes take is what gets seen.
- **Serial position effect** (first and last are remembered): the first and last things are remembered best: put the main point and action there. Here: the takeaway on the first and last slide. Why: people remember the start and the end of a sequence best and lose the middle.
- **Jakob's law** (use what people already know): use the patterns people know from elsewhere, so nothing has to be learnt. Here: title, then one point per slide. Why: people spend most of their time in other sites and apps, so they expect yours to work like those.
- **Safe area and bleed** (keep words in the safe area): words and logos stay inside the part that is always shown or printed. Here: margins; projectors crop the edges. Why: screens crop, notches cover and the trim cuts a millimetre or two off, so anything at the edge can be lost.
- **Doherty threshold** (answer fast; move only to explain): answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`. Here: builds reveal one point at a time. Why: a quick answer keeps people working without losing their train of thought; motion that explains nothing only makes them wait.
- **Content precedes design** (real content, no filler): every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: real numbers; gaps named in the reply. Why: a layout fits the words it was made with: filler hides the long name, the missing price and the line that wraps.
- **Consistency and standards** (one system of tokens): every colour, size and corner is a named token, so a change lands everywhere. Here: one set across every slide. Why: the same thing looking the same everywhere is learnt once, and one token change lands everywhere.
- **POUR principles** (works for everyone): real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images. Here: a real heading on every slide. Why: real controls work with keyboards, screen readers and voice for free; a styled box that only looks like a button works with none.

Not for this kind: Fitts's law (presented, not tapped).
