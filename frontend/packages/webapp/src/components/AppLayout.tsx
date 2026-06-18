import { useState } from 'react'
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AppBar, Avatar, Box, Button, Container, Divider, IconButton, ListItemIcon, Menu, MenuItem,
  Stack, Toolbar, Typography,
} from '@mui/material'
import { Logout } from '@mui/icons-material'
import { useAuth } from '../auth/authStore'
import Logo from './Logo'

const navItems = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Career Library', to: '/library' },
  { label: 'Resume Variants', to: '/variants' },
  { label: 'Templates', to: '/templates' },
  { label: 'Billing', to: '/billing' },
]

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState<null | HTMLElement>(null)

  const isActive = (to: string) =>
    to === '/dashboard' ? location.pathname === to : location.pathname.startsWith(to)

  const handleLogout = () => {
    setAnchor(null)
    logout()
    navigate('/')
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky">
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 2 }}>
            <Box component={RouterLink} to="/dashboard" sx={{ textDecoration: 'none' }}>
              <Logo />
            </Box>
            <Stack direction="row" spacing={0.5} sx={{ flexGrow: 1, ml: 2, display: { xs: 'none', md: 'flex' } }}>
              {navItems.map((item) => {
                const active = isActive(item.to)
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    sx={{
                      color: active ? 'primary.main' : 'text.secondary',
                      fontWeight: active ? 700 : 500,
                      bgcolor: active ? 'rgba(79,70,229,0.1)' : 'transparent',
                      '&:hover': { bgcolor: active ? 'rgba(79,70,229,0.16)' : 'action.hover' },
                    }}
                  >
                    {item.label}
                  </Button>
                )
              })}
            </Stack>
            <Box sx={{ flexGrow: 1, display: { md: 'none' } }} />
            {user && (
              <>
                <IconButton onClick={(e) => setAnchor(e.currentTarget)} size="small">
                  <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: 15, fontWeight: 700 }}>
                    {initials(user.fullName || user.email)}
                  </Avatar>
                </IconButton>
                <Menu
                  anchorEl={anchor}
                  open={!!anchor}
                  onClose={() => setAnchor(null)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                >
                  <Box sx={{ px: 2, py: 1 }}>
                    <Typography variant="body2" fontWeight={700}>{user.fullName || 'Account'}</Typography>
                    <Typography variant="caption" color="text.secondary">{user.email}</Typography>
                  </Box>
                  <Divider />
                  {navItems.map((item) => (
                    <MenuItem
                      key={item.to}
                      component={RouterLink}
                      to={item.to}
                      onClick={() => setAnchor(null)}
                      sx={{ display: { md: 'none' } }}
                    >
                      {item.label}
                    </MenuItem>
                  ))}
                  <MenuItem onClick={handleLogout}>
                    <ListItemIcon><Logout fontSize="small" /></ListItemIcon>
                    Log out
                  </MenuItem>
                </Menu>
              </>
            )}
          </Toolbar>
        </Container>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Outlet />
      </Container>
    </Box>
  )
}
