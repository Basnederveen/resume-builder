import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Chip, Container, Stack, Typography } from '@mui/material'
import { ArrowForward } from '@mui/icons-material'
import { tokens } from '../../theme'
import ResumeMockup from './ResumeMockup'

export default function Hero() {
  return (
    <Box
      sx={{
        background: tokens.gradientSoft,
        borderBottom: `1px solid ${tokens.border}`,
        overflow: 'hidden',
      }}
    >
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 12 } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.1fr 0.9fr' },
            gap: { xs: 5, md: 6 },
            alignItems: 'center',
          }}
        >
          <Box>
            <Chip
              label="AI-tailored resumes, honestly"
              sx={{ mb: 2.5, bgcolor: 'rgba(79,70,229,0.1)', color: 'primary.dark' }}
            />
            <Typography variant="h1" sx={{ fontSize: { xs: '2.4rem', md: '3.25rem' }, mb: 2.5 }}>
              One career library.{' '}
              <Box component="span" sx={{ color: 'primary.main' }}>Infinite tailored resumes.</Box>
            </Typography>
            <Typography variant="h5" component="p" sx={{ color: 'text.secondary', fontWeight: 400, mb: 4, maxWidth: 520 }}>
              Capture your whole career once. Generate a perfectly tailored resume for every role in
              seconds — with AI that never lies about what you've done.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Button
                component={RouterLink}
                to="/register"
                size="large"
                variant="contained"
                endIcon={<ArrowForward />}
              >
                Get started free
              </Button>
              <Button component={RouterLink} to="/login" size="large" variant="outlined" color="inherit">
                Log in
              </Button>
            </Stack>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
              No credit card required · Export to PDF in one click
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <ResumeMockup />
          </Box>
        </Box>
      </Container>
    </Box>
  )
}
