import { useState } from 'react'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import { Box, Button, Card, CardContent, Link, Stack, TextField, Typography, Alert } from '@mui/material'
import { useAuth } from '../auth/authStore'
import { ApiError } from '../lib/api'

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
      navigate('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
      <Card variant="outlined" sx={{ width: 380 }}>
        <CardContent>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            Create account
          </Typography>
          <form onSubmit={submit}>
            <Stack spacing={2} mt={1}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField label="Full name" name="name" autoComplete="name" value={fullName} required
                onChange={(e) => setFullName(e.target.value)} autoFocus />
              <TextField label="Email" type="email" name="email" autoComplete="username" value={email} required
                onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Password" type="password" name="password" autoComplete="new-password"
                value={password} required onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit" variant="contained" disabled={busy}>
                {busy ? 'Creating…' : 'Create account'}
              </Button>
              <Typography variant="body2" color="text.secondary">
                Already have an account?{' '}
                <Link component={RouterLink} to="/login">Sign in</Link>
              </Typography>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  )
}
