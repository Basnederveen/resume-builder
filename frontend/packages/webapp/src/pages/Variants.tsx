import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardActionArea, CardContent, Dialog, DialogActions, DialogContent,
  DialogTitle, IconButton, Stack, TextField, Typography,
} from '@mui/material'
import { Add, Delete } from '@mui/icons-material'
import { variantsApi } from '../lib/variants'

export default function Variants() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data = [], isLoading } = useQuery({ queryKey: ['variants'], queryFn: variantsApi.list })
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [role, setRole] = useState('')

  const create = useMutation({
    mutationFn: () => variantsApi.create({ name, targetRole: role }),
    onSuccess: (v) => {
      qc.invalidateQueries({ queryKey: ['variants'] })
      setOpen(false); setName(''); setRole('')
      navigate(`/variants/${v.id}`)
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => variantsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['variants'] }),
  })

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight={700}>Resume Variants</Typography>
        <Button startIcon={<Add />} variant="contained" onClick={() => setOpen(true)}>New variant</Button>
      </Stack>

      {isLoading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : data.length === 0 ? (
        <Typography color="text.secondary">
          No variants yet. Create one — it starts as a full copy of your library that you tailor down.
        </Typography>
      ) : (
        <Box display="grid" gridTemplateColumns="repeat(auto-fill, minmax(260px, 1fr))" gap={2}>
          {data.map((v) => (
            <Card key={v.id} variant="outlined">
              <CardActionArea onClick={() => navigate(`/variants/${v.id}`)}>
                <CardContent>
                  <Typography variant="h6" noWrap>{v.name}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {v.targetRole || 'No target role'}
                  </Typography>
                </CardContent>
              </CardActionArea>
              <Stack direction="row" justifyContent="flex-end" px={1} pb={1}>
                <IconButton size="small" onClick={() => remove.mutate(v.id)}><Delete fontSize="small" /></IconButton>
              </Stack>
            </Card>
          ))}
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>New variant</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} autoFocus required />
            <TextField label="Target role (optional)" value={role} onChange={(e) => setRole(e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={!name || create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? 'Creating…' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
