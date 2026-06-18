import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardActionArea, CardContent, Dialog, DialogActions, DialogContent,
  DialogTitle, IconButton, Stack, TextField, Typography,
} from '@mui/material'
import { Add, Delete, Description } from '@mui/icons-material'
import { variantsApi } from '../lib/variants'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'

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
      <PageHeader
        title="Resume Variants"
        subtitle="Each variant is a tailored copy of your library for a specific role."
        actions={
          <Button startIcon={<Add />} variant="contained" onClick={() => setOpen(true)}>New variant</Button>
        }
      />

      {isLoading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : data.length === 0 ? (
        <Card>
          <EmptyState
            icon={Description}
            title="No variants yet"
            description="Create your first variant — it starts as a full copy of your library that you tailor down for a role."
            action={
              <Button startIcon={<Add />} variant="contained" onClick={() => setOpen(true)}>
                New variant
              </Button>
            }
          />
        </Card>
      ) : (
        <Box display="grid" gridTemplateColumns="repeat(auto-fill, minmax(260px, 1fr))" gap={2.5}>
          {data.map((v) => (
            <Card
              key={v.id}
              sx={{ display: 'flex', flexDirection: 'column', transition: 'box-shadow .2s, transform .2s', '&:hover': { boxShadow: 6, transform: 'translateY(-2px)' } }}
            >
              <CardActionArea onClick={() => navigate(`/variants/${v.id}`)} sx={{ flexGrow: 1 }}>
                <CardContent>
                  <Typography variant="h6" noWrap gutterBottom>{v.name}</Typography>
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
