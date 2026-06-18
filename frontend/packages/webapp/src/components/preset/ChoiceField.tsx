import { Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'

interface Option {
  id: string
  label: string
}

interface Props {
  label: string
  value: string
  options: readonly Option[]
  onChange: (id: string) => void
}

/** Label + a segmented control. Used for density and text size. */
export default function ChoiceField({ label, value, options, onChange }: Props) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
      <Typography variant="body2">{label}</Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={value}
        onChange={(_, v) => v && onChange(v)}
      >
        {options.map((o) => (
          <ToggleButton key={o.id} value={o.id} sx={{ textTransform: 'none', px: 1.5 }}>
            {o.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Stack>
  )
}
