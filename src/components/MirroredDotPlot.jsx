import { useEffect, useMemo, useRef, useState } from 'react'
import * as Plot from '@observablehq/plot'
import { UNSUITABLE_COLOR } from '../palette'

const SCORE_STEP = 100 / 99 // scores lie on the grid i * (100 / 99)
// The tallest column per side has 6 dots in the current data. A fixed value keeps the same
// y scale for both groups; the plot grows only if a column is taller.
const MAX_STACK = 7

/**
 * Dot plot for both pages: one dot per application, suitable applications stacked
 * upwards from the axis, unsuitable ones downwards. Both groups use the same x domain
 * and the same y scale, so two plots placed one below the other share their x axis and
 * can be compared directly. The dot radius follows the width, so neighbouring scores
 * never merge into bars, on a phone or on a wide screen.
 *
 * With a `threshold` (thresholds page) a vertical line marks the decision threshold and
 * the encoding matches the icon array and ClassSummary: filled = invited (score ≥
 * threshold), outline = not invited. Without one (data page) every dot is filled.
 *
 * Owns its ResizeObserver, like DotPlot (React 18 ignores ref cleanup).
 */
export function MirroredDotPlot({
  rows,
  color,
  suitableLabel,
  unsuitableLabel,
  xLabel = null,
  threshold = null,
  invitedLabel = '',
  notInvitedLabel = '',
  xDomain = [20, 90],
  ariaLabel,
}) {
  const containerRef = useRef(null)
  const [width, setWidth] = useState(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width
        if (w > 0) setWidth(w)
      }
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // Stack position per dot: suitable at +0.5, +1.5, …; unsuitable at −0.5, −1.5, …
  const dots = useMemo(() => {
    const up = new Map()
    const down = new Map()
    return [...rows]
      .sort((a, b) => a.score - b.score)
      .map((row) => {
        const key = Math.round(row.score / SCORE_STEP)
        const suitable = row.outcome === 'suitable'
        const stack = suitable ? up : down
        const index = stack.get(key) ?? 0
        stack.set(key, index + 1)
        return { score: row.score, suitable, y: suitable ? index + 0.5 : -(index + 0.5) }
      })
  }, [rows])

  useEffect(() => {
    const container = containerRef.current
    if (!container || !width) return

    const isInvited = (d) => threshold == null || d.score >= threshold
    // Wide: the row labels sit in the left margin, next to their half. Narrow (phones): they
    // move into the plot's corners, so the dots keep the full width.
    const wide = width >= 520
    const marginLeft = wide ? 104 : 8
    const marginRight = 12
    const marginTop = threshold == null ? 8 : 26
    const marginBottom = xLabel ? 42 : 26
    const pxPerStep =
      ((width - marginLeft - marginRight) / (xDomain[1] - xDomain[0])) * SCORE_STEP
    const r = Math.max(2.2, Math.min(5, pxPerStep * 0.45))
    const rowPx = Math.max(7, 2 * r + 1.5)
    const maxStack = Math.max(MAX_STACK, ...dots.map((d) => Math.ceil(Math.abs(d.y))))
    const height = marginTop + marginBottom + 2 * maxStack * rowPx
    const cut = threshold == null ? null : threshold - SCORE_STEP / 2

    const rowLabels = wide
      ? [
          Plot.text([suitableLabel], {
            x: xDomain[0],
            y: maxStack / 2,
            dx: -10,
            textAnchor: 'end',
            fill: color,
            fontWeight: 700,
            fontSize: 14,
          }),
          Plot.text([unsuitableLabel], {
            x: xDomain[0],
            y: -maxStack / 2,
            dx: -10,
            textAnchor: 'end',
            fill: '#616161',
            fontWeight: 700,
            fontSize: 14,
          }),
        ]
      : [
          Plot.text([suitableLabel], {
            frameAnchor: 'top-left',
            dx: 2,
            dy: 2,
            fill: color,
            fontWeight: 700,
            fontSize: 13,
          }),
          Plot.text([unsuitableLabel], {
            frameAnchor: 'bottom-left',
            dx: 2,
            dy: -2,
            fill: '#616161',
            fontWeight: 700,
            fontSize: 13,
          }),
        ]

    const thresholdMarks =
      cut == null
        ? []
        : [
            // The invited side is shaded, so "who is invited" reads without decoding
            // filled vs. outline dots.
            Plot.rect([{}], {
              x1: cut,
              x2: xDomain[1],
              y1: -maxStack,
              y2: maxStack,
              fill: '#5296a5',
              fillOpacity: 0.1,
            }),
            Plot.ruleX([cut], { stroke: '#333', strokeWidth: 1.5 }),
            Plot.text([notInvitedLabel], {
              x: cut,
              y: maxStack,
              dx: -6,
              dy: -10,
              textAnchor: 'end',
              fill: '#424242',
              fontSize: 12,
              text: (d) => `← ${d}`,
            }),
            Plot.text([invitedLabel], {
              x: cut,
              y: maxStack,
              dx: 6,
              dy: -10,
              textAnchor: 'start',
              fill: '#424242',
              fontWeight: 700,
              fontSize: 12,
              text: (d) => `${d} →`,
            }),
          ]

    const plot = Plot.plot({
      width,
      height,
      marginLeft,
      marginRight,
      marginTop,
      marginBottom,
      style: { fontSize: '13px', fontFamily: 'inherit', background: 'transparent', overflow: 'visible' },
      x: { domain: xDomain, label: xLabel, labelAnchor: 'center', labelOffset: 34 },
      // No y axis: the plot is about where the dots lie on the score axis, not about how
      // many share one score, and mirrored counts (6 – 3 – 0 – 3 – 6) confuse more than help.
      y: { domain: [-maxStack, maxStack], axis: null },
      marks: [
        ...thresholdMarks.slice(0, 1),
        // Two marks instead of one with mixed fill/stroke channels: Plot drops data whose
        // channel value is null, and treats a mix of colours and "none" as a scale.
        Plot.dot(dots.filter(isInvited), {
          x: 'score',
          y: 'y',
          r,
          fill: (d) => (d.suitable ? color : UNSUITABLE_COLOR),
        }),
        Plot.dot(
          dots.filter((d) => !isInvited(d)),
          {
            x: 'score',
            y: 'y',
            r: Math.max(1.6, r - 0.6),
            stroke: (d) => (d.suitable ? color : UNSUITABLE_COLOR),
            strokeWidth: 1.3,
          }
        ),
        Plot.ruleY([0], { stroke: '#333' }),
        ...thresholdMarks.slice(1),
        ...rowLabels,
      ],
    })
    plot.setAttribute('role', 'img')
    if (ariaLabel) plot.setAttribute('aria-label', ariaLabel)

    container.innerHTML = ''
    container.appendChild(plot)
    return () => {
      container.innerHTML = ''
    }
  }, [
    dots,
    width,
    color,
    suitableLabel,
    unsuitableLabel,
    invitedLabel,
    notInvitedLabel,
    xLabel,
    xDomain,
    threshold,
    ariaLabel,
  ])

  return <div ref={containerRef} className="dot-plot-container" style={{ width: '100%' }} />
}
