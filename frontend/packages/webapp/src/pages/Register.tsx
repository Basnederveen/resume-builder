import { useState } from 'react'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import { Button, Link, Stack, TextField, Typography, Alert } from '@mui/material'
import { useAuth } from '../auth/authStore'
import { ApiError } from '../lib/api'
import AuthLayout from '../components/AuthLayout'

export default function Register() {
  const navigate = useNavigate()
  const register = useAuth((s) => s.register)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await register(email, password, fullName)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Create your account">
      <form onSubmit={submit}>
        <Stack spacing={2} mt={1}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Full name" name="name" autoComplete="name" value={fullName} required fullWidth
            onChange={(e) => setFullName(e.target.value)} autoFocus />
          <TextField label="Email" type="email" name="email" autoComplete="username" value={email} required fullWidth
            onChange={(e) => setEmail(e.target.value)} />
          <TextField label="Password" type="password" name="password" autoComplete="new-password"
            value={password} required fullWidth onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </Button>
          <Typography variant="body2" color="text.secondary">
            Already have an account?{' '}
            <Link component={RouterLink} to="/login">Sign in</Link>
          </Typography>
        </Stack>
      </form>
    </AuthLayout>
  )
}
