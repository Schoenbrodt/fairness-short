import { useTranslation } from 'react-i18next'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Slider from '@mui/material/Slider'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import { formatPercent } from '../utils/format'

/**
 * Phones only: both sliders and the total in one compact bar that stays at the top of the
 * screen while the figures scroll underneath. Learners can move a slider and watch both
 * groups at once instead of scrolling between controls and pictures. From `md` up the page
 * shows the full slider cards and the total banner instead.
 */
export function MobileControls({ groups, totalInvited, totalInTarget, totalAccuracy, lang }) {
  const { t } = useTranslation()

  return (
    <Paper
      elevation={3}
      sx={{
        display: { xs: 'block', md: 'none' },
        position: 'sticky',
        top: 0,
        zIndex: 10,
        px: 1.5,
        pt: 0.75,
        pb: 1,
        mb: 1.5,
        borderRadius: 2,
      }}
    >
      {groups.map((group) => (
        <Box key={group.key} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Typography
            variant="body2"
            sx={{ color: group.color, fontWeight: 700, width: 62, flexShrink: 0 }}
          >
            {group.label}
          </Typography>
          <Slider
            size="small"
            value={group.threshold}
            onChange={(_, value) => group.onThresholdChange(value)}
            min={10}
            max={100}
            aria-label={group.sliderTitle}
            sx={{ flex: 1, py: 1.25 }}
          />
          <Typography variant="body2" sx={{ fontWeight: 700, width: 26, textAlign: 'right' }}>
            {group.threshold}
          </Typography>
        </Box>
      ))}
      <Box
        sx={{
          mt: 0.5,
          px: 1,
          py: 0.5,
          borderRadius: 1,
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: 1,
          fontSize: '0.8rem',
          bgcolor: (theme) =>
            alpha(totalInTarget ? theme.palette.primary.main : theme.palette.warning.main, 0.15),
        }}
      >
        <span>
          {t('fairThresholds.totalInvitations')}: <strong>{totalInvited}</strong>
        </span>
        <Box component="span" sx={{ color: totalInTarget ? '#2f6f7d' : '#9a5b12', fontWeight: 700 }}>
          {totalInTarget ? t('fairThresholds.totalInside') : t('fairThresholds.totalOutside')}
        </Box>
        <span>
          {t('fairThresholds.totalAccuracy')}: <strong>{formatPercent(totalAccuracy, lang)}</strong>
        </span>
      </Box>
    </Paper>
  )
}
