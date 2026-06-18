import { useState } from 'react'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import { Button, Link, Stack, TextField, Typography, Alert } from '@mui/material'
import { useAuth } from '../auth/authStore'
import { ApiError } from '../lib/api'
import AuthLayout from '../components/AuthLayout'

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
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Welcome back">
      <form onSubmit={submit}>
        <Stack spacing={2} mt={1}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Email" type="email" name="email" autoComplete="username"
            value={email} required fullWidth onChange={(e) => setEmail(e.target.value)} autoFocus />
          <TextField label="Password" type="password" name="password" autoComplete="current-password"
            value={password} required fullWidth onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
          <Typography variant="body2" color="text.secondary">
            No account?{' '}
            <Link component={RouterLink} to="/register">Create one</Link>
          </Typography>
        </Stack>
      </form>
    </AuthLayout>
  )
}
