import { createTheme } from '@mui/material/styles'

// Design tokens — reused across the app and the marketing landing page.
export const tokens = {
  // Brand gradient (indigo → violet) used for hero, CTAs, and accent panels.
  gradient: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
  gradientSoft: 'linear-gradient(135deg, #eef2ff 0%, #f5f3ff 100%)',
  // Soft, layered shadows — gentler than MUI's default elevation set.
  shadowSm: '0 1px 2px rgba(15, 23, 42, 0.06), 0 1px 1px rgba(15, 23, 42, 0.04)',
  shadowMd: '0 4px 16px rgba(15, 23, 42, 0.08)',
  shadowLg: '0 16px 40px rgba(15, 23, 42, 0.12)',
  border: '#e2e8f0', // slate-200
}

export const theme = createTheme({
  palette: {
    primary: { main: '#4f46e5', dark: '#4338ca', light: '#6366f1', contrastText: '#ffffff' },
    secondary: { main: '#f59e0b', dark: '#d97706', contrastText: '#1f2937' },
    background: { default: '#f8fafc', paper: '#ffffff' },
    text: { primary: '#0f172a', secondary: '#475569' },
    divider: tokens.border,
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    h1: { fontWeight: 800, fontSize: '3.25rem', lineHeight: 1.1, letterSpacing: '-0.02em' },
    h2: { fontWeight: 800, fontSize: '2.25rem', lineHeight: 1.15, letterSpacing: '-0.02em' },
    h3: { fontWeight: 700, fontSize: '1.75rem', lineHeight: 1.2, letterSpacing: '-0.01em' },
    h4: { fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.25, letterSpacing: '-0.01em' },
    h5: { fontWeight: 700, fontSize: '1.25rem', lineHeight: 1.3 },
    h6: { fontWeight: 700, fontSize: '1.05rem', lineHeight: 1.35 },
    subtitle1: { lineHeight: 1.6 },
    body1: { lineHeight: 1.6 },
    body2: { lineHeight: 1.6 },
    button: { fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { textTransform: 'none', borderRadius: 10, paddingInline: 18, paddingBlock: 8 },
        sizeLarge: { paddingInline: 28, paddingBlock: 12, fontSize: '1rem' },
        containedPrimary: { boxShadow: tokens.shadowSm },
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: { borderColor: tokens.border, boxShadow: tokens.shadowSm },
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: { borderColor: tokens.border },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          color: '#0f172a',
          borderBottom: `1px solid ${tokens.border}`,
          boxShadow: 'none',
        },
      },
    },
    MuiTextField: {
      defaultProps: { size: 'small' },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600 } },
    },
  },
})
