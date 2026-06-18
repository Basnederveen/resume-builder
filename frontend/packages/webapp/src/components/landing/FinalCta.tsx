import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Container, Stack, Typography } from '@mui/material'
import { ArrowForward } from '@mui/icons-material'
import { tokens } from '../../theme'

export default function FinalCta() {
  return (
    <Box sx={{ py: { xs: 7, md: 11 } }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            background: tokens.gradient,
            borderRadius: 4,
            px: { xs: 4, md: 8 },
            py: { xs: 6, md: 8 },
            textAlign: 'center',
            color: '#fff',
            boxShadow: tokens.shadowLg,
          }}
        >
          <Typography variant="h2" sx={{ color: '#fff', mb: 2 }}>
            Build your first tailored resume today
          </Typography>
          <Typography variant="h6" component="p" sx={{ fontWeight: 400, opacity: 0.9, mb: 4, maxWidth: 560, mx: 'auto' }}>
            One library. Every application covered. AI that never lies about you.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
            <Button
              component={RouterLink}
              to="/register"
              size="large"
              endIcon={<ArrowForward />}
              sx={{ bgcolor: '#fff', color: 'primary.dark', '&:hover': { bgcolor: 'grey.100' } }}
            >
              Get started free
            </Button>
            <Button
              component={RouterLink}
              to="/login"
              size="large"
              variant="outlined"
              sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.6)', '&:hover': { borderColor: '#fff' } }}
            >
              Log in
            </Button>
          </Stack>
        </Box>
      </Container>
    </Box>
  )
}
