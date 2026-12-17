import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import Paper from '@mui/material/Paper'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import { loadCsv } from '../utils/loadData'
import { getDisplayData, getOutcomeLabel } from '../utils/translateData'
import { calculateMetrics, linkThresholds, overallAccuracy } from '../utils/calculateMetrics'
import { formatPercent } from '../utils/format'
import { GROUP_COLORS } from '../palette'
import { MirroredDotPlot } from '../components/MirroredDotPlot'
import { ClassSummary } from '../components/ClassSummary'
import { FairnessRadio } from '../components/FairnessRadio'
import { IconArray } from '../components/IconArray'
import { TaskList } from '../components/TaskList'
import { MobileControls } from '../components/MobileControls'
import { ThresholdSlider } from '../components/ThresholdSlider'

// At 63/63 the company invites 89 people, inside its target of 80–100 (intro text), and
// the linked strategies spread the women's threshold from 55 to 65. Keep the start inside the
// target range, otherwise the first comparison is made with an invitation count nobody wants.
const START_THRESHOLD = 63

export default function FairThresholds() {
  const { t, i18n } = useTranslation()
  const [rawData, setRawData] = useState(null)
  const [strategy, setStrategy] = useState('independent')
  const [thresholdPink, setThresholdPink] = useState(START_THRESHOLD)
  const [thresholdGreen, setThresholdGreen] = useState(START_THRESHOLD)
  const [linkExact, setLinkExact] = useState(true)
  const [view, setView] = useState('icons')

  useEffect(() => {
    loadCsv('./data/distribution.csv').then(setRawData)
  }, [])

  const lang = i18n.resolvedLanguage
  const displayData = useMemo(
    () => (rawData ? getDisplayData(rawData, lang) : null),
    [rawData, lang]
  )

  const metricsPink = useMemo(() => {
    if (!rawData) return null
    return calculateMetrics(rawData, 'pinkville', thresholdPink)
  }, [rawData, thresholdPink])

  const metricsGreen = useMemo(() => {
    if (!rawData) return null
    return calculateMetrics(rawData, 'greenfield', thresholdGreen)
  }, [rawData, thresholdGreen])

  /**
   * Both sliders stay movable. Under a "same" strategy the slider you move wins and the other
   * group follows, so neither group is subordinate to the other one.
   */
  const applyThreshold = (group, value) => {
    if (group === 'pinkville') setThresholdPink(value)
    else setThresholdGreen(value)

    if (strategy === 'independent') return

    if (strategy === 'sameThresholds') {
      if (group === 'pinkville') setThresholdGreen(value)
      else setThresholdPink(value)
      setLinkExact(true)
      return
    }

    if (!rawData) return
    const link = linkThresholds(rawData, strategy, group, value)
    if (link.targetGroup === 'greenfield') setThresholdGreen(link.threshold)
    else setThresholdPink(link.threshold)
    setLinkExact(link.exact)
  }

  const handlePinkChange = (value) => applyThreshold('pinkville', value)
  const handleGreenChange = (value) => applyThreshold('greenfield', value)

  // Choosing a "same" strategy starts from the men's slider; after that both directions work.
  const handleStrategyChange = (next) => {
    setStrategy(next)

    if (!rawData || next === 'independent') {
      setLinkExact(true)
      return
    }

    const link = linkThresholds(rawData, next, 'pinkville', thresholdPink)
    setThresholdGreen(link.threshold)
    setLinkExact(link.exact)
  }

  const reset = () => {
    setStrategy('independent')
    setThresholdPink(START_THRESHOLD)
    setThresholdGreen(START_THRESHOLD)
    setLinkExact(true)
  }

  if (!displayData || !metricsPink || !metricsGreen) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress color="primary" />
      </Box>
    )
  }

  const pinkvilleDisplay = displayData.filter((d) => d.group === 'pinkville')
  const greenfieldDisplay = displayData.filter((d) => d.group === 'greenfield')
  const unsuitableLabel = getOutcomeLabel('unsuitable', lang)
  const suitableLabel = getOutcomeLabel('suitable', lang)
  const totalInvited = metricsPink.tp + metricsPink.fp + metricsGreen.tp + metricsGreen.fp
  const totalInTarget = totalInvited >= 80 && totalInvited <= 100
  const totalAccuracy = overallAccuracy(metricsPink, metricsGreen)
  // Best accuracy each group can reach with any threshold: explains why "same accuracies"
  // often cannot be met exactly (the better-measured group cannot be matched from above).
  const maxAccuracy = { pinkville: 0, greenfield: 0 }
  for (const group of ['pinkville', 'greenfield']) {
    for (let threshold = 10; threshold <= 100; threshold += 1) {
      maxAccuracy[group] = Math.max(maxAccuracy[group], calculateMetrics(rawData, group, threshold).accuracy)
    }
  }
  const showApproximation =
    [
      'samePositiveRates',
      'sameTruePositiveRates',
      'sameAccuracies',
      'sameFalsePositiveRates',
    ].includes(strategy) && !linkExact

  // One entry per group: the slider card and whichever view is active read from it.
  const groups = [
    {
      key: 'pinkville',
      label: t('data.pinkville'),
      sliderTitle: t('fairThresholds.thresholdPinkville'),
      color: GROUP_COLORS.pinkville,
      threshold: thresholdPink,
      onThresholdChange: handlePinkChange,
      metrics: metricsPink,
      rows: pinkvilleDisplay,
    },
    {
      key: 'greenfield',
      label: t('data.greenfield'),
      sliderTitle: t('fairThresholds.thresholdGreenfield'),
      color: GROUP_COLORS.greenfield,
      threshold: thresholdGreen,
      onThresholdChange: handleGreenChange,
      metrics: metricsGreen,
      rows: greenfieldDisplay,
    },
  ]

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {t('fairThresholds.title')}
      </Typography>
      {/* Page 1 already tells the story and the rule in full; one line is enough here. */}
      <Typography variant="body1" color="text.secondary" paragraph>
        {t('intro.scoreText')}
      </Typography>

      {/* The tasks sit above the controls they are about. */}
      <TaskList
        items={[1, 2, 3].map((n) => ({
          label: t(`fairThresholds.task${n}Label`),
          text: t(`fairThresholds.task${n}`),
        }))}
        noteId="thresholds"
        legacyNoteIds={['thresholds-1', 'thresholds-2', 'thresholds-3']}
      />

      {/* The strategy decides how the sliders behave, so it sits right above them, as wide
          as the slider row below. */}
      <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
        <Card variant="outlined" sx={{ minWidth: 0, width: '100%' }}>
          <CardContent>
            <FairnessRadio
              value={strategy}
              onChange={handleStrategyChange}
              label={t('fairThresholds.strategyQuestion')}
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {t('fairThresholds.strategyHint')}
            </Typography>
            {showApproximation && (
              <Alert severity="info" sx={{ mt: 1.5 }}>
                {t('fairThresholds.approximateHint')}
                {strategy === 'sameAccuracies' && (
                  <>
                    {' '}
                    {t('fairThresholds.accuracyLimitHint', {
                      women: formatPercent(maxAccuracy.greenfield, lang),
                      men: formatPercent(maxAccuracy.pinkville, lang),
                    })}
                  </>
                )}
              </Alert>
            )}
            <Box sx={{ mt: 2 }}>
              <Button variant="outlined" size="small" onClick={reset}>
                {t('fairThresholds.reset')}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Phones: one sticky bar with both sliders and the total; the slider cards and the
          total banner below are shown from `md` up only. */}
      <MobileControls
        groups={groups}
        totalInvited={totalInvited}
        totalInTarget={totalInTarget}
        totalAccuracy={totalAccuracy}
        lang={lang}
      />

      <Box
        sx={{
          display: 'grid',
          // Phones show the two groups side by side as well, so one screen holds both.
          gridTemplateColumns: '1fr 1fr',
          gap: { xs: 1, md: 2.5 },
          my: 2,
        }}
      >
        {groups.map((group, index) => (
          <Card
            key={`slider-${group.key}`}
            sx={{
              display: { xs: 'none', md: 'block' },
              borderTop: `3px solid ${group.color}`,
              minWidth: 0,
              // On phones both sliders come first, one below the other, so a coupled
              // strategy visibly moves the other slider; then the total and the view
              // switch, then the two panels. From `md` up the order is DOM order again:
              // sliders side by side, total + switch, panels side by side.
              order: { xs: 1 + index, md: 0 },
            }}
          >
            <CardContent sx={{ py: { xs: 1.5, md: 2 }, '&:last-child': { pb: { xs: 1.5, md: 3 } } }}>
              <Typography variant="h6" gutterBottom sx={{ color: group.color }}>
                {group.sliderTitle}
              </Typography>
              <ThresholdSlider
                value={group.threshold}
                onChange={group.onThresholdChange}
                min={10}
                max={100}
              />
            </CardContent>
          </Card>
        ))}

        <Box sx={{ gridColumn: '1 / -1', order: { xs: 3, md: 0 }, mt: { xs: 0, md: 3 } }}>
          {/* The company's target from the intro: learners must keep the total in view,
              otherwise every strategy can be "fixed" by inviting more or fewer people.
              Teal (the app's primary colour) inside the target, amber outside: no green, which
              is the women's colour. This colours the company's goal only;
              it is not a fairness verdict, so no fairness metric gets such a colour. */}
          <Paper
            variant="outlined"
            sx={{
              px: 2,
              py: 1.5,
              mb: 3,
              display: { xs: 'none', md: 'flex' },
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 1.5,
              rowGap: 0.5,
              borderWidth: 2,
              borderColor: totalInTarget ? 'primary.main' : 'warning.main',
              bgcolor: (theme) =>
                alpha(totalInTarget ? theme.palette.primary.main : theme.palette.warning.main, 0.1),
            }}
          >
            {totalInTarget ? (
              <CheckCircleIcon sx={{ color: 'primary.main' }} aria-hidden />
            ) : (
              <WarningAmberIcon sx={{ color: 'warning.main' }} aria-hidden />
            )}
            <Typography variant="h6" component="p" sx={{ m: 0 }}>
              {t('fairThresholds.totalInvitations')}: <strong>{totalInvited}</strong>
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {t('fairThresholds.totalTarget')} ·{' '}
              <Box
                component="strong"
                sx={{ color: totalInTarget ? '#2f6f7d' : '#9a5b12' }}
              >
                {totalInTarget
                  ? t('fairThresholds.totalInside')
                  : t('fairThresholds.totalOutside')}
              </Box>
            </Typography>
            {/* Overall accuracy of both groups together: neutral text, it is not part of the
                company target that the colour marks. */}
            <Typography variant="body1" sx={{ ml: { sm: 'auto' } }}>
              {t('fairThresholds.totalAccuracy')}: <strong>{formatPercent(totalAccuracy, lang)}</strong>
            </Typography>
          </Paper>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              columnGap: 2,
              rowGap: 1,
              mb: 1,
            }}
          >
            <Typography variant="h5" sx={{ mt: 0 }}>
              {t('views.title')}
            </Typography>
            <ToggleButtonGroup
              className="no-print"
              size="small"
              exclusive
              value={view}
              onChange={(_, next) => next && setView(next)}
              aria-label={t('views.label')}
            >
              <ToggleButton value="icons">{t('views.icons')}</ToggleButton>
              <ToggleButton value="dots">{t('views.dots')}</ToggleButton>
            </ToggleButtonGroup>
          </Box>
          {/* The people view explains itself (heading + block captions); the dot view needs
              its reading hint (mirroring, shaded invited side). */}
          {view === 'dots' && (
            <Typography variant="body2" color="text.secondary">
              {t('views.dotsHint')}
            </Typography>
          )}
        </Box>

        {groups.map((group, index) => (
          <Paper
            key={`panel-${group.key}`}
            variant="outlined"
            sx={{
              p: { xs: 1, md: 2 },
              minWidth: 0,
              order: { xs: 4 + index, md: 0 },
              // The dot plot needs the full width on phones; the figures fit side by side.
              gridColumn: { xs: view === 'dots' ? '1 / -1' : 'auto', md: 'auto' },
            }}
          >
            <Typography
              variant="subtitle1"
              sx={{ color: group.color, fontWeight: 700, mb: { xs: 0.5, md: 1.5 } }}
            >
              {group.label}
            </Typography>
            {view === 'icons' ? (
              <IconArray
                rows={group.rows}
                threshold={group.threshold}
                color={group.color}
                groupLabel={group.label}
              />
            ) : (
              <MirroredDotPlot
                rows={group.rows}
                color={group.color}
                threshold={group.threshold}
                invitedLabel={t('summary.invited')}
                notInvitedLabel={t('summary.notInvited')}
                suitableLabel={suitableLabel}
                unsuitableLabel={unsuitableLabel}
                xLabel={t('twoPopulations.xAxis')}
                ariaLabel={t('twoPopulations.plotAria', { group: group.label })}
              />
            )}
            <ClassSummary metrics={group.metrics} color={group.color} lang={lang} />
          </Paper>
        ))}
      </Box>
    </Box>
  )
}
