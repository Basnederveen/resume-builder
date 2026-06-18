import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, List, ListItem, ListItemText, MenuItem, Stack, TextField, Typography,
} from '@mui/material'
import { Add, Delete, Edit } from '@mui/icons-material'
import { blocksApi, experiencesApi, projectsApi } from '../lib/library'
import type { ContentBlock, Experience, Project } from '../lib/types'

const BLOCK_TYPES = ['Bullet', 'Summary', 'Paragraph', 'Achievement']

interface OwnerOption { key: string; label: string; ownerType: string; ownerId: string | null }

export default function BulletsSection() {
  const qc = useQueryClient()
  const blocksQ = useQuery({ queryKey: ['blocks'], queryFn: () => blocksApi.list() as Promise<ContentBlock[]> })
  const expQ = useQuery({ queryKey: ['experiences'], queryFn: () => experiencesApi.list() as Promise<Experience[]> })
  const projQ = useQuery({ queryKey: ['projects'], queryFn: () => projectsApi.list() as Promise<Project[]> })

  const owners = useMemo<OwnerOption[]>(() => [
    { key: 'Standalone', label: 'Standalone (summary / reusable)', ownerType: 'Standalone', ownerId: null },
    ...(expQ.data ?? []).map((e) => ({
      key: `Experience:${e.id}`, label: `Experience — ${e.role} · ${e.company}`, ownerType: 'Experience', ownerId: e.id,
    })),
    ...(projQ.data ?? []).map((p) => ({
      key: `Project:${p.id}`, label: `Project — ${p.name}`, ownerType: 'Project', ownerId: p.id,
    })),
  ], [expQ.data, projQ.data])

  const ownerLabel = (b: ContentBlock) =>
    owners.find((o) => o.ownerType === b.ownerType && (o.ownerId ?? null) === (b.ownerId ?? null))?.label ?? b.ownerType

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ContentBlock | null>(null)
  const [type, setType] = useState('Bullet')
  const [text, setText] = useState('')
  const [ownerKey, setOwnerKey] = useState('Standalone')

  const invalidate = () => qc.invalidateQueries({ queryKey: ['blocks'] })
  const save = useMutation({
    mutationFn: () => {
      const owner = owners.find((o) => o.key === ownerKey) ?? owners[0]
      const input = { type, text, ownerType: owner.ownerType, ownerId: owner.ownerId, tagIds: null }
      return editing ? blocksApi.update(editing.id, input) : blocksApi.create(input)
    },
    onSuccess: () => { invalidate(); setOpen(false) },
  })
  const remove = useMutation({ mutationFn: (id: string) => blocksApi.remove(id), onSuccess: invalidate })

  function openCreate() {
    setEditing(null); setType('Bullet'); setText(''); setOwnerKey('Standalone'); setOpen(true)
  }
  function openEdit(b: ContentBlock) {
    setEditing(b); setType(b.type); setText(b.text)
    setOwnerKey(b.ownerType === 'Standalone' ? 'Standalone' : `${b.ownerType}:${b.ownerId}`)
    setOpen(true)
  }

  const blocks = blocksQ.data ?? []

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Typography variant="h6">Bullets & summaries</Typography>
          <Button startIcon={<Add />} variant="contained" size="small" onClick={openCreate}>Add</Button>
        </Stack>

        {blocksQ.isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : blocks.length === 0 ? (
          <Typography color="text.secondary">Nothing yet. Click “Add”.</Typography>
        ) : (
          <List dense>
            {blocks.map((b) => (
              <ListItem key={b.id} secondaryAction={
                <>
                  <IconButton edge="end" onClick={() => openEdit(b)}><Edit fontSize="small" /></IconButton>
                  <IconButton edge="end" onClick={() => remove.mutate(b.id)}><Delete fontSize="small" /></IconButton>
                </>
              }>
                <ListItemText primary={b.text} secondary={`${b.type}  ·  ${ownerLabel(b)}`} />
              </ListItem>
            ))}
          </List>
        )}
      </CardContent>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editing ? 'Edit bullet' : 'Add bullet'}</DialogTitle>
        <DialogContent>
          <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} mt={1}>
            <TextField select label="Type" value={type} onChange={(e) => setType(e.target.value)}>
              {BLOCK_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </TextField>
            <TextField select label="Attach to" value={ownerKey} onChange={(e) => setOwnerKey(e.target.value)}>
              {owners.map((o) => <MenuItem key={o.key} value={o.key}>{o.label}</MenuItem>)}
            </TextField>
            <TextField label="Text" value={text} onChange={(e) => setText(e.target.value)}
              multiline minRows={2} required sx={{ gridColumn: '1 / -1' }} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={!text || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}
