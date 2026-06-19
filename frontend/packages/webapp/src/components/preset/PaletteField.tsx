import { Box, Stack, Tooltip, Typography } from '@mui/material'
import { COLOR_PALETTES } from '../../lib/styles'

type Palette = (typeof COLOR_PALETTES)[number]

interface Props {
  label: string
  onApply: (palette: Palette) => void
}

/** A row of clickable swatches; clicking one applies its accent/sidebar colors at once. */
export default function PaletteField({ label, onApply }: Props) {
  return (
    <Stack spacing={0.75}>
      <Typography variant="body2">{label}</Typography>
      <Stack direction="row" flexWrap="wrap" gap={1}>
        {COLOR_PALETTES.map((p) => (
          <Tooltip key={p.id} title={p.label}>
            <Box
              role="button" aria-label={p.label} onClick={() => onApply(p)}
              sx={{
                width: 30, height: 30, borderRadius: '50%', cursor: 'pointer',
                border: 2, borderColor: 'divider',
                background: `linear-gradient(135deg, ${p.accent} 0 60%, ${p.sidebarBg} 60% 100%)`,
                transition: 'transform .1s', '&:hover': { transform: 'scale(1.12)' },
              }}
            />
          </Tooltip>
        ))}
      </Stack>
    </Stack>
  )
}
