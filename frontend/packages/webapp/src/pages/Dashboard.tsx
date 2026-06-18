import { Link as RouterLink } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Box, Button, Card, CardActionArea, CardContent, Chip, Stack, Typography,
} from '@mui/material'
import { LibraryBooks, Description, ArrowForward } from '@mui/icons-material'
import { api } from '../lib/api'
import { variantsApi } from '../lib/variants'
import { useAuth } from '../auth/authStore'
import PageHeader from '../components/PageHeader'

interface PingResponse {
  message: string
  service: string
}

const actions = [
  {
    to: '/library',
    icon: LibraryBooks,
    title: 'Career Library',
    body: 'Your single source of truth — experience, projects, skills and more.',
  },
  {
    to: '/variants',
    icon: Description,
    title: 'Resume Variants',
    body: 'Tailor a resume for each role and export a polished PDF.',
  },
]

export default function Dashboard() {
  const user = useAuth((s) => s.user)
  const ping = useQuery({ queryKey: ['ping'], queryFn: () => api.get<PingResponse>('/api/v1/ping') })
  const variants = useQuery({ queryKey: ['variants'], queryFn: variantsApi.list })

  const firstName = (user?.fullName || '').trim().split(/\s+/)[0]

  return (
    <Box>
      <PageHeader
        title={firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        subtitle="Pick up where you left off, or start a new tailored resume."
        actions={
          <Button component={RouterLink} to="/variants" variant="contained" endIcon={<ArrowForward />}>
            New variant
          </Button>
        }
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 3,
          mb: 3,
        }}
      >
        {actions.map((a) => (
          <Card key={a.to}>
            <CardActionArea component={RouterLink} to={a.to} sx={{ height: '100%' }}>
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} alignItems="center" mb={1.5}>
                  <Box
                    sx={{
                      width: 44, height: 44, borderRadius: 2, display: 'grid', placeItems: 'center',
                      color: 'primary.main', bgcolor: 'rgba(79,70,229,0.1)',
                    }}
                  >
                    <a.icon />
                  </Box>
                  <Typography variant="h5">{a.title}</Typography>
                  {a.to === '/variants' && variants.data && (
                    <Chip size="small" label={`${variants.data.length}`} />
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary">{a.body}</Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>

      <Stack direction="row" spacing={1} alignItems="center">
        <Chip
          size="small"
          color={ping.isError ? 'error' : ping.data ? 'success' : 'default'}
          label={ping.isError ? 'API offline' : ping.data ? 'API connected' : 'Checking…'}
        />
        {ping.data && <Typography variant="caption" color="text.secondary">{ping.data.service}</Typography>}
      </Stack>
    </Box>
  )
}
