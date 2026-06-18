import { createTheme } from '@mui/material'

// Admin theme — red accent + dark AppBar to clearly distinguish the operator panel from the user app.
export const adminTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#DC2626', light: '#EF4444', dark: '#B91C1C' },
    secondary: { main: '#3B82F6', light: '#60A5FA', dark: '#2563EB' },
    success: { main: '#10B981' },
    error: { main: '#EF4444' },
    background: { default: '#F3F4F6', paper: '#FFFFFF' },
    text: { primary: '#0F172A', secondary: '#64748B' },
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 600 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { fontWeight: 600, textTransform: 'none' },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiAppBar: { styleOverrides: { root: { backgroundColor: '#0F172A' } } },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8, padding: '8px 16px' },
        contained: { boxShadow: 'none', '&:hover': { boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)' } },
      },
    },
    MuiCard: { styleOverrides: { root: { boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)', borderRadius: 12 } } },
  },
})
