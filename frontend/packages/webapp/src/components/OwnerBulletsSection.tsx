import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, Card, CardContent, Dialog,
  DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, TextField, Typography,
} from '@mui/material'
import { Add, Delete, Edit, ExpandMore } from '@mui/icons-material'
import type { Crud } from '../lib/library'
import { blocksApi } from '../lib/library'
import type { ContentBlock } from '../lib/types'
import type { FieldDef } from './CrudSection'

interface Props<T> {
  title: string
  ownerType: 'Experience' | 'Project'
  queryKey: string
  api: Crud<T, Record<string, unknown>>
  fields: FieldDef[]
  primary: (item: T) => string
  secondary?: (item: T) => string
}

export default function OwnerBulletsSection<T extends { id: string }>(props: Props<T>) {
  const { title, ownerType, queryKey, api, fields, primary, secondary } = props
  const qc = useQueryClient()
  const ownersQ = useQuery({ queryKey: [queryKey], queryFn: api.list })
  const blocksQ = useQuery({ queryKey: ['blocks'], queryFn: () => blocksApi.list() as Promise<ContentBlock[]> })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<T | null>(null)
  const [form, setForm] = useState<Record<string, unknown>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({}) // ownerId -> new bullet text

  const invalidate = () => qc.invalidateQueries({ queryKey: [queryKey] })
  const invalidateBlocks = () => qc.invalidateQueries({ queryKey: ['blocks'] })

  const saveOwner = useMutation({
    mutationFn: (vars: { id?: string; input: Record<string, unknown> }) =>
      vars.id ? api.update(vars.id, vars.input) : api.create(vars.input),
    onSuccess: () => { invalidate(); setOpen(false) },
  })
  const deleteOwner = useMutation({ mutationFn: (id: string) => api.remove(id), onSuccess: invalidate })

  const addBullet = useMutation({
    mutationFn: (vars: { ownerId: string; text: string }) =>
      blocksApi.create({ type: 'Bullet', text: vars.text, ownerType, ownerId: vars.ownerId, tagIds: null }),
    onSuccess: invalidateBlocks,
  })
  const updateBullet = useMutation({
    mutationFn: (vars: { id: string; text: string; ownerId: string }) =>
      blocksApi.update(vars.id, { type: 'Bullet', text: vars.text, ownerType, ownerId: vars.ownerId, tagIds: null }),
    onSuccess: invalidateBlocks,
  })
  const deleteBullet = useMutation({ mutationFn: (id: string) => blocksApi.remove(id), onSuccess: invalidateBlocks })

  function openCreate() { setEditing(null); setForm({}); setOpen(true) }
  function openEdit(item: T) { setEditing(item); setForm(item as unknown as Record<string, unknown>); setOpen(true) }
  function submit(e: React.FormEvent) {
    e.preventDefault()
    const input: Record<string, unknown> = {}
    for (const f of fields) { const v = form[f.name]; input[f.name] = v === '' || v === undefined ? null : v }
    saveOwner.mutate({ id: editing?.id, input })
  }

  const owners = ownersQ.data ?? []
  const bulletsFor = (ownerId: string) =>
    (blocksQ.data ?? []).filter((b) => b.ownerType === ownerType && b.ownerId === ownerId && b.type === 'Bullet')

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Typography variant="h6">{title}</Typography>
          <Button startIcon={<Add />} variant="contained" size="small" onClick={openCreate}>Add</Button>
        </Stack>

        {ownersQ.isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : owners.length === 0 ? (
          <Typography color="text.secondary">Nothing yet. Click “Add”.</Typography>
        ) : owners.map((item) => (
          <Accordion key={item.id} disableGutters>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Box sx={{ flexGrow: 1 }}>
                <Typography>{primary(item)}</Typography>
                {secondary && <Typography variant="caption" color="text.secondary">{secondary(item)}</Typography>}
              </Box>
              <IconButton size="small" component="span" onClick={(e) => { e.stopPropagation(); openEdit(item) }}>
                <Edit fontSize="small" />
              </IconButton>
              <IconButton size="small" component="span" onClick={(e) => { e.stopPropagation(); deleteOwner.mutate(item.id) }}>
                <Delete fontSize="small" />
              </IconButton>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="overline" color="text.secondary">Bullets</Typography>
              <Stack spacing={1} mb={1}>
                {bulletsFor(item.id).map((b) => (
                  <Stack key={b.id} direction="row" spacing={1} alignItems="center">
                    <TextField
                      size="small" fullWidth defaultValue={b.text}
                      onBlur={(e) => e.target.value !== b.text &&
                        updateBullet.mutate({ id: b.id, text: e.target.value, ownerId: item.id })}
                    />
                    <IconButton size="small" onClick={() => deleteBullet.mutate(b.id)}><Delete fontSize="small" /></IconButton>
                  </Stack>
                ))}
              </Stack>
              <Stack direction="row" spacing={1}>
                <TextField
                  size="small" fullWidth placeholder="Add a bullet…"
                  value={drafts[item.id] ?? ''}
                  onChange={(e) => setDrafts((d) => ({ ...d, [item.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (drafts[item.id] ?? '').trim()) {
                      addBullet.mutate({ ownerId: item.id, text: drafts[item.id].trim() })
                      setDrafts((d) => ({ ...d, [item.id]: '' }))
                    }
                  }}
                />
                <Button variant="outlined" disabled={!(drafts[item.id] ?? '').trim()}
                  onClick={() => {
                    addBullet.mutate({ ownerId: item.id, text: drafts[item.id].trim() })
                    setDrafts((d) => ({ ...d, [item.id]: '' }))
                  }}>Add</Button>
              </Stack>
            </AccordionDetails>
          </Accordion>
        ))}
      </CardContent>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={submit}>
          <DialogTitle>{editing ? `Edit ${title}` : `Add ${title}`}</DialogTitle>
          <DialogContent>
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} mt={1}>
              {fields.map((f) => (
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
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saveOwner.isPending}>Save</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Card>
  )
}
