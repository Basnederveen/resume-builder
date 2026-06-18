import { Box, InputBase, Stack, Typography } from '@mui/material'

interface Props {
  label: string
  value: string
  onChange: (hex: string) => void
}

/** A label + native color swatch + hex text input. No external dependency. */
export default function ColorField({ label, value, onChange }: Props) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
      <Typography variant="body2">{label}</Typography>
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, px: 1, py: 0.5 }}
      >
        <Box
          component="input"
          type="color"
          value={value}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          sx={{
            width: 28, height: 28, p: 0, border: 'none', background: 'none', cursor: 'pointer',
            '&::-webkit-color-swatch-wrapper': { p: 0 },
            '&::-webkit-color-swatch': { border: 'none', borderRadius: 4 },
          }}
        />
        <InputBase
          value={value}
          onChange={(e) => onChange(e.target.value)}
          sx={{ width: 84, fontSize: 13, fontFamily: 'monospace' }}
          inputProps={{ 'aria-label': label }}
        />
      </Stack>
    </Stack>
  )
}
