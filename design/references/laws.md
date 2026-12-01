# The design laws

Read this only for a review against the design laws: when the person asks for one ("check it against design principles", "review the UX"), or says yes to the offer after the first version (SKILL.md, section 6). A normal build never reads it: each kind's file carries the laws it keeps, and check.js runs its checks every time.

## The review

1. Change nothing while you review: no `fold.js` step and no push. With a shell, read the saved page into a folder of its own, `npx -y spacesheep@latest read <link> index.html -o <folder>-review` (the link the person gave, or the id in `<folder>/draw/space`), the one other command this skill runs, and Read `<folder>-review/index.html`: never the design's own folder, whose `work/` can be older than the space. With no shell, read the page's source with the tool references/shepherd.md names. Go through each direction, law by law, in the terms of its kind's column below.
2. Use a picture only when it is of that version: the last save's pictures can be older than the page, or missing. A law neither the source nor a picture can show (keyboard use, how fast a tap answers, motion) is marked not checked, unless you have evidence for it.
3. Reply with the misses only, at most eight, each with its block's `data-ss-id` and the fix ("`nightwatch-hero`: two accents, the badge and the button; keep the button"), then one line naming what wasn't checked. None: say so in one line. The review ends there: nothing saved, nothing pushed.
4. Fix on the person's word, as a revision (SKILL.md, section 7).

## The laws

1. **Contrast:** Text reads at 4.5:1, large text (24 px and up) and shapes at 3:1, in hover, focus and selected states too.
2. **One place for the eye:** Each screen has one thing seen first, then a second and a third level, made with size, weight, colour and space, not boxes, borders and cards.
3. **One accent, one bold move:** The accent shows at most twice on a screen, the main action and one highlight; one decisive move (a huge headline, one dark field, one striking number), the rest quiet.
4. **Group with space, not boxes:** Things that belong together sit close; groups and levels come from space, not borders.
5. **Big targets near the thumb:** Tap targets at least 44 px, the main action near the thumb.
6. **Few choices at once:** Decision time grows with each choice shown, so show few and put the rest a tap away.
7. **Type you can read:** Body text 16 px or more, line height 1.5 to 1.7, lines of 45 to 75 characters (`max-width: 68ch`).
8. **Lay out in the order eyes move:** Few words are read in a Z; text is scanned in an F, down the left edge, so headings and first words carry it.
9. **First and last are remembered:** The first and last things are remembered best: put the main point and action there.
10. **Use what people already know:** Use the patterns people know from elsewhere, so nothing has to be learnt.
11. **Keep words in the safe area:** Words and logos stay inside the part that is always shown or printed.
12. **Answer fast; move only to explain:** Answer a tap within 400 ms; CSS transitions timed with `--ease` and `--dur`, 150 to 300 ms, only where they explain (an entrance, a state change, progress), off under `prefers-reduced-motion`.
13. **Real content, no filler:** Every fact the person gave appears, spelled as given; no lorem ipsum, invented numbers or stock photos.
14. **One system of tokens:** Every colour, size and corner is a named token, so a change lands everywhere.
15. **Works for everyone:** Real `<button>` and `<a>` elements, labels on inputs, a visible focus ring, text alternatives for images.

## How each kind keeps them

As written: the law holds as stated. Otherwise the cell says how it holds for that kind, on top of the law; Instead: replaces the law; Not here: it doesn't apply.

| Law | Landing page | Product screen | Prototype | Phone view | Deck | Poster, flyer | Components | Object |
|---|---|---|---|---|---|---|---|---|
| Contrast | As written | Instead: Keeps the app's own pairs, flagged under 4.5 | As written | As written | Projectors wash colour out: aim well above 4.5 | Ink on paper: no light grey small type | As written | Text on the product's real colour and material |
| One place for the eye | As written | As written | As written | As written | Each slide's takeaway is its headline | As written | Tokens table first, then each component | Brand, then product, then one claim |
| One accent, one bold move | As written | Instead: The product's own accent rules win | As written | As written | One bold move per slide, one accent throughout | As written | Not here: Shows every colour on purpose | One colour block owns the front face |
| Group with space, not boxes | As written | Instead: Keep the app's own grouping | As written | As written | As written | As written | As written | Each face of the box is its own group |
| Big targets near the thumb | As written | Instead: The app's own control sizes kept | As written | As written | Not here: Presented, not tapped | A QR code big enough to scan | As written | Not here: Nothing to tap |
| Few choices at once | As written | Keep the app's menus; add no new choices | As written | As written | As written | As written | Not here: A reference: everything shown | One claim on the front, the rest on the back |
| Type you can read | As written | Instead: The app's own type scale | As written | As written | Laid out at 1280 by 720 with 28 px text | Instead: Never under 9 pt | As written | Instead: 12 px or more at 4 px per mm (about 8 pt), or the market's legal minimum where it is larger |
| Lay out in the order eyes move | Z in the hero, F below it | F: tables scanned down the left | Per screen: Z for a form, F for a list | As written | As written | As written | Not here: A reference sheet | The front face read in a glance |
| First and last are remembered | As written | Not here: A tool, used again and again | The last screen confirms what happened | The main action stays at the bottom | As written | As written | Not here: A reference sheet | Not here: Seen all at once |
| Use what people already know | As written | As written | As written | As written | As written | As written | As written | The cues shoppers expect of the category |
| Keep words in the safe area | Not here: Pages reflow | Not here: Pages reflow | Clear of the notch and home bar | Clear of the notch and home bar | Margins; projectors crop the edges | As written | Not here: A reference sheet | Nothing on a fold, seam or glue flap |
| Answer fast; move only to explain | Entrances only; nothing loops | As written | As written | As written | Builds reveal one point at a time | Not here: Nothing moves on paper | As written | Not here: A printed object doesn't move |
| Real content, no filler | As written | As written | As written | As written | As written | As written | Realistic sample labels | Real name and claims; legal text from the person |
| One system of tokens | As written | The app's tokens, no new ones | As written | As written | As written | As written | As written | One set across every face |
| Works for everyone | As written | As written | As written | As written | A real heading on every slide | Not here: Paper: contrast and size do the work | As written | Not here: A physical object |

A phone or tablet view follows the Phone view column, except where its direction's column says Instead: a product screen's phone view keeps the app's accent, control sizes and type.
