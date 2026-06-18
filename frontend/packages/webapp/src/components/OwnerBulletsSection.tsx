import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, Card, CardContent, Dialog,
  DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, TextField, Typography,
} from '@mui/material'
import { Add, Delete, Edit, ExpandMore, LinkOff } from '@mui/icons-material'
import { blocksApi, linksApi, type Crud } from '../lib/library'
import type { BlockLink, ContentBlock } from '../lib/types'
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

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<T | null>(null)
  const [form, setForm] = useState<Record<string, unknown>>({})

  const invalidate = () => qc.invalidateQueries({ queryKey: [queryKey] })
  const saveOwner = useMutation({
    mutationFn: (vars: { id?: string; input: Record<string, unknown> }) =>
      vars.id ? api.update(vars.id, vars.input) : api.create(vars.input),
    onSuccess: () => { invalidate(); setOpen(false) },
  })
  const deleteOwner = useMutation({ mutationFn: (id: string) => api.remove(id), onSuccess: invalidate })

  function openCreate() { setEditing(null); setForm({}); setOpen(true) }
  function openEdit(item: T) { setEditing(item); setForm(item as unknown as Record<string, unknown>); setOpen(true) }
  function submit(e: React.FormEvent) {
    e.preventDefault()
    const input: Record<string, unknown> = {}
    for (const f of fields) { const v = form[f.name]; input[f.name] = v === '' || v === undefined ? null : v }
    saveOwner.mutate({ id: editing?.id, input })
  }

  const owners = ownersQ.data ?? []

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
              <BulletsForOwner ownerType={ownerType} ownerId={item.id} />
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

function BulletsForOwner({ ownerType, ownerId }: { ownerType: string; ownerId: string }) {
  const qc = useQueryClient()
  const linksQ = useQuery({ queryKey: ['links', ownerType, ownerId], queryFn: () => linksApi.list(ownerType, ownerId) })
  const poolQ = useQuery({ queryKey: ['blocks'], queryFn: () => blocksApi.list() as Promise<ContentBlock[]> })

  const [draft, setDraft] = useState('')
  const [attachId, setAttachId] = useState('')

  // Editing block text changes it everywhere it's reused, so refresh all link lists + the pool.
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['links'] })
    qc.invalidateQueries({ queryKey: ['blocks'] })
  }

  const author = useMutation({
    mutationFn: (text: string) => linksApi.author(ownerType, ownerId, text),
    onSuccess: () => { refresh(); setDraft('') },
  })
  const attach = useMutation({
    mutationFn: (blockId: string) => linksApi.attach(ownerType, ownerId, blockId),
    onSuccess: () => { refresh(); setAttachId('') },
  })
  const detach = useMutation({ mutationFn: (id: string) => linksApi.detach(id), onSuccess: refresh })
  const editText = useMutation({
    mutationFn: (vars: { blockId: string; text: string }) =>
      blocksApi.update(vars.blockId, { type: 'Bullet', text: vars.text, tagIds: null }),
    onSuccess: refresh,
  })

  const links = linksQ.data ?? []
  const linkedBlockIds = new Set(links.map((l) => l.blockId))
  const available = (poolQ.data ?? []).filter((b) => b.type === 'Bullet' && !linkedBlockIds.has(b.id))

  return (
    <Box>
      <Typography variant="overline" color="text.secondary">Bullets</Typography>
      <Stack spacing={1} mb={1.5}>
        {links.map((l: BlockLink) => (
          <Stack key={l.id} direction="row" spacing={1} alignItems="center">
            <TextField
              size="small" fullWidth defaultValue={l.text}
              onBlur={(e) => e.target.value !== l.text && editText.mutate({ blockId: l.blockId, text: e.target.value })}
            />
            <IconButton size="small" title="Detach (keeps it in the pool)" onClick={() => detach.mutate(l.id)}>
              <LinkOff fontSize="small" />
            </IconButton>
          </Stack>
        ))}
      </Stack>

      <Stack direction="row" spacing={1} mb={1}>
        <TextField
          size="small" fullWidth placeholder="Write a new bullet…" value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) author.mutate(draft.trim()) }}
        />
        <Button variant="outlined" disabled={!draft.trim()} onClick={() => author.mutate(draft.trim())}>Add</Button>
      </Stack>

      {available.length > 0 && (
        <Stack direction="row" spacing={1}>
          <TextField
            size="small" select fullWidth label="Reuse an existing bullet"
            value={attachId} onChange={(e) => setAttachId(e.target.value)}
          >
            {available.map((b) => (
              <MenuItem key={b.id} value={b.id}>{b.text.length > 70 ? b.text.slice(0, 67) + '…' : b.text}</MenuItem>
            ))}
          </TextField>
          <Button variant="outlined" disabled={!attachId} onClick={() => attach.mutate(attachId)}>Attach</Button>
        </Stack>
      )}
    </Box>
  )
}
