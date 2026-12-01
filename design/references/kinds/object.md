# An object: a package, label, bottle, box or merch

Read this when the design is a thing you hold or put on a shelf: a tub, bottle, can, jar, box, pouch, bag, label, sleeve, mug, T-shirt, device. Not a web page about it: a product's landing page is landing.md. Here each direction is the object itself, drawn as views at its real proportions. SKILL.md's rules hold, with the design laws in this kind's terms at the end; this is what the kind adds. Nothing here is a web page, so where this file differs from SKILL.md's web rules (the kit, the desktop frame, phone first, tap targets, 16 px body text), it wins.

## 1. Each direction is the object, in views

| Frame | What it shows | Its section |
|---|---|---|
| The direction's own | The object whole, front or three-quarter, on a quiet ground, filling about 60% of the frame's height | `data-object data-ss-frame="1000x1000"` (a tall bottle `800x1100`, a flat box `1100x800`) |
| Its flat artwork | The label, wrap, sleeve or box face as it is printed, edge to edge | A view at its real ratio, 4 px per mm: a 330 × 110 mm wrap is `1320x440` |
| What the front can't show | The lid from above, the back of a pouch, a box's side | A view, `480x480` for a round lid, else its real ratio |

- **Two or three views, no more:** the flat artwork always (it is what a printer needs), then one more only where the front hides something the person will judge. Name each for what it is: `<Name> · Wrap label 330 × 110 mm`, `<Name> · Lid from above`.
- **A view** is a section after the last direction, with its own size: `<section class="direction" data-view-of="<slug>" data-ss-frame="1320x440" data-ss-section data-ss-id="direction-<slug>-label" data-ss-thing="direction/<slug>/label" data-ss-label="<Name> · Wrap label 330 × 110 mm" data-ss-x="<its direction's x>" data-ss-y="1096">`. Views stack in their direction's column, each 96 px under the frame above it (a lid under a 440-high label: y 1632).
- **The columns:** set each direction's `data-ss-x` to the widest frame in any column plus 320 apart (with a 1320 label: 0, 1640, 3280).
- **In step 2's Edits:** each direction's opening tag gets `data-object` and its own frame size (check.js knows an object by that mark, never by its size), and each view's section goes in with its own empty `<!-- part:<slug>-label --><!-- /part:<slug>-label -->`. The view's tokens: list `[data-view-of="<slug>"]` beside the direction in its token rule.
- **Its about block's captions** give each frame's size: "Clean Band · Tub front 1000 × 1000 · the 500 g tub with its white lid".

## 2. Draw the object, not a diagram of it

The front frame is a picture of the real thing: a person should believe they could pick it up.

- **Its body in CSS:** a block with the object's outline (`border-radius` for a tub's base, `clip-path` for a bottle's shoulder), shaded across with one horizontal gradient for its curve, darker at both edges and lightest about a third in: `linear-gradient(90deg, rgba(0,0,0,.18), rgba(255,255,255,.0) 30%, rgba(255,255,255,.35) 38%, rgba(0,0,0,.06) 70%, rgba(0,0,0,.22))` over its colour.
- **Its parts:** a lid ribbed with `repeating-linear-gradient(90deg, rgba(0,0,0,.06) 0 2px, transparent 2px 8px)` and its own shading; a neck or rim a few px darker; a soft shadow under it, a wide ellipse with a `radial-gradient` of black at 20% fading out.
- **The label on it** is the flat artwork's front panel, at its scale, with its words as real text, never an image. It curves with the body by darkening only: a `::after` over it of black at up to 20% alpha at both edges and transparent across the middle, with `pointer-events: none`. The highlight goes on the body and the label's ground, never over its words: a white sheen across type fades it, and the name reads grey in the picture.
- **Materials are tokens** on the direction's section: `--body`, `--lid`, `--label-ground`, `--label-ink`, beside the brand's pairs. Shading uses only black and white with alpha, so it suits every colour.
- Never black outlines, flat boxes, an SVG sketch of the object, or a person holding it. An image tool may make one scene (the tub on a gym bench) only when the person asks: the label stays live type.

## 3. A label a shop would stock

A real label has a hierarchy, and each fact sits where a real label puts it, once.

| Panel | What goes on it |
|---|---|
| Front | The brand, the product's name, its one claim or certification mark, at most 3 numbers (a dose, servings, net weight), the form (powder, 60 capsules) |
| Back or side | The facts table in its market's format (Supplement Facts, Nutrition Facts), how to use it, warnings, ingredients, storage, the maker's name and address, a barcode block, recycling marks |
| Lid or top | The brand and the name, large; a scoop or opening note |

- **Every fact once, in the direction as a whole:** check.js looks for the brief's facts across a direction and its views together, so the lid needn't repeat the dose. A round's version (fold.js round keeps its parent's `data-object` and frame) counts its facts with the views of its nearest ancestor that has some, until it has views of its own.
- **Type at the object's scale:** with 4 px per mm, the back's small text is 12 to 14 px (3 to 3.5 mm, about 8 pt), never under 12; the front's name is as big as its panel allows.
- **Nothing clickable on the object:** no buttons, tabs, links or controls, since a printed label has none. A choice the person will compare (the lid's colour, a flavour) is a state on the Prototype bar (SKILL.md section 3), and each value changes the object's tokens.
- **A save's warnings about fixed widths or sizes** are for web pages: an object's frames are its real size. Leave them, and say nothing of them in your reply.
- **Made-up facts:** a dose, a count, an address, a barcode number you invent get `sample:` lines and Sample marks, as any. A licensed mark (Creapure®, Organic, a seal) is drawn as a plain badge with its name, never a copy of its real logo, and your reply says the real one comes from its owner.

## 4. Three directions a buyer could choose between

Each direction could go to print tomorrow, inside what the person picked ("clean and clinical" keeps all three clean). They differ in:

- the label's layout: a band round the middle, a full wrap, a panel framed on white, type running vertically;
- the colour balance: a white body with one coloured band, a coloured body, a dark lid on white;
- the type: a wide grotesque, a condensed sans, a quiet serif for the name;
- the finish it suggests: matte, gloss, a foil accent.

Never a gimmick the brief didn't ask for (a lab certificate, a comic, a receipt), nor one direction that breaks the picked look to stand out.

## 5. For the helpers

Each helper's prompt names this file as its kind's, and its lines add: "It is an object: this kind's file wins where it differs from helper.md. Your frame is <size>, the object whole. Your views: `<slug>-label` (<size>, the flat wrap label), `<slug>-lid` (<size>, the lid from above)." The helper's first part is the object whole with its front panel; then the flat artwork, then the other view; then its about part. Every fact goes once, on its panel, across them.

## Its design laws

Build to these: the design laws this kind keeps, in its own terms, each under its name in design theory. When you explain a choice, name its law and say why in a few words: the person learns why it looks the way it does. The full list, references/laws.md, is read only for a review the person asks for.

- **WCAG contrast ratio** (contrast): text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too. Here: text on the product's real colour and material. Why: low-vision readers, and anyone on a phone in sunlight, lose text too close in lightness to its ground.
- **Visual hierarchy** (one place for the eye): each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards. Here: brand, then product, then one claim. Why: the eye lands first on what stands out most, so one clear figure on a quiet ground says where to start; when everything stands out, nothing does.
- **Von Restorff effect** (one accent, one bold move): the accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet. Here: one colour block owns the front face. Why: an item that differs from those around it is remembered better than the rest, so give that advantage to the main action alone.
- **Gestalt law of proximity** (group with space, not boxes): things that belong together sit close; groups and levels come from space, not borders. Here: each face of the box is its own group. Why: things close together are seen as one group before any line or box is read, so space alone groups them and boxes add noise.
- **Hick's law** (few choices at once): decision time grows with each choice shown, so show few and put the rest a tap away. Here: one claim on the front, the rest on the back. Why: the time to choose grows with the number of choices, so each extra option slows the one that matters.
- **Measure and leading** (type you can read), replaced here: 12 px or more at 4 px per mm (about 8 pt), or the market's legal minimum where it is larger. Why it still matters: on long lines the eye loses its place on the way back to the next one; short lines break the reading rhythm.
- **F and Z patterns** (lay out in the order eyes move): few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it. Here: the front face read in a glance. Why: people scan before they read, so what sits on the path their eyes take is what gets seen.
- **Jakob's law** (use what people already know): use the patterns people know from elsewhere, so nothing has to be learnt. Here: the cues shoppers expect of the category. Why: people spend most of their time in other sites and apps, so they expect yours to work like those.
- **Safe area and bleed** (keep words in the safe area): words and logos stay inside the part that is always shown or printed. Here: nothing on a fold, seam or glue flap. Why: screens crop, notches cover and the trim cuts a millimetre or two off, so anything at the edge can be lost.
- **Content precedes design** (real content, no filler): every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos. Here: real name and claims; legal text from the person. Why: a layout fits the words it was made with: filler hides the long name, the missing price and the line that wraps.
- **Consistency and standards** (one system of tokens): every colour, size and corner is a named token, so a change lands everywhere. Here: one set across every face. Why: the same thing looking the same everywhere is learnt once, and one token change lands everywhere.

Not for this kind: Fitts's law (nothing to tap); Serial position effect (seen all at once); Doherty threshold (a printed object doesn't move); POUR principles (a physical object).
