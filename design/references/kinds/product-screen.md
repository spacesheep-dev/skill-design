# A screen in an existing product: its look and its chrome

Read this when the design is a screen, page or panel inside a product that already exists: its code is in this folder or one the person names (Spacesheep, their dashboard, their app). The screen must look like the rest of that product, so its look and its chrome come from the code, and the directions differ only in the screen itself.

## 1. The frame first, then the look file, before the helpers

The person sees the canvas and the directions' names while you read: `fold.js start <link> "Reading <app>'s look"` (the app's name), then step 2's frame from the brief alone, pushed, as for any design. Then read the look, below, and only then start the helpers (or draw your own tops). The first top is due by 3 minutes, not 2.

In one message, after the frame's push and before the helpers (or, without helpers, before your own tops in step 4): a Glob for the theme, type, button and shell (header, sidebar, nav) files, a Grep for colour tokens and font families, then Read the 3 to 5 files they point to, including the screen nearest the one asked for. Then write `draw/DESIGN.md` in one Write, at most 80 lines, every value copied from the code:

| Part | What it holds |
|---|---|
| Header | "Taken from <files> on <date>": use these values and parts, never a new palette, font or button |
| Type | the families, the title, section and body sizes and weights, mono only where the app uses it |
| Colour | a table, role and value: ground, surfaces, the text levels, borders, the one accent, success and danger, and what each colour means. When the app has a dark theme, a Dark column beside it from the theme's dark block, buttons too |
| Shape | corners and shadows by kind (cards, menus, buttons, badges) |
| Buttons | each kind the app has, its face, edge and ink, and its sizes |
| Parts | the app's header, sidebar, breadcrumb, tabs, badges, segmented control, avatar, empty state, as the code draws them |
| Today's screen | the nearest screen as it is now, to grow from |
| Voice | how its words sound, with one line from the app |

**The app's own font.** A font file in the repo (a `.woff2` under `public/fonts`, `assets/fonts` or a `next/font/local` import) counts as given: `fold.js font <file> "<family>" <weight>`, one call per weight the screen uses, and name the family first in DESIGN.md's Type and in the tokens' stacks. A family the app loads from a service (Google Fonts) and doesn't ship: name it first, with the system stack after it, and say in your reply that the pictures show the stack's next face.

**The app's own pairs.** Copy every colour as the code has it, even a pair under 4.5:1 (muted text on a muted surface). Never lighten or darken it to pass: add a brief line with the pair and its values, `app: --brand-muted #64748b on --brand-surface #f1f5f9`, and check.js reports it instead of failing it while the tokens hold those values. Say it in your reply, in one line: "<App>'s muted text on its grey is 4.3:1, under AA; kept as the app has it".

With it, write `draw/CHROME.html` in the same message: the app's header and sidebar (or bottom bar on a phone) as one block, with the real logo, labels in their order, and the person's avatar, styled only with DESIGN.md's values. Put its tokens on every direction's section (the same values in each) and its styles once in the page, with Edit calls in `work/index.html` (the writer isn't running yet; once it is, step 3, the frame is `draw/frame.html`), each selector under the chrome's own root class (`.ss-app .ss-rail-row`), so a direction's link and button rules can't recolour it. No colour in a `style` attribute (check.js flags it): give it a class there. The logo goes once in the page as `<svg style="display:none"><symbol id="…-logo">…</symbol></svg>` (an svg ignores `hidden`), and CHROME.html draws it with `<use href="#…-logo"/>`, so three directions don't carry three copies.

Each helper's lines then add: "The product's look: read `<folder>/draw/DESIGN.md` and `<folder>/draw/CHROME.html` first."

## 2. Inside the real chrome

Each direction is the screen as it sits in the app: CHROME.html first, as it is, with the current place marked in its nav, and the screen in its content area. Never a poster, a landing page or a header of the design's own. A menu the screen needs (the account menu, a create menu) is the app's menu, drawn from its code, and opens over the screen as it does in the app.

## 3. Directions differ in the screen, not the look

Every direction keeps DESIGN.md's type, colours, buttons and chrome. They differ in what leads, how it is grouped and laid out, and what each state shows. A direction that wants a new colour or font is another product: leave it out.

## 4. States from the product

The Prototype bar's states (SKILL.md section 3) are the product's real cases, in the app's words: who looks (the owner or someone else), admin or not, signed in or out, public or private, empty or full, a menu open, light or dark when the app has both. A menu state opens the real menu over the screen.

- **Dark, when the app has a dark theme:** a Theme switch (`--dark`, Light|Dark) that draws the whole screen dark, the chrome too: every direction's section redefines its tokens and the chrome's with DESIGN.md's Dark column under `[data-ss-id="direction-<slug>"][data-dark="1"]`. So no colour in a part may be a literal (a white card, a tint, a shadow): each is a token, or the dark state leaves a light patch. Only the bar keeps its own light or dark.
- **What a state hides is never a link in it.** When Private hides the files, a fact that pointed at a file is plain text there, as the app does; the same for an author's page with nothing on it, or an action only the owner has.

## 5. Real data, and Sample where it is made up

Names, handles, labels and counts the code or the request gives are real. Anything else you invent (activity counts, a chart's weeks, numbers of installs) gets a `sample:` line in the brief and its Sample marks.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms, each under its name in design theory. When you explain a choice, name its law and say why in a few words: the person learns why it looks the way it does. The full list, references/laws.md, is read only for a review the person asks for.

- **WCAG contrast ratio** (contrast), replaced here: keeps the app's own pairs, flagged under 4.5. Why it still matters: low-vision readers, and anyone on a phone in sunlight, lose text too close in lightness to its ground.
- **Visual hierarchy** (one place for the eye): each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: the task's main data first, chrome quiet. Why: the eye lands first on what stands out most, so one clear figure on a quiet ground says where to start; when everything stands out, nothing does.
- **Von Restorff effect** (one accent, one bold move), replaced here: the product's own accent rules win. Why it still matters: an item that differs from those around it is remembered better than the rest, so give that advantage to the main action alone.
- **Gestalt law of proximity** (group with space, not boxes), replaced here: keep the app's own grouping. Why it still matters: things close together are seen as one group before any line or box is read, so space alone groups them and boxes add noise.
- **Fitts's law** (big targets near the thumb), replaced here: the app's own control sizes kept. Why it still matters: the time to hit a target grows with its distance and shrinks with its size, so small, far buttons are slow and get missed.
- **Hick's law** (few choices at once): decision time grows with each choice shown, so show few and put the rest a tap away. Here: keep the app's menus; add no new choices. Why: the time to choose grows with the number of choices, so each extra option slows the one that matters.
- **Measure and leading** (type you can read), replaced here: the app's own type scale. Why it still matters: on long lines the eye loses its place on the way back to the next one; short lines break the reading rhythm.
- **F and Z patterns** (lay out in the order eyes move): few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: F: tables scanned down the left. Why: people scan before they read, so what sits on the path their eyes take is what gets seen.
- **Jakob's law** (use what people already know): use the patterns people know from elsewhere, so nothing has to be learnt. Here: the product's real chrome, untouched. Why: people spend most of their time in other sites and apps, so they expect yours to work like those.
- **Doherty threshold** (answer fast; move only to explain): answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`. Here: every tap answers within 400 ms. Why: a quick answer keeps people working without losing their train of thought; motion that explains nothing only makes them wait.
- **Content precedes design** (real content, no filler): every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: real rows; made-up ones marked Sample. Why: a layout fits the words it was made with: filler hides the long name, the missing price and the line that wraps.
- **Consistency and standards** (one system of tokens): every colour, size and corner is a named token, so a change lands everywhere. Here: the app's tokens, no new ones. Why: the same thing looking the same everywhere is learnt once, and one token change lands everywhere.
- **POUR principles** (works for everyone): real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images. Here: real buttons, focus ring, labels. Why: real controls work with keyboards, screen readers and voice for free; a styled box that only looks like a button works with none.

Not for this kind: Serial position effect (a tool, used again and again); Safe area and bleed (pages reflow).
