import { Link as RouterLink } from 'react-router-dom'
import { Box, Container, Link, Stack, Typography } from '@mui/material'
import { tokens } from '../../theme'
import Logo from '../Logo'

export default function LandingFooter() {
  return (
    <Box component="footer" sx={{ borderTop: `1px solid ${tokens.border}`, py: 5, bgcolor: 'background.paper' }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
        >
          <Logo />
          <Stack direction="row" spacing={3} sx={{ color: 'text.secondary' }}>
            <Link href="#features" color="inherit" underline="hover">Features</Link>
            <Link href="#how" color="inherit" underline="hover">How it works</Link>
            <Link href="#faq" color="inherit" underline="hover">FAQ</Link>
            <Link component={RouterLink} to="/login" color="inherit" underline="hover">Log in</Link>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            © 2026 ResumeBuilder
          </Typography>
        </Stack>
      </Container>
    </Box>
  )
}
