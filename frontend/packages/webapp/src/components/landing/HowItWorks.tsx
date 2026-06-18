import { Box, Container, Stack, Typography } from '@mui/material'
import { tokens } from '../../theme'

const steps = [
  {
    n: 1,
    title: 'Build your library',
    body: 'Add your experience, projects, education and skills. Write each bullet once, as well as you can.',
  },
  {
    n: 2,
    title: 'Generate a tailored variant',
    body: 'Create a variant for a target role. Toggle what belongs, and let AI sharpen the wording to fit.',
  },
  {
    n: 3,
    title: 'Export a polished PDF',
    body: 'Choose a template and download a clean, recruiter-ready PDF — formatted exactly as previewed.',
  },
]

export default function HowItWorks() {
  return (
    <Box id="how" sx={{ py: { xs: 7, md: 11 }, bgcolor: 'background.paper', borderBlock: `1px solid ${tokens.border}` }}>
      <Container maxWidth="lg">
        <Stack spacing={1.5} alignItems="center" textAlign="center" mb={{ xs: 5, md: 7 }}>
          <Typography variant="h2">From career history to hired in three steps</Typography>
        </Stack>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: { xs: 4, md: 5 },
          }}
        >
          {steps.map((s) => (
            <Stack key={s.n} spacing={1.5}>
              <Box
                sx={{
                  width: 48, height: 48, borderRadius: '50%',
                  display: 'grid', placeItems: 'center',
                  background: tokens.gradient, color: '#fff',
                  fontWeight: 800, fontSize: 20, boxShadow: tokens.shadowMd,
                }}
              >
                {s.n}
              </Box>
              <Typography variant="h5">{s.title}</Typography>
              <Typography variant="body1" color="text.secondary">{s.body}</Typography>
            </Stack>
          ))}
        </Box>
      </Container>
    </Box>
  )
}
