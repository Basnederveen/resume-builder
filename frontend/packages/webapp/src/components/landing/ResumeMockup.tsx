import { Box, Paper, Stack } from '@mui/material'
import { tokens } from '../../theme'

const Line = ({ w = '100%', dark = false }: { w?: string | number; dark?: boolean }) => (
  <Box sx={{ height: 8, borderRadius: 4, width: w, bgcolor: dark ? 'grey.400' : 'grey.200' }} />
)

/** A decorative, CSS-only mockup of a tailored resume — no external assets. */
export default function ResumeMockup() {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3.5 },
        borderRadius: 3,
        boxShadow: tokens.shadowLg,
        bgcolor: '#fff',
        maxWidth: 420,
        width: '100%',
      }}
    >
      {/* header band */}
      <Box sx={{ height: 56, borderRadius: 2, background: tokens.gradient, mb: 2.5, display: 'flex', alignItems: 'center', px: 2 }}>
        <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.85)', mr: 1.5 }} />
        <Stack spacing={0.75} flexGrow={1}>
          <Box sx={{ height: 9, width: '55%', borderRadius: 4, bgcolor: 'rgba(255,255,255,0.9)' }} />
          <Box sx={{ height: 7, width: '35%', borderRadius: 4, bgcolor: 'rgba(255,255,255,0.6)' }} />
        </Stack>
      </Box>

      <Stack spacing={1.25} mb={2.5}>
        <Line w="40%" dark />
        <Line w="92%" />
        <Line w="85%" />
        <Line w="70%" />
      </Stack>
      <Stack spacing={1.25} mb={2.5}>
        <Line w="35%" dark />
        <Line w="88%" />
        <Line w="78%" />
      </Stack>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {['React', 'TypeScript', '.NET', 'SQL', 'Azure'].map((s) => (
          <Box
            key={s}
            sx={{
              px: 1.25, py: 0.5, borderRadius: 5, fontSize: 11, fontWeight: 600,
              color: 'primary.dark', bgcolor: 'rgba(79,70,229,0.1)',
            }}
          >
            {s}
          </Box>
        ))}
      </Stack>
    </Paper>
  )
}
