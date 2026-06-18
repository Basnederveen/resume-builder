import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material'
import {
  LibraryBooks, AutoAwesome, PictureAsPdf, VerifiedUser,
} from '@mui/icons-material'
import type { SvgIconComponent } from '@mui/icons-material'

interface Feature {
  icon: SvgIconComponent
  title: string
  body: string
}

const features: Feature[] = [
  {
    icon: LibraryBooks,
    title: 'One career library',
    body: 'Record every role, project, skill and achievement once. It becomes the single source of truth for every resume you build.',
  },
  {
    icon: AutoAwesome,
    title: 'AI-tailored variants',
    body: 'Spin up a variant per job. Toggle what to include and let AI rephrase bullets to match the role — without inventing anything.',
  },
  {
    icon: PictureAsPdf,
    title: 'Templates & instant PDF',
    body: 'Pick a clean template and export a pixel-perfect PDF in one click, rendered exactly as it appears on screen.',
  },
  {
    icon: VerifiedUser,
    title: 'Truthful by design',
    body: 'The AI only ever reframes facts already in your library. No fabricated titles, dates, or accomplishments — ever.',
  },
]

export default function FeatureGrid() {
  return (
    <Box id="features" sx={{ py: { xs: 7, md: 11 } }}>
      <Container maxWidth="lg">
        <Stack spacing={1.5} alignItems="center" textAlign="center" mb={{ xs: 5, md: 7 }}>
          <Typography variant="h2">Everything you need to apply smarter</Typography>
          <Typography variant="h6" component="p" sx={{ color: 'text.secondary', fontWeight: 400, maxWidth: 640 }}>
            Stop maintaining a dozen near-duplicate resume files. Build once, tailor endlessly.
          </Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' },
            gap: 3,
          }}
        >
          {features.map((f) => (
            <Card key={f.title} sx={{ height: '100%' }}>
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    width: 44, height: 44, borderRadius: 2, mb: 2,
                    display: 'grid', placeItems: 'center',
                    color: 'primary.main', bgcolor: 'rgba(79,70,229,0.1)',
                  }}
                >
                  <f.icon />
                </Box>
                <Typography variant="h6" gutterBottom>{f.title}</Typography>
                <Typography variant="body2" color="text.secondary">{f.body}</Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      </Container>
    </Box>
  )
}
