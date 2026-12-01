import { useTranslation } from 'react-i18next'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { UNSUITABLE_COLOR } from '../palette'
import { formatPercent } from '../utils/format'

/**
 * The counts below the icon array (and the dot plot): a 2 × 2 table laid out like the
 * two blocks of figures above it — suitable on top, unsuitable below; invited left,
 * not invited right. Each count carries the swatch of the figures it counts, so the
 * numbers read straight off the picture. This is the confusion matrix; the page has no
 * separate one, and the slider cards show no counts, so nothing is shown twice.
 *
 * The two kinds of error (unsuitable invited, suitable not invited) are red when > 0.
 */
export function ClassSummary({ metrics, color, lang }) {
  const { t } = useTranslation()
  const { tp, fp, fn, tn, accuracy } = metrics

  const swatch = {
    tp: { bgcolor: color },
    fn: { border: `1.5px solid ${color}` },
    fp: { bgcolor: UNSUITABLE_COLOR },
    tn: { border: `1.5px solid ${UNSUITABLE_COLOR}` },
  }

  const cell = (key, value, { isError = false, note = null } = {}) => (
    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
      <Box
        aria-hidden
        sx={{
          width: 10,
          height: 10,
          borderRadius: 0.5,
          boxSizing: 'border-box',
          flexShrink: 0,
          alignSelf: 'center',
          ...swatch[key],
        }}
      />
      <Typography
        variant="h6"
        component="span"
        sx={{
          fontWeight: 700,
          lineHeight: 1.2,
          color: isError && value > 0 ? 'error.main' : 'text.primary',
        }}
      >
        {value}
      </Typography>
      {note && (
        <Typography variant="caption" color="text.secondary">
          {note}
        </Typography>
      )}
    </Box>
  )

  const head = (text) => (
    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
      {text}
    </Typography>
  )

  return (
    <Box sx={{ mt: 2 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'auto 1fr 1fr',
          columnGap: 2,
          rowGap: 1,
          alignItems: 'center',
        }}
      >
        <span />
        {head(t('summary.invited'))}
        {head(t('summary.notInvited'))}

        {head(t('summary.suitable'))}
        {cell('tp', tp)}
        {cell('fn', fn, { isError: true })}

        {head(t('summary.unsuitable'))}
        {cell('fp', fp, { isError: true, note: t('summary.falseHires') })}
        {cell('tn', tn)}

        <Box sx={{ gridColumn: '1 / -1', borderTop: 1, borderColor: 'divider' }} />

        {head(t('summary.total'))}
        <Typography variant="h6" component="span" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
          {tp + fp}
        </Typography>
        <Typography variant="h6" component="span" sx={{ lineHeight: 1.2, color: 'text.secondary' }}>
          {fn + tn}
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ mt: 1.5 }}>
        {t('summary.accuracy')}: <strong>{formatPercent(accuracy, lang)}</strong>{' '}
        <Box component="span" sx={{ color: 'text.secondary' }}>
          ({t('summary.accuracyHint')})
        </Box>
      </Typography>
    </Box>
  )
}
