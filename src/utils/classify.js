/**
 * Classification helpers for the icon array. Kept free of React and i18n, like
 * calculateMetrics. `invited` follows the app's rule: score >= threshold.
 */

export function classify(score, outcome, threshold) {
  const invited = score >= threshold
  const suitable = outcome === 'suitable'
  if (invited) return suitable ? 'tp' : 'fp'
  return suitable ? 'fn' : 'tn'
}

export function countClasses(rows, threshold) {
  const counts = { tp: 0, fp: 0, fn: 0, tn: 0 }
  for (const row of rows) counts[classify(row.score, row.outcome, threshold)]++
  return counts
}

/**
 * TP, FN, FP, TN — suitable applications first, then unsuitable ones. Within each
 * suitability block the invited figures come first. Input order is kept within a
 * class, so the figures are stable for a given threshold.
 */
const CLASS_ORDER = ['tp', 'fn', 'fp', 'tn']

export function sortByClass(rows, threshold) {
  return rows
    .map((row, index) => ({
      row,
      index,
      rank: CLASS_ORDER.indexOf(classify(row.score, row.outcome, threshold)),
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ row }) => row)
}

/**
 * Places every figure on a grid with two fixed blocks: suitable applications on top,
 * unsuitable ones below, the second block starting on a fresh row. The block sizes do
 * not depend on the threshold, so moving the slider only changes which figures are
 * filled; no figure moves from one block to the other. Returns
 * `{ row, cls, gridRow, gridColumn, block }` per figure; `block` is 0 (suitable) or 1.
 */
export function layoutIcons(rows, threshold, columns) {
  const sorted = sortByClass(rows, threshold)
  const suitableCount = sorted.filter((row) => row.outcome === 'suitable').length
  const unsuitableStartRow = Math.ceil(suitableCount / columns)

  return sorted.map((row, index) => {
    const cls = classify(row.score, row.outcome, threshold)
    const block = cls === 'tp' || cls === 'fn' ? 0 : 1
    const position = block === 0 ? index : index - suitableCount
    return {
      row,
      cls,
      block,
      gridRow: Math.floor(position / columns) + (block === 0 ? 0 : unsuitableStartRow),
      gridColumn: position % columns,
    }
  })
}
