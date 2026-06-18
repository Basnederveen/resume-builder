import { Box, Typography } from '@mui/material'
import { tokens } from '../theme'

interface Props {
  /** Render the mark on a dark/gradient background. */
  onDark?: boolean
  size?: number
}

/** Brand wordmark: a gradient glyph tile + "ResumeBuilder". */
export default function Logo({ onDark = false, size = 28 }: Props) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: 2,
          background: tokens.gradient,
          color: '#fff',
          display: 'grid',
          placeItems: 'center',
          fontWeight: 800,
          fontSize: size * 0.5,
          boxShadow: tokens.shadowSm,
          flexShrink: 0,
        }}
      >
        R
      </Box>
      <Typography
        variant="h6"
        fontWeight={800}
        sx={{ letterSpacing: '-0.01em', color: onDark ? '#fff' : 'text.primary' }}
      >
        ResumeBuilder
      </Typography>
    </Box>
  )
}
