import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, List, ListItem, ListItemText, MenuItem, Stack, TextField, Typography,
} from '@mui/material'
import { Add, Delete, Edit } from '@mui/icons-material'
import { blocksApi } from '../lib/library'
import type { ContentBlock } from '../lib/types'

const BLOCK_TYPES = ['Bullet', 'Summary', 'Paragraph', 'Achievement']

export default function BulletsSection() {
  const qc = useQueryClient()
  const blocksQ = useQuery({ queryKey: ['blocks'], queryFn: () => blocksApi.list() as Promise<ContentBlock[]> })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ContentBlock | null>(null)
  const [type, setType] = useState('Bullet')
  const [text, setText] = useState('')

  const invalidate = () => qc.invalidateQueries({ queryKey: ['blocks'] })
  const save = useMutation({
    mutationFn: () => {
      const input = { type, text, tagIds: null }
      return editing ? blocksApi.update(editing.id, input) : blocksApi.create(input)
    },
    onSuccess: () => { invalidate(); setOpen(false) },
  })
  const remove = useMutation({ mutationFn: (id: string) => blocksApi.remove(id), onSuccess: invalidate })

  function openCreate() { setEditing(null); setType('Bullet'); setText(''); setOpen(true) }
  function openEdit(b: ContentBlock) { setEditing(b); setType(b.type); setText(b.text); setOpen(true) }

  const blocks = blocksQ.data ?? []

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Box>
            <Typography variant="h6">Bullet pool</Typography>
            <Typography variant="caption" color="text.secondary">
              Every bullet lives here. Attach them to experiences/projects from those tabs — one bullet can be reused in many.
            </Typography>
          </Box>
          <Button startIcon={<Add />} variant="contained" size="small" onClick={openCreate}>Add</Button>
        </Stack>

        {blocksQ.isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : blocks.length === 0 ? (
          <Typography color="text.secondary">Nothing yet.</Typography>
        ) : (
          <List dense>
            {blocks.map((b) => (
              <ListItem key={b.id} secondaryAction={
                <>
                  <IconButton edge="end" onClick={() => openEdit(b)}><Edit fontSize="small" /></IconButton>
                  <IconButton edge="end" onClick={() => remove.mutate(b.id)}><Delete fontSize="small" /></IconButton>
                </>
              }>
                <ListItemText primary={b.text} secondary={b.type} />
              </ListItem>
            ))}
          </List>
        )}
      </CardContent>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editing ? 'Edit block' : 'Add block'}</DialogTitle>
        <DialogContent>
          <Box display="grid" gridTemplateColumns="1fr" gap={2} mt={1}>
            <TextField select label="Type" value={type} onChange={(e) => setType(e.target.value)}>
              {BLOCK_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </TextField>
            <TextField label="Text" value={text} onChange={(e) => setText(e.target.value)} multiline minRows={2} required />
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
