# Fairness in der Personalauswahl — Kurzfassung

Standalone short version of the fairness activity, adapted to automated hiring: two applicant
groups and fair hiring thresholds. It is based on the larger `fairness-main` app, but keeps only
the two interactive parts needed for a public, self-guided session.

The underlying study examines fairness in credit scoring; this short version adapts the idea to
hiring. It deliberately omits a monetary value: the quality brake is the number of unsuitable
hires.

## Development

Node 22 or newer. The dev server runs on **5174** so it can coexist with the CAMMP app on 5173.

```bash
npm ci
npm run dev       # http://localhost:5174/
npm test          # node --test (dataset, metrics, threshold search, icon array, formatting)
npm run build     # dist/
npm run preview   # http://localhost:4174/
```

## Routes

| Route | Content |
| --- | --- |
| `/#/de` / `/#/en` | Entry and data: fairness question, decision rule, both distributions |
| `/#/de/groups` / `/#/en/groups` | Redirect to `/#/de` (the page was split off in an earlier version) |
| `/#/de/thresholds` / `/#/en/thresholds` | Fair hiring thresholds |
| `/#/de/about` / `/#/en/about` | Further articles and learning environments, imprint, privacy |

The language comes from the URL. It is remembered in `localStorage` under `fairness.lang`.
`<html lang>` and the document title follow the active language.

## Linking strategies

The thresholds page offers one independent threshold per group plus five “same …” strategies
(decision thresholds, invitation rates, hit rates, accuracies, unsuitable-invitation rates).
Both sliders start at **63/63**: the company invites 89 people, inside its target of 80–100 that
the intro states and the page shows as a running total. From there the linked strategies spread
the women's threshold from 55 (equal accuracies) to 65 (equal false positive rates). Keep the
start inside the target range.
Both sliders stay movable: with a “same …” strategy selected, whichever slider the learner moves
is the one that counts and the other group's threshold follows (`linkThresholds` in
`src/utils/calculateMetrics.js` searches the matching threshold in both directions). When several
thresholds hit the same metric value, the tie-break prefers the one near the slider that was just
moved, so both sliders stay visually close and every move produces a visible reaction. Because the
scores are discrete, the invitation and hit rates are usually only approximated, which the page
says explicitly when the match is not exact. Choosing a strategy starts from the men's slider;
the hint under the radio group explains the coupling.

## The quality brake

There is no four-fifths / 4/5 check in this short version. Each group card shows both kinds of error as counts: the
**unsuitable invitations** (`fp`, „Fehleinladungen“) and the **suitable applicants not invited**
(`fn`, „Geeignet, nicht eingeladen“). The first is the quality brake: without it, inviting everyone
would look perfectly fair. The second is the counterweight: without it, very strict thresholds
(few invitations, no unsuitable ones) look like the safe choice.

## Icon array and dot plots

The thresholds page keeps the two sliders in one card row. Below it, a `Personen | Punkte`
toggle switches the panel between the icon array (the default) and the dot plots; title and hint
follow the active view. The counts (`ClassSummary`) sit below either view, and the live
threshold line works in both. The toggle is
hidden in print, so a printout shows whichever view is active.

On phones the grid reorders so that both sliders come first, one below the other: Männer slider,
Frauen slider, total + switch, Männer panel, Frauen panel. A coupled strategy then visibly moves
the other slider. From `md`
up the two sliders sit side by side, then the switch, then the two panels side by side.

Below the two group cards, each application is drawn as a small figure (20 × 10 grid per group,
12 columns on phones so the figures stay legible).
Figures are grouped into the four confusion-matrix blocks TP, FP, FN, TN and the score plays no
role. Two dimensions are encoded independently: **hue = suitability** (lilac for men, green for
women, grey for unsuitable in both groups) and **fill = invitation** (filled = invited, outline =
not invited). So TP is a filled group-coloured figure, FN a group-coloured outline, FP a filled
grey figure and TN a grey outline. The fill/outline contrast never depends on hue, and grey
(`#9e9e9e`) is clearly lighter than lilac, so the core distinction survives greyscale; green and
grey are closer in luminance, which is why the four counts are printed next to swatches. Below each
panel (icon array or dot plot) a 2 × 2 table (`ClassSummary`) lists them, laid out like the
figure blocks: suitable/unsuitable rows, invited/not invited columns, plus totals and accuracy.
It replaces the old legend, the counts on the slider cards and the confusion-matrix accordion. The arrays update live with the sliders.

## Mobile

The layout is checked at 320, 390, 768 and 1440 px. Two rules keep long German pages inside the
viewport: headings use `clamp()` sizes plus `overflowWrap`/`hyphens` in `src/theme.js` and grid
children that contain wide content need `minWidth: 0` (otherwise their min-content width pushes
the page sideways).

## Colour rule

The same palette is used everywhere (`src/palette.js`): hue = suitability, fill =
invitation. The two group plots on the data page carry the group colour for suitable and grey for
unsuitable applicants; there is no combined 400-application plot, because a single chart cannot
show both groups and both outcomes without breaking the rule. In the threshold dot plots
not-invited dots are drawn as outlines, exactly like the not-invited figures in the icon array.
Both pages use the same component (`MirroredDotPlot`), so the data page and the „Punkte“ view
look the same.

## Notes and printing

The tasks on the groups and thresholds pages are listed as a), b), c) in one box above the interactive part. The notes field is collapsed by default (workshops note on paper) and opens with „Notizen in der App machen“. Notes are stored locally
under `fairness.notes.*`; nothing is sent to a server. The task section has **Drucken / PDF**
(uses the browser print dialog) and **Notizen löschen** (removes all notes on this device). In
print mode the header, navigation and note inputs are hidden and the notes are printed with the
current charts and metrics.

## Structure

```
src/
├── palette.js      # class colours: hue = suitability, fill = invitation
├── components/     # MirroredDotPlot, IconArray, ClassSummary, Notes, sliders, task boxes, layout
├── locales/        # de.json, en.json
├── pages/          # Data (entry + distributions), FairThresholds, About
├── utils/          # CSV loading, display labels, metrics, classification, threshold search, formatting
├── styles/         # global overrides and print styles
├── App.jsx         # routes
├── i18n.js         # i18next setup
├── lang.js         # URL/storage language helpers
└── theme.js        # MUI theme
public/
├── data/distribution.csv
└── article-thumbnail.png
```

`public/data/distribution.csv` is loaded at runtime. Its schema is canonical:
`score,group,outcome` with `group ∈ {pinkville, greenfield}` and
`outcome ∈ {suitable, unsuitable}`. The language choice and notes are the only things stored, and
only in `localStorage`. There is no backend, no tracking and no external font or analytics
request.

## Deployment

The included GitHub Pages workflow builds `dist/` and publishes it. `vite.config.js` uses
`base: './'` and the app uses `HashRouter`, so it also works from a subpath. For a custom
domain on Netlify/Cloudflare Pages, connect the repository with build command
`npm run build` and publish directory `dist`.
