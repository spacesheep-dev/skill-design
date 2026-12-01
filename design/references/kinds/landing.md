# A one-pager or landing page

Read this when the design is a page a visitor scrolls: a landing page, a one-pager, a page for an event, a product or a service, on a screen. SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds.

The whole page a visitor scrolls, not one screen: its top, then the 2 to 4 sections its facts need (how it works, the price, the closing action), each its own part; the 2 minutes are for the top. One clear message at the top, the facts in the order a visitor needs them, and one main action, repeated at the end. Lead with the thing (the product, the menu, the timetable), not a slogan about it. Only one solid main button shows on a screen. Don't default to a hero, three feature cards, pricing and an FAQ: make one part something only this offer could have, such as its real price list as the hero.

## Worked example

**"We need a landing page for Tidewell, an app that tells small-boat owners when their mooring fees are due and lets them pay from a phone. It's £6 a month, and the first month is free. Give me three directions I can flick between."**
The frame is up within 90 seconds, its three directions named in chat. Helpers draw the three at once, each top first and with every fact (due-date reminders, paying from a phone, £6 a month, first month free). Then one save with the three pictures, one look at each, one round of fixes.
Then "The third one, but bolder. Don't touch the words." Change only the type and colour tokens on the third direction's section, check its contrast, make it the default, and add a line to Decisions.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms. The full list, references/laws.md, is read only for a review the person asks for.

- **Contrast:** text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: 4.5:1 text; check.js measures every token pair.
- **One place for the eye:** each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: one message on top, facts in visitor order.
- **One accent, one bold move:** the accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet. Here: accent on the main action and one highlight.
- **Group with space, not boxes:** things that belong together sit close; groups and levels come from space, not borders. Here: space between sections, not cards.
- **Big targets near the thumb:** tap targets at least 44 px, the main action near the thumb. Here: 44 px targets, main action within thumb reach.
- **Few choices at once:** decision time grows with each choice shown, so show few and put the rest a tap away. Here: one main action; a short nav.
- **Type you can read:** body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`). Here: 16 px body, lines at most 68 characters.
- **Lay out in the order eyes move:** few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: Z in the hero, F below it.
- **First and last are remembered:** the first and last things are remembered best: put the main point and action there. Here: main action at the top, again at the end.
- **Use what people already know:** use the patterns people know from elsewhere, so nothing has to be learnt. Here: logo top left goes home; nav top right.
- **Answer fast; move only to explain:** answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`. Here: entrances only; nothing loops.
- **Real content, no filler:** every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: every fact, spelled as given.
- **One system of tokens:** every colour, size and corner is a named token, so a change lands everywhere. Here: colour pairs, radius, density as tokens.
- **Works for everyone:** real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images. Here: real buttons, focus ring, alt text.

Not for this kind: keep words in the safe area (pages reflow).
