import { Box, Container, Stack, Typography } from '@mui/material'
import { CheckCircle } from '@mui/icons-material'
import { tokens } from '../../theme'

interface Row {
  eyebrow: string
  title: string
  body: string
  points: string[]
  flip?: boolean
  visual: React.ReactNode
}

const ToggleVisual = () => (
  <Stack spacing={1.5} sx={{ p: 3 }}>
    {[
      { t: 'Led migration to .NET 8 across 6 services', on: true },
      { t: 'Mentored 3 junior engineers', on: true },
      { t: 'Organised the team offsite', on: false },
      { t: 'Cut p95 latency by 40%', on: true },
    ].map((i) => (
      <Stack key={i.t} direction="row" spacing={1.5} alignItems="center">
        <Box
          sx={{
            width: 34, height: 20, borderRadius: 10, flexShrink: 0, position: 'relative',
            bgcolor: i.on ? 'primary.main' : 'grey.300', transition: 'background-color .2s',
          }}
        >
          <Box sx={{ position: 'absolute', top: 2, left: i.on ? 16 : 2, width: 16, height: 16, borderRadius: '50%', bgcolor: '#fff' }} />
        </Box>
        <Typography variant="body2" sx={{ opacity: i.on ? 1 : 0.5 }}>{i.t}</Typography>
      </Stack>
    ))}
  </Stack>
)

const TemplateVisual = () => (
  <Stack direction="row" spacing={2} sx={{ p: 3 }} justifyContent="center">
    {[tokens.gradient, '#0f172a', '#0ea5e9'].map((c, idx) => (
      <Box
        key={idx}
        sx={{
          width: 90, height: 120, borderRadius: 2, boxShadow: tokens.shadowMd, bgcolor: '#fff',
          overflow: 'hidden', border: `1px solid ${tokens.border}`,
        }}
      >
        <Box sx={{ height: 28, background: c }} />
        <Stack spacing={0.75} sx={{ p: 1 }}>
          {[ '80%', '60%', '90%', '70%', '50%' ].map((w, i) => (
            <Box key={i} sx={{ height: 5, width: w, borderRadius: 3, bgcolor: 'grey.200' }} />
          ))}
        </Stack>
      </Box>
    ))}
  </Stack>
)

const rows: Row[] = [
  {
    eyebrow: 'Tailor with precision',
    title: 'Include, hide, and rephrase per role',
    body: 'Each variant starts as a full copy of your library. Toggle items in or out and override any line for the specific job — your master library stays untouched.',
    points: ['Per-variant overrides', 'Master stays the source of truth', 'AI suggests sharper wording'],
    visual: <ToggleVisual />,
  },
  {
    eyebrow: 'Look the part',
    title: 'Clean templates, instant PDF',
    body: 'Switch between professionally designed templates and export a PDF that matches the on-screen preview exactly — no formatting surprises.',
    points: ['Multiple templates', 'WYSIWYG PDF export', 'Recruiter-friendly layouts'],
    flip: true,
    visual: <TemplateVisual />,
  },
]

export default function FeatureShowcase() {
  return (
    <Box sx={{ py: { xs: 6, md: 10 } }}>
      <Container maxWidth="lg">
        <Stack spacing={{ xs: 7, md: 12 }}>
          {rows.map((r) => (
            <Box
              key={r.title}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: { xs: 4, md: 8 },
                alignItems: 'center',
              }}
            >
              <Box sx={{ order: { md: r.flip ? 2 : 1 } }}>
                <Typography variant="overline" color="primary" fontWeight={700}>{r.eyebrow}</Typography>
                <Typography variant="h3" sx={{ mb: 2, mt: 0.5 }}>{r.title}</Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2.5 }}>{r.body}</Typography>
                <Stack spacing={1.25}>
                  {r.points.map((p) => (
                    <Stack key={p} direction="row" spacing={1.25} alignItems="center">
                      <CheckCircle sx={{ color: 'primary.main', fontSize: 20 }} />
                      <Typography variant="body1">{p}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
              <Box
                sx={{
                  order: { md: r.flip ? 1 : 2 },
                  borderRadius: 3, background: tokens.gradientSoft,
                  border: `1px solid ${tokens.border}`, minHeight: 220,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {r.visual}
              </Box>
            </Box>
          ))}
        </Stack>
      </Container>
    </Box>
  )
}
