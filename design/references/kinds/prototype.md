# Clickable prototypes in one space

Read this before building any prototype ("clickable", "tap through", "mock up the screens", "an app flow"). SKILL.md's rules all hold; this is what the kind adds.

Each screen is a section, and links and buttons move between screens inside the one space. State such as choices, limits and the selected item lives in a small inline script, so what the person taps works ("up to four passengers" refuses a fifth).

## The shape

- **One space, many screens, one flow.** Each screen is a phone frame on the canvas, built like a direction so it gets its own parts, status, menu and picture: `<section class="direction" data-ss-frame="phone" data-ss-section data-ss-id="direction-<screen>" data-ss-thing="direction/<screen>" data-ss-label="1 · Dates" data-line="<what this screen is for>" data-ss-x="<n × 470>" data-ss-y="0">`, in the flow's order, 470 px apart in one row. Its parts are `draw/<screen>/01.html` and on; with helpers, one per screen or one per two or three.
- **A page whose every direction is a phone frame is a prototype's flow,** and is checked as one design: each fact in the brief must show on some screen (not on every one), the Sample tag on one, and no screen gets an about block (push takes the starter's away). The save pictures each screen at 390 only, and once more in each other value of every switch or choice on the Prototype bar (`dates-full-1-390.png`), so Empty and Full are both seen.
- **Navigation by hash.** A link to `#direction-passengers` opens that screen, as the switcher opens any direction, and the back gesture goes back. No router of your own.
- **Start on the first screen:** it is the first section, so the switcher opens it with no hash.
- **Every screen stays visible on the canvas,** inside the page's one `<div data-ss-canvas-area>`: never hide one. Name the parts people will talk about by screen: `data-ss-thing="direction/passengers/row-child"`.
- **States land per screen.** On the canvas a Prototype bar value goes to every screen; on a phone, only to the one open. So each screen draws from its own section's value (`section.dataset.full`), never from one screen's for all, in a function run with `ssDraw`, and redraws when its section's attribute changes.

## State that really works

Keep state in one small object in an inline script, and draw from it. Draw in one function run with `ssDraw(render)`: a live push puts each part back as the source has it, and ssDraw draws it again. A rule written in the request is a rule in the code:

- "Up to four passengers on a ticket": a fifth tap on + is refused. The control shows "Up to 4", and the total reads "4 of 4".
- "Pick a sailing date": a real `<input type="date">` with the date shown in words beside it, or a row of day buttons when asked.
- A form validates what it says it needs, and its submit button moves to the next screen.
- Store choices in `sessionStorage` so going back keeps them. Clear them on the first screen's "Start over".

## Every screen

- has a clear title and one main action, at least 44 px tall, within thumb reach near the bottom;
- has a way back or onward, so there are no dead ends;
- shows real content: real routes, real prices, real copy;
- carries the brand tokens like any other design;
- shows its other states where the flow has them: empty (a headline, one line saying why, and the next action), loading, error (what went wrong in plain words, a way to retry, and the person's input kept) and done. Give a way to reach each one, such as a search that finds nothing or a card that's declined.

## Checking it

Walk it in your head from the first screen to the last, tapping every control. Then check the rules (try a fourth pick), the back path, and the empty and error states. Render the draft at phone size, and check that no screen scrolls sideways.

## Revisions

- "Add a Help link on every screen": add it to each screen in the same place, so it reads as one control.
- "Day buttons instead of the date field": replace only that control and its read-out. Keep the screen's ids and everything else.
