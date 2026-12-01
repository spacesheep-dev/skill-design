# A deck

Read this when the design is a set of slides: a pitch, a talk, a deck. SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds.

Follow the house presentation rules for slides. With directions, show a title slide and one content slide in each, then the full deck in the one they pick.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms. The full list, references/laws.md, is read only for a review the person asks for.

- **Contrast:** text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: projectors wash colour out: aim well above 4.5.
- **One place for the eye:** each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: each slide's takeaway is its headline.
- **One accent, one bold move:** the accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet. Here: one bold move per slide, one accent throughout.
- **Group with space, not boxes:** things that belong together sit close; groups and levels come from space, not borders. Here: each slide: at most three groups.
- **Few choices at once:** decision time grows with each choice shown, so show few and put the rest a tap away. Here: one point per slide.
- **Type you can read:** body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`). Here: laid out at 1280 by 720 with 28 px text.
- **Lay out in the order eyes move:** few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: Z per slide: headline, visual, takeaway.
- **First and last are remembered:** the first and last things are remembered best: put the main point and action there. Here: the takeaway on the first and last slide.
- **Use what people already know:** use the patterns people know from elsewhere, so nothing has to be learnt. Here: title, then one point per slide.
- **Keep words in the safe area:** words and logos stay inside the part that is always shown or printed. Here: margins; projectors crop the edges.
- **Answer fast; move only to explain:** answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`. Here: builds reveal one point at a time.
- **Real content, no filler:** every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: real numbers; gaps named in the reply.
- **One system of tokens:** every colour, size and corner is a named token, so a change lands everywhere. Here: one set across every slide.
- **Works for everyone:** real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images. Here: a real heading on every slide.

Not for this kind: big targets near the thumb (presented, not tapped).
