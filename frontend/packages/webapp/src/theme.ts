import { createTheme } from '@mui/material/styles'

// Mirrors the teal accent used in the existing CV design.
export const theme = createTheme({
  palette: {
    primary: { main: '#2f7d8c', dark: '#1d4d57' },
    background: { default: '#f4f6f8' },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
  },
  shape: { borderRadius: 8 },
})
