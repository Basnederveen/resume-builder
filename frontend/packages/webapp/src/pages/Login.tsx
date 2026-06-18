import { useState } from 'react'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import { Box, Button, Card, CardContent, Link, Stack, TextField, Typography, Alert } from '@mui/material'
import { useAuth } from '../auth/authStore'
import { ApiError } from '../lib/api'

export default function Login() {
  const navigate = useNavigate()
  const login = useAuth((s) => s.login)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
      <Card variant="outlined" sx={{ width: 380 }}>
        <CardContent>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            Sign in
          </Typography>
          <form onSubmit={submit}>
            <Stack spacing={2} mt={1}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField label="Email" type="email" name="email" autoComplete="username"
                value={email} required onChange={(e) => setEmail(e.target.value)} autoFocus />
              <TextField label="Password" type="password" name="password" autoComplete="current-password"
                value={password} required onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit" variant="contained" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </Button>
              <Typography variant="body2" color="text.secondary">
                No account?{' '}
                <Link component={RouterLink} to="/register">Create one</Link>
              </Typography>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  )
}
