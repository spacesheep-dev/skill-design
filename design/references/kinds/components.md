# Components or a style sheet

Read this when the design is a set of parts rather than a page: a component sheet, a style sheet, a design system's pieces. SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds.

Show each component in each of its states (default, hover or focus, disabled, error, empty), labelled, with the tokens table at the top.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms. The full list, references/laws.md, is read only for a review the person asks for.

- **Contrast:** text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: in every state, disabled and error included.
- **One place for the eye:** each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: tokens table first, then each component.
- **Group with space, not boxes:** things that belong together sit close; groups and levels come from space, not borders. Here: a component's states sit together.
- **Big targets near the thumb:** tap targets at least 44 px, the main action near the thumb. Here: each control shows its hit area.
- **Type you can read:** body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`). Here: the type scale shown as a specimen.
- **Use what people already know:** use the patterns people know from elsewhere, so nothing has to be learnt. Here: components named as the team names them.
- **Answer fast; move only to explain:** answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`. Here: shows each transition's time and easing.
- **Real content, no filler:** every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: realistic sample labels.
- **One system of tokens:** every colour, size and corner is a named token, so a change lands everywhere. Here: the tokens table is the sheet's top.
- **Works for everyone:** real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images. Here: the focus state is drawn.

Not for this kind: one accent, one bold move (shows every colour on purpose); few choices at once (a reference: everything shown); lay out in the order eyes move (a reference sheet); first and last are remembered (a reference sheet); keep words in the safe area (a reference sheet).
