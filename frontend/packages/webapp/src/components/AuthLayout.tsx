import { Link as RouterLink } from 'react-router-dom'
import { Box, Card, CardContent, Stack, Typography } from '@mui/material'
import { CheckCircle } from '@mui/icons-material'
import { tokens } from '../theme'
import Logo from './Logo'

const highlights = [
  'One career library, infinite tailored resumes',
  'AI that reframes — never fabricates',
  'Clean templates with one-click PDF export',
]

interface Props {
  title: string
  children: React.ReactNode
}

/** Split-screen shell for the login / register forms. */
export default function AuthLayout({ title, children }: Props) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      {/* Branded panel */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: '#fff',
          background: tokens.gradient,
        }}
      >
        <Box component={RouterLink} to="/" sx={{ textDecoration: 'none' }}>
          <Logo onDark />
        </Box>
        <Box>
          <Typography variant="h3" sx={{ color: '#fff', mb: 3 }}>
            Build once. Tailor for every role.
          </Typography>
          <Stack spacing={1.5}>
            {highlights.map((h) => (
              <Stack key={h} direction="row" spacing={1.5} alignItems="center">
                <CheckCircle sx={{ color: 'rgba(255,255,255,0.9)' }} />
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.92)' }}>{h}</Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>© 2026 ResumeBuilder</Typography>
      </Box>

      {/* Form panel */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 3, md: 6 }, bgcolor: 'background.default' }}>
        <Card sx={{ width: '100%', maxWidth: 420 }}>
          <CardContent sx={{ p: { xs: 3, md: 4 } }}>
            <Box sx={{ display: { md: 'none' }, mb: 2 }}>
              <Box component={RouterLink} to="/" sx={{ textDecoration: 'none' }}>
                <Logo />
              </Box>
            </Box>
            <Typography variant="h4" gutterBottom>{title}</Typography>
            {children}
          </CardContent>
        </Card>
      </Box>
    </Box>
  )
}
