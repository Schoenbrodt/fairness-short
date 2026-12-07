# AGENTS.md — Fairness in Hiring (short version)

## Project overview

This is the standalone, public short version of the fairness learning activity, adapted to
automated hiring. It keeps two pages of the larger app:

1. **Entry and data** (`/:lang`, one page) — the guiding question, the decision rule and the
   suitability-score distributions of female (`greenfield`) and male (`pinkville`) applicants.
   The UI labels them “Frauen” / “Männer” (English “Women” / “Men”); the town names are gone. Men
   are the favoured group: suitable men score higher than suitable women (mean 63 vs 57),
   reflecting biased past hiring decisions. In addition the score separates suitable from
   unsuitable applicants much worse for women (unsuitable mean 49 vs 47 for men; best accuracy
   66 % vs 79 %): the model has seen few hired women. This second property is what makes the
   strategies diverge at a realistic number of invitations; with well separated women's scores
   (the old data, unsuitable mean 33) or a pure shift of the men's distribution, “same positive
   rates”, “same true positive rates” and “same accuracies” collapse to the same thresholds. The framing and the data share one page on purpose: the rule is needed to read the
   data, and a separate cover page cost one screen of navigation for five lines of text.
2. **Fair hiring thresholds** (`/:lang/thresholds`) — two sliders, five linking strategies (same decision
   thresholds, same invitation rates, same hit rates, same accuracies, same unsuitable-invitation
   rates). The slider cards hold only the sliders. Every count lives in one place:
   `ClassSummary` below each group's panel (icon array or dot plot), a 2 × 2 table laid out like
   the figure blocks — suitable/unsuitable rows, invited/not invited columns, a total row and the
   accuracy below. The errors (`fp`, `fn`) are red when > 0. Do not repeat these counts on the
   slider cards, in the icon-array legend or in a separate confusion matrix. Both sliders start at 63/63
   (`START_THRESHOLD`), inside the company's target of 80–100 invitations in total, which the
   intro states and the page shows above the view switch (teal, the primary colour, with a
   tick inside the target, amber with a warning sign outside; never green, which is the women's
   colour; this colours the company goal, never a fairness metric). The page ends with a short
   „Zum Weiterdenken“ box after task 3. Wording: „Person“/„applicant“ for people (figures, dots,
   counts), „Bewerbung“/„application“ only for what the model scores; „Entscheidungsgrenze“ in
   labels, „Grenze“ in running text (defined on page 1). Page order: title, the rule as one line (page 1 tells the story; do
   not repeat it), task box, strategy card
   (each option carries a plain-language hint, e.g. „Gleiche Positivraten“ = equally many
   invitations), slider cards, total banner, icon array / dot plots, closing box. Keep the strategy above the sliders: it decides how they behave. The page shows
   absolute counts on purpose; the rates remain the targets of the „Gleiche …“ strategies. Both sliders stay movable: under a
   “same …” strategy the slider the learner moves drives the other group, so neither group is
   subordinate (do not re-disable the women's slider). Below the cards a
   `ToggleButtonGroup` switches between the icon array (default) and the dot plots; `ClassSummary` sits below either view, so the counts are visible in both.

The underlying teaching activity is about credit scoring; this app uses a hiring story. The
threshold decides who is **invited to an interview**, not who is hired. The short version
deliberately has no monetary value. The quality brake is the number of unsuitable invitations
(`fp`, „Fehleinladungen“); its counterweight is the number of suitable applicants not invited
(`fn`, „Geeignet, nicht eingeladen“). Both are shown on each group card, so neither inviting
everyone nor inviting almost nobody looks like a safe choice.

The app is German and English, runs entirely in the browser, and stores only the language
choice and the learner's notes in `localStorage`. Do not reintroduce the other chapters, the
sidebar, the event log or a backend.

## Stack

- React 18 + Vite 6
- React Router 6 with `HashRouter` (static hosting friendly)
- react-i18next (German + English)
- MUI 6
- Observable Plot for the dot plots
- PapaParse for the CSV

## Commands

```bash
npm ci
npm run dev       # http://localhost:5174/
npm run build
npm run preview   # http://localhost:4174/
```

The dev server deliberately uses **5174**; the CAMMP workshops app uses 5173. Do not run
`npm`/`node` in Docker for this project — native Node is expected.

## Structure

- `src/App.jsx` — routes: `/:lang` (entry + data), `/:lang/thresholds`, `/:lang/about`, plus
  `/:lang/groups` which redirects to `/:lang` so older links keep working.
- `src/components/Layout.jsx` — header, two-step navigation, prev/next, footer.
- `src/components/StepNav.jsx` — the two steps. Keep the app linear; the step list drives the
  prev/next buttons and the “1 / 2” counter, so adding a page means adding it there.
- `src/components/Notes.jsx` — `Notes` (localStorage-backed field) and `NotesActions`
  (print / clear). The print stylesheet is in `src/styles/custom.css`; keep `.no-print`,
  `.notes-input` and `.notes-print` in sync.
- `src/pages/` — one page per route.
  `Data.jsx` renders the framing first and the distributions/tasks only once the CSV is loaded, so
  the intro is visible while the data arrives. Each page shows its tasks as a), b), c) in one
  box (`TaskList`) above the interactive part (page 1: above the plot; page 2: above the strategy
  card). Learners usually note on paper, so the notes field is collapsed behind „Notizen in der
  App machen“ and opens by itself when a note exists; print and clear sit inside it. One notes field (`groups`, `thresholds`); the old per-task note ids are
  passed as `legacyNoteIds` and merged once, so notes typed earlier survive.
  `FairThresholds.jsx` holds both thresholds as state and links them through
  `linkThresholds` from `utils/calculateMetrics.js`; it keeps the sliders and the per-group
  metrics in the top card row and only
  toggles the panel below (`view` state: `icons` default, `dots`). Switching the view must not
  unmount the sliders or the metrics, and the choice is deliberately not persisted
  (`localStorage` holds only the language and the notes). The toggle carries `no-print`, so a
  printout shows the active view. Sliders and panels live in one CSS grid: from `md` up the DOM
  order applies (sliders side by side, switch, panels side by side), below `md` the grid `order`
  puts both sliders first (`1 + index`), then the total and the switch (`3`), then the panels
  (`4 + index`), so on a phone a coupled strategy visibly moves the other slider. Keep these
  numbers in sync when adding a group.
- `src/components/MirroredDotPlot.jsx` — the only dot plot, used on both pages so they look
  the same: suitable dots stacked above the axis, unsuitable below, same x domain (`[20, 90]`)
  and y scale for both groups. On the data page the groups sit one below the other in one card
  and share the x axis. On the thresholds page („Punkte“ view) it gets a `threshold`: a labelled
  vertical line („← nicht eingeladen | eingeladen →“), the invited side shaded, and filled =
  invited / outline = not invited, exactly like the icon array. There is deliberately no y axis:
  the plot is about positions on the score axis, and mirrored counts confused more than they
  helped. The row labels („Geeignet“ / „Nicht geeignet“) sit in the left margin from 520 px
  plot width, in the corners below that. The dot radius
  follows the width, so neighbouring scores never merge into bars. It owns its
  `ResizeObserver`; do not move it into a callback ref (React 18 ignores ref cleanup).
- `src/components/IconArray.jsx` captions each block („100 geeignete“ / „100 ungeeignete“).
- `src/palette.js` — the only place where class colours live: `GROUP_COLORS`, `UNSUITABLE_COLOR`.
  The rule is **hue = suitability, fill = invitation**: suitable
  applicants keep their group colour, unsuitable applicants are the same grey in both groups.
  Keep this module free of React and i18n, and use it instead of inline hex values.
- `src/components/IconArray.jsx` — one SVG with a `<symbol>` reused 200 times per group, so no
  `ResizeObserver` is needed; the fixed `viewBox` scales with the container. The grid has 20
  columns on desktop and 12 below the `sm` breakpoint, so phones get bigger figures. Figures are
  grouped into two fixed blocks: suitable (TP, then FN) on top and unsuitable (FP, then TN)
  below, starting on a fresh row after a half-cell gap (`layoutIcons` in `utils/classify.js`). The
  block sizes do not depend on the threshold, so an unsuitable invitation fills a grey figure in
  the lower block; do not go back to one flowing TP, FP, FN, TN sequence, where figures jumped
  between rows. The score plays no role. Hue
  encodes
  suitability (group colour = suitable, grey = unsuitable), fill encodes the invitation (filled =
  invited, outline = not invited): TP filled group colour, FN group-colour outline, FP filled
  grey, TN grey outline. The fill/outline difference never depends on hue; grey (`#9e9e9e`) is
  clearly lighter than lilac and about 12 % lighter than green, so hue alone would not separate
  green from grey in a greyscale print — `ClassSummary` carries the counts. Do not reintroduce a
  red/green/amber class palette. The counts are printed by `ClassSummary` below the panel.
- `src/utils/classify.js` — pure `classify`, `countClasses`, `sortByClass` for the icon array.
  Keep it free of React and i18n; `countClasses` must stay equal to the confusion matrix.
- `src/utils/calculateMetrics.js` — pure metrics. It takes the canonical `group` key and
  returns `tp`, `fp`, `fn`, `tn`, `total`, `accuracy`, `positiveRate`, `truePositiveRate` and `falsePositiveRate`.
  Keep it free of React and i18n.
- `findThresholdForMetric` in the same module — searches thresholds in `[min, max]`
  (default `[10, 100]`) and returns `{ threshold, exact, metricValue }`. Ties go to the threshold
  closest to `reference`, then to the higher threshold.
- `src/utils/format.js` — locale-aware percentages via `Intl.NumberFormat`. Use it instead of
  appending `%` in JSX.
- There is no four-fifths / 4/5 check. It was removed from the short version; do not bring it
  back, and do not present a traffic light as a fairness verdict. The quality brake is the
  per-group `fp` count.
- `src/lang.js` / `src/i18n.js` — the URL is the source of truth for the language. Do not
  hardcode `lng`; keep `<html lang>` and `document.title` in sync.
- `public/data/distribution.csv` — the only dataset. Keep the CSV schema stable. Scores lie on
  the grid `i * (100 / 99)`; the women's unsuitable scores were shifted up by 16 grid steps.

## Data and text conventions

- The CSV schema is `score,group,outcome`:
  - `group`: `pinkville` or `greenfield`
  - `outcome`: `suitable` or `unsuitable`
- Do not put German labels back into the CSV or into `calculateMetrics`; the labels live in
  `src/utils/translateData.js` for the charts.
- All visible UI text belongs in `src/locales/de.json` and `src/locales/en.json`. Keep both
  files in sync.
- The short UI has no monetary value. Do not reintroduce a euro metric without updating the
  teaching copy and the 5-minute design. The quality brake is `fp` / „Fehleinladungen“
  (invited although unsuitable). Use “Einladung zum Vorstellungsgespräch”, not “Stellenangebot”:
  the threshold produces interview invitations, and suitability is only settled later.
- The About page contains the licence, authors, the adaptation note and the legal
  notice/privacy text. Before a public deployment, check that the imprint details are still
  correct for the target domain.

## Testing

`npm test` runs `node --test src/utils/*.test.js`. The suite covers the dataset shape (400 rows,
200 per group, 100/100 outcomes), the confusion matrix at threshold 70, the group totals, empty groups, threshold search
(exact/approximate, tie-breaks, range), icon-array classification and ordering, and locale
formatting. Add a test for any change to `calculateMetrics`, `findThresholdForMetric`,
`translateData`, `classify`, `linkThresholds` or `format`.

## Mobile

The layout is checked at 320, 390, 768 and 1440 px. Headings use `clamp()` sizes plus
`overflowWrap`/`hyphens` so long German words are not clipped; any grid child that contains a
table needs `minWidth: 0`, otherwise the table's min-content width pushes the page sideways. The
icon array drops to 12 columns below `sm`.

## Notes and sharing

The Notes fields are local-only. If you add a backend or analytics later, update the privacy
text on the About page at the same time.
