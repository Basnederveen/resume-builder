import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Admin SPA runs on its own port and proxies /api + /health to the ASP.NET Core API (port 5080),
// so the browser only talks to one origin and CORS is a non-issue in development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174, // distinct from the user webapp (5173)
    proxy: {
      '/api': 'http://localhost:5080',
      '/health': 'http://localhost:5080',
    },
  },
  build: {
    // Separate output so the admin app can be deployed independently of the webapp.
    outDir: 'dist',
    emptyOutDir: true,
  },
})
