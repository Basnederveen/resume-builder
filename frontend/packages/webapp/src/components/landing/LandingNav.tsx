import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  AppBar, Box, Button, Container, IconButton, Stack, Toolbar, Drawer, List, ListItemButton, ListItemText,
} from '@mui/material'
import { Menu as MenuIcon } from '@mui/icons-material'
import Logo from '../Logo'
import { useAuth } from '../../auth/authStore'

const links = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how' },
  { label: 'FAQ', href: '#faq' },
]

export default function LandingNav() {
  const [open, setOpen] = useState(false)
  const user = useAuth((s) => s.user)

  return (
    <AppBar position="sticky" sx={{ bgcolor: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(8px)' }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2 }}>
          <Box component={RouterLink} to="/" sx={{ textDecoration: 'none' }}>
            <Logo />
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', md: 'flex' }, mr: 1 }}>
            {links.map((l) => (
              <Button key={l.href} href={l.href} color="inherit" sx={{ color: 'text.secondary' }}>
                {l.label}
              </Button>
            ))}
          </Stack>
          <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', sm: 'flex' } }}>
            {user ? (
              <Button component={RouterLink} to="/dashboard" variant="contained">
                Go to dashboard
              </Button>
            ) : (
              <>
                <Button component={RouterLink} to="/login" color="inherit">
                  Log in
                </Button>
                <Button component={RouterLink} to="/register" variant="contained">
                  Get started
                </Button>
              </>
            )}
          </Stack>
          <IconButton sx={{ display: { xs: 'inline-flex', sm: 'none' } }} onClick={() => setOpen(true)}>
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </Container>

      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 240 }} role="presentation" onClick={() => setOpen(false)}>
          <List>
            {links.map((l) => (
              <ListItemButton key={l.href} component="a" href={l.href}>
                <ListItemText primary={l.label} />
              </ListItemButton>
            ))}
            {user ? (
              <ListItemButton component={RouterLink} to="/dashboard">
                <ListItemText primary="Go to dashboard" primaryTypographyProps={{ fontWeight: 700, color: 'primary' }} />
              </ListItemButton>
            ) : (
              <>
                <ListItemButton component={RouterLink} to="/login">
                  <ListItemText primary="Log in" />
                </ListItemButton>
                <ListItemButton component={RouterLink} to="/register">
                  <ListItemText primary="Get started" primaryTypographyProps={{ fontWeight: 700, color: 'primary' }} />
                </ListItemButton>
              </>
            )}
          </List>
        </Box>
      </Drawer>
    </AppBar>
  )
}
