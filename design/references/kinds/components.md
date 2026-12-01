# Components or a style sheet

Read this when the design is a set of parts rather than a page: a component sheet, a style sheet, a design system's pieces. SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds.

Show each component in each of its states (default, hover or focus, disabled, error, empty), labelled, with the tokens table at the top.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms, each under its name in design theory. When you explain a choice, name its law and say why in a few words: the person learns why it looks the way it does. The full list, references/laws.md, is read only for a review the person asks for.

- **WCAG contrast ratio** (contrast): text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: in every state, disabled and error included. Why: low-vision readers, and anyone on a phone in sunlight, lose text too close in lightness to its ground.
- **Visual hierarchy** (one place for the eye): each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: tokens table first, then each component. Why: the eye lands first on what stands out most, so one clear figure on a quiet ground says where to start; when everything stands out, nothing does.
- **Gestalt law of proximity** (group with space, not boxes): things that belong together sit close; groups and levels come from space, not borders. Here: a component's states sit together. Why: things close together are seen as one group before any line or box is read, so space alone groups them and boxes add noise.
- **Fitts's law** (big targets near the thumb): tap targets at least 44 px, the main action near the thumb. Here: each control shows its hit area. Why: the time to hit a target grows with its distance and shrinks with its size, so small, far buttons are slow and get missed.
- **Measure and leading** (type you can read): body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`). Here: the type scale shown as a specimen. Why: on long lines the eye loses its place on the way back to the next one; short lines break the reading rhythm.
- **Jakob's law** (use what people already know): use the patterns people know from elsewhere, so nothing has to be learnt. Here: components named as the team names them. Why: people spend most of their time in other sites and apps, so they expect yours to work like those.
- **Doherty threshold** (answer fast; move only to explain): answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`. Here: shows each transition's time and easing. Why: a quick answer keeps people working without losing their train of thought; motion that explains nothing only makes them wait.
- **Content precedes design** (real content, no filler): every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: realistic sample labels. Why: a layout fits the words it was made with: filler hides the long name, the missing price and the line that wraps.
- **Consistency and standards** (one system of tokens): every colour, size and corner is a named token, so a change lands everywhere. Here: the tokens table is the sheet's top. Why: the same thing looking the same everywhere is learnt once, and one token change lands everywhere.
- **POUR principles** (works for everyone): real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images. Here: the focus state is drawn. Why: real controls work with keyboards, screen readers and voice for free; a styled box that only looks like a button works with none.

Not for this kind: Von Restorff effect (shows every colour on purpose); Hick's law (a reference: everything shown); F and Z patterns (a reference sheet); Serial position effect (a reference sheet); Safe area and bleed (a reference sheet).
