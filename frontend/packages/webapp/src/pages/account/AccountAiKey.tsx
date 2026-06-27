import { useState } from 'react'
import {
  Alert, Box, Button, Card, CardContent, Chip, Link, Stack, TextField, Typography,
} from '@mui/material'
import { accountApi } from '../../lib/account'
import { useAuth } from '../../auth/authStore'

type Banner = { kind: 'success' | 'error'; text: string } | null

export default function AccountAiKey() {
  const { user, refreshMe } = useAuth()
  const hasKey = user?.ai?.hasKey ?? false

  const [apiKey, setApiKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [banner, setBanner] = useState<Banner>(null)

  async function save() {
    setBusy(true)
    setBanner(null)
    try {
      await accountApi.setAiKey(apiKey.trim())
      setApiKey('')
      await refreshMe()
      setBanner({ kind: 'success', text: 'API key saved. AI features are now enabled.' })
    } catch (e: unknown) {
      setBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Could not save the API key.' })
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setBanner(null)
    try {
      await accountApi.clearAiKey()
      await refreshMe()
      setBanner({ kind: 'success', text: 'API key removed.' })
    } catch (e: unknown) {
      setBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Could not remove the API key.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 520 }}>
      <Card variant="outlined">
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
            <Typography variant="h6" fontWeight={700}>Anthropic API key</Typography>
            <Chip
              size="small"
              color={hasKey ? 'success' : 'default'}
              variant={hasKey ? 'filled' : 'outlined'}
              label={hasKey ? 'Set' : 'Not set'}
            />
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            AI features (tailoring, chat and build-from-job) use your own Anthropic API key. It is stored
            encrypted and only used to make your requests. Create a key at{' '}
            <Link href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">
              console.anthropic.com
            </Link>
            .
          </Typography>

          {banner && (
            <Alert severity={banner.kind} sx={{ mb: 2 }} onClose={() => setBanner(null)}>
              {banner.text}
            </Alert>
          )}

          <Stack spacing={2}>
            <TextField
              label={hasKey ? 'Replace API key' : 'API key'}
              placeholder="sk-ant-..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              type="password"
              autoComplete="off"
              fullWidth
            />
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                onClick={save}
                disabled={busy || !apiKey.trim().startsWith('sk-ant-')}
              >
                {hasKey ? 'Replace key' : 'Save key'}
              </Button>
              {hasKey && (
                <Button variant="outlined" color="error" onClick={remove} disabled={busy}>
                  Remove key
                </Button>
              )}
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
