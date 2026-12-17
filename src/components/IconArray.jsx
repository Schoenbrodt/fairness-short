import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { countClasses, layoutIcons } from '../utils/classify'
import { UNSUITABLE_COLOR } from '../palette'

const WIDE_COLUMNS = 20
// Below `md` the two groups sit side by side, so each array gets half a phone's width.
const NARROW_COLUMNS = 10
const CELL = 24
const ICON = 20
// Vertical gap between the suitable block and the unsuitable block.
const BLOCK_GAP = CELL / 2
// Height of the small caption above each block („100 geeignete“ / „100 ungeeignete“).
const LABEL_WIDE = 18

/**
 * One figure per application in two fixed blocks: suitable applications on top
 * (TP, then FN), unsuitable ones below on a fresh row (FP, then TN). The blocks do
 * not change size with the threshold, so an unsuitable invitation fills a grey
 * figure in the lower block instead of pushing figures around. The score plays
 * no role. Hue encodes suitability (group colour = suitable, grey = unsuitable),
 * fill encodes the invitation: filled = invited, outline = not invited. The
 * fill/outline contrast carries the invitation independently of hue; grey is clearly lighter than lilac and only
 * a little lighter than green, so in greyscale the block captions and the counts
 * below carry the meaning. Each block has a caption, so nobody needs a legend to
 * know that the upper block is the suitable applications.
 * The counts are printed by ClassSummary below the panel, shared with the dot plot.
 *
 * The grid has 20 columns on desktop and 12 on phones: the fixed viewBox keeps
 * scaling with the container, and fewer columns mean bigger figures.
 */
export function IconArray({ rows, threshold, color, groupLabel }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'))
  const columns = isNarrow ? NARROW_COLUMNS : WIDE_COLUMNS
  // The narrow array is drawn smaller, so its captions get bigger viewBox units to stay legible.
  const LABEL = isNarrow ? 26 : LABEL_WIDE
  const captionSize = isNarrow ? 19 : 12
  const rawId = useId()
  const symbolId = `person-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  const layout = useMemo(
    () => layoutIcons(rows, threshold, columns),
    [rows, threshold, columns]
  )
  const counts = useMemo(() => countClasses(rows, threshold), [rows, threshold])

  const total = layout.length
  if (total === 0) return null

  const iconStyles = {
    tp: { fill: color },
    fp: { fill: UNSUITABLE_COLOR },
    fn: { fill: 'none', stroke: color, strokeWidth: 1.6 },
    tn: { fill: 'none', stroke: UNSUITABLE_COLOR, strokeWidth: 1.6 },
  }

  const rowCount = layout.reduce((max, item) => Math.max(max, item.gridRow + 1), 0)
  const hasGap = layout.some((item) => item.block === 0) && layout.some((item) => item.block === 1)
  const suitableCount = layout.filter((item) => item.block === 0).length
  const unsuitableCount = total - suitableCount
  const unsuitableStartRow = layout.find((item) => item.block === 1)?.gridRow ?? rowCount
  // Top edge of each block: block 0 below its caption, block 1 below the gap and its caption.
  const blockTop = [LABEL, LABEL + unsuitableStartRow * CELL + BLOCK_GAP + LABEL]
  const height = rowCount * CELL + (hasGap ? BLOCK_GAP + 2 * LABEL : LABEL)
  const captions = [
    suitableCount > 0 && { y: blockTop[0], text: t('iconArray.blockSuitable', { count: suitableCount }) },
    unsuitableCount > 0 && {
      y: hasGap ? blockTop[1] : LABEL,
      text: t('iconArray.blockUnsuitable', { count: unsuitableCount }),
    },
  ].filter(Boolean)

  return (
    <Box>
      <svg
        viewBox={`0 0 ${columns * CELL} ${height}`}
        role="img"
        aria-label={t('iconArray.ariaLabel', {
          group: groupLabel,
          total,
          tp: counts.tp,
          fp: counts.fp,
          fn: counts.fn,
          tn: counts.tn,
        })}
        style={{ display: 'block', width: '100%', height: 'auto' }}
      >
        <defs>
          <symbol id={symbolId} viewBox="0 0 24 24">
            <circle cx="12" cy="7.5" r="4.2" />
            <path d="M4.2 21.5c0-4.3 3.5-7.8 7.8-7.8s7.8 3.5 7.8 7.8z" />
          </symbol>
        </defs>
        {captions.map((caption) => (
          <text
            key={caption.text}
            x={(CELL - ICON) / 2}
            y={caption.y - (isNarrow ? 7 : 5)}
            fontSize={captionSize}
            fontWeight="600"
            fill="#666"
            fontFamily="inherit"
          >
            {caption.text}
          </text>
        ))}
        {layout.map((item, index) => (
          <use
            key={index}
            href={`#${symbolId}`}
            x={item.gridColumn * CELL + (CELL - ICON) / 2}
            y={
              (item.block === 1 && hasGap ? blockTop[1] - unsuitableStartRow * CELL : blockTop[0]) +
              item.gridRow * CELL +
              (CELL - ICON) / 2
            }
            width={ICON}
            height={ICON}
            {...iconStyles[item.cls]}
          />
        ))}
      </svg>
    </Box>
  )
}
