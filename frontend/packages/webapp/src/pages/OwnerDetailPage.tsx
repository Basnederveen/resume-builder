import { useEffect, useState } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardContent, Divider, IconButton, MenuItem, Snackbar, Stack, TextField, Typography,
} from '@mui/material'
import { ArrowBack, Delete } from '@mui/icons-material'
import { ownerConfigs } from '../lib/ownerConfig'
import BulletsForOwner from '../components/BulletsForOwner'

export default function OwnerDetailPage() {
  const { type = '', id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const config = ownerConfigs[type]

  const itemQ = useQuery({
    queryKey: [config?.key, id],
    queryFn: () => config.api.get(id),
    enabled: !!config,
  })

  const [form, setForm] = useState<Record<string, unknown>>({})
  const [saved, setSaved] = useState(false)
  useEffect(() => { if (itemQ.data) setForm(itemQ.data) }, [itemQ.data])

  const save = useMutation({
    mutationFn: () => {
      const input: Record<string, unknown> = {}
      for (const f of config.fields) {
        const v = form[f.name]
        input[f.name] = v === '' || v === undefined ? null : v
      }
      return config.api.update(id, input)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [config.key] })
      qc.invalidateQueries({ queryKey: [config.key, id] })
      setSaved(true)
    },
  })
  const remove = useMutation({
    mutationFn: () => config.api.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: [config.key] }); navigate('/library') },
  })

  if (!config) return <Navigate to="/library" replace />
  if (itemQ.isLoading) return <Typography color="text.secondary">Loading…</Typography>

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" mb={2}>
        <IconButton onClick={() => navigate('/library')}><ArrowBack /></IconButton>
        <Typography variant="h5" sx={{ flexGrow: 1 }}>{config.primary(form)}</Typography>
        <Button color="error" startIcon={<Delete />} onClick={() => remove.mutate()}>Delete</Button>
      </Stack>

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
            {config.fields.map((f) => (
              <TextField
                key={f.name} label={f.label} required={f.required}
                select={f.type === 'select'} type={f.type === 'date' ? 'date' : 'text'}
                multiline={f.type === 'multiline'} minRows={f.type === 'multiline' ? 2 : undefined}
                InputLabelProps={f.type === 'date' ? { shrink: true } : undefined}
                value={(form[f.name] as string) ?? ''}
                onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
                sx={{ gridColumn: f.fullWidth || f.type === 'multiline' ? '1 / -1' : undefined }}
              >
                {f.options?.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
              </TextField>
            ))}
          </Box>
          <Stack direction="row" justifyContent="flex-end" mt={2}>
            <Button variant="contained" disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {config.ownerType && (
        <Card variant="outlined">
          <CardContent>
            <Divider sx={{ mb: 1 }} />
            <BulletsForOwner ownerType={config.ownerType} ownerId={id} />
          </CardContent>
        </Card>
      )}

      <Snackbar open={saved} autoHideDuration={2000} onClose={() => setSaved(false)} message="Saved" />
    </Box>
  )
}
