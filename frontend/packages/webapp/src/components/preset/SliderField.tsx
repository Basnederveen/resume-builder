import { Slider, Stack, Typography } from '@mui/material'

interface Props {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (value: number) => void
}

/** Label + value readout + MUI slider. Used for sidebar width. */
export default function SliderField({ label, value, min, max, step = 1, unit = '', onChange }: Props) {
  return (
    <Stack spacing={0.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="body2">{label}</Typography>
        <Typography variant="body2" color="text.secondary">{value}{unit}</Typography>
      </Stack>
      <Slider
        size="small" value={value} min={min} max={max} step={step}
        onChange={(_, v) => onChange(Array.isArray(v) ? v[0] : v)}
      />
    </Stack>
  )
}
