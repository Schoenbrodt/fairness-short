import { useTranslation } from 'react-i18next'
import FormControl from '@mui/material/FormControl'
import FormLabel from '@mui/material/FormLabel'
import RadioGroup from '@mui/material/RadioGroup'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

export function FairnessRadio({ value, onChange, label }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'))

  const options = [
    {
      key: 'independent',
      label: t('fairThresholds.independent'),
      hint: null,
    },
    {
      key: 'sameThresholds',
      label: t('fairThresholds.sameThresholds'),
      hint: null,
    },
    {
      key: 'samePositiveRates',
      label: t('fairThresholds.samePositiveRates'),
      hint: t('fairThresholds.samePositiveRatesHint'),
    },
    {
      key: 'sameTruePositiveRates',
      label: t('fairThresholds.sameTruePositiveRates'),
      hint: t('fairThresholds.sameTruePositiveRatesHint'),
    },
    {
      key: 'sameAccuracies',
      label: t('fairThresholds.sameAccuracies'),
      hint: t('fairThresholds.sameAccuraciesHint'),
    },
    {
      key: 'sameFalsePositiveRates',
      label: t('fairThresholds.sameFalsePositiveRates'),
      hint: t('fairThresholds.sameFalsePositiveRatesHint'),
    },
  ]

  // Phones: a dropdown with the chosen option's hint below it instead of six radio rows,
  // so the sliders and figures are not pushed a whole screen down.
  if (isNarrow) {
    const selected = options.find((opt) => opt.key === value)
    return (
      <Box>
        <TextField
          select
          fullWidth
          size="small"
          label={label ?? t('fairThresholds.strategyTitle')}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((opt) => (
            <MenuItem key={opt.key} value={opt.key}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
        {selected?.hint && (
          <Typography
            variant="caption"
            color="text.secondary"
            component="p"
            sx={{ mt: 0.75 }}
            dangerouslySetInnerHTML={{ __html: selected.hint }}
          />
        )}
      </Box>
    )
  }

  return (
    <FormControl component="fieldset">
      <FormLabel component="legend" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
        {label ?? t('fairThresholds.strategyTitle')}
      </FormLabel>
      <RadioGroup
        value={value}
        onChange={(e) => onChange(e.target.value)}
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 0.5 }}
      >
        {options.map((opt) => (
          <FormControlLabel
            key={opt.key}
            value={opt.key}
            control={<Radio size="small" sx={{ mt: -0.5 }} />}
            label={
              <Box>
                <Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
                  {opt.label}
                </Typography>
                {/* Plain-language reading of the strategy: with two groups of the same size
                    (and 100 suitable / 100 unsuitable each) a rate is the same as a count. */}
                {/* Hints come from our own locale files and may carry <i> for emphasis. The two
                    options whose name says it all carry none. */}
                {opt.hint && <Typography
                  variant="caption"
                  color="text.secondary"
                  component="span"
                  dangerouslySetInnerHTML={{ __html: opt.hint }}
                />}
              </Box>
            }
            sx={{ alignItems: 'flex-start', mb: 1 }}
          />
        ))}
      </RadioGroup>
    </FormControl>
  )
}
