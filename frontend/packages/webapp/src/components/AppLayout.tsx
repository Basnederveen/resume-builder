import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom'
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from '@mui/material'
import { useAuth } from '../auth/authStore'

const navItems = [
  { label: 'Dashboard', to: '/' },
  { label: 'Career Library', to: '/library' },
  { label: 'Resume Variants', to: '/variants' },
  { label: 'Billing', to: '/billing' },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="static" elevation={0} color="primary">
        <Toolbar>
          <Typography variant="h6" fontWeight={700} sx={{ mr: 4 }}>
            ResumeBuilder
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexGrow: 1 }}>
            {navItems.map((item) => (
              <Button
                key={item.to}
                component={RouterLink}
                to={item.to}
                color="inherit"
                sx={{ fontWeight: location.pathname === item.to ? 700 : 400 }}
              >
                {item.label}
              </Button>
            ))}
          </Stack>
          {user && (
            <Stack direction="row" spacing={2} alignItems="center">
              <Typography variant="body2">{user.fullName || user.email}</Typography>
              <Button color="inherit" variant="outlined" onClick={logout}>
                Log out
              </Button>
            </Stack>
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Outlet />
      </Container>
    </Box>
  )
}
