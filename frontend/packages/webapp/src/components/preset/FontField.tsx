import { MenuItem, Stack, TextField, Typography } from '@mui/material'

interface Option {
  id: string
  label: string
  stack: string
}

interface Props {
  label: string
  value: string
  options: readonly Option[]
  onChange: (stack: string) => void
}

/** Label + a select of font stacks. Each option previews itself in its own family. */
export default function FontField({ label, value, options, onChange }: Props) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
      <Typography variant="body2">{label}</Typography>
      <TextField
        select
        size="small"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        sx={{ minWidth: 180 }}
      >
        {options.map((o) => (
          <MenuItem key={o.id} value={o.stack} sx={{ fontFamily: o.stack }}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    </Stack>
  )
}
