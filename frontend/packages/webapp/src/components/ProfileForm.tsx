import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Box, Button, Card, CardContent, Stack, TextField, Typography, Snackbar } from '@mui/material'
import { api, ApiError } from '../lib/api'
import type { Profile } from '../lib/types'

const empty: Profile = { fullName: '' }

async function loadProfile(): Promise<Profile> {
  try {
    return await api.get<Profile>('/api/v1/profile')
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return empty
    throw e
  }
}

const fields: { name: keyof Profile; label: string; wide?: boolean }[] = [
  { name: 'fullName', label: 'Full name' },
  { name: 'headline', label: 'Headline', wide: true },
  { name: 'email', label: 'Email' },
  { name: 'phone', label: 'Phone' },
  { name: 'location', label: 'Location' },
  { name: 'website', label: 'Website' },
  { name: 'linkedInUrl', label: 'LinkedIn URL', wide: true },
  { name: 'photoUrl', label: 'Photo URL', wide: true },
]

export default function ProfileForm() {
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['profile'], queryFn: loadProfile })
  const [form, setForm] = useState<Profile>(empty)
  const [saved, setSaved] = useState(false)

  useEffect(() => { if (data) setForm(data) }, [data])

  const save = useMutation({
    mutationFn: (p: Profile) => api.put<Profile>('/api/v1/profile', p),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profile'] }); setSaved(true) },
  })

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" gutterBottom>Profile</Typography>
        <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} mt={1}>
          {fields.map((f) => (
            <TextField
              key={f.name}
              label={f.label}
              required={f.name === 'fullName'}
              value={(form[f.name] as string) ?? ''}
              onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
              sx={{ gridColumn: f.wide ? '1 / -1' : undefined }}
            />
          ))}
        </Box>
        <Stack direction="row" justifyContent="flex-end" mt={2}>
          <Button variant="contained" disabled={save.isPending} onClick={() => save.mutate(form)}>
            {save.isPending ? 'Saving…' : 'Save profile'}
          </Button>
        </Stack>
      </CardContent>
      <Snackbar open={saved} autoHideDuration={2000} onClose={() => setSaved(false)} message="Profile saved" />
    </Card>
  )
}
