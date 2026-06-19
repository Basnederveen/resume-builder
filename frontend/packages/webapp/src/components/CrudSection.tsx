import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, List, ListItem, ListItemText, MenuItem, Stack, TextField, Typography,
} from '@mui/material'
import { Add, Delete, Edit } from '@mui/icons-material'
import type { Crud } from '../lib/library'
import type { SocialLink } from '../lib/types'
import SocialLinksField from './SocialLinksField'

export type FieldType = 'text' | 'multiline' | 'date' | 'select' | 'sociallinks'

export interface FieldDef {
  name: string
  label: string
  type?: FieldType
  required?: boolean
  options?: { value: string; label: string }[]
  fullWidth?: boolean
}

interface Props<T> {
  title: string
  queryKey: string
  api: Crud<T, Record<string, unknown>>
  fields: FieldDef[]
  primary: (item: T) => string
  secondary?: (item: T) => string
  // Build the form's initial values from an item being edited.
  toForm?: (item: T) => Record<string, unknown>
}

export default function CrudSection<T extends { id: string }>(props: Props<T>) {
  const { title, queryKey, api, fields, primary, secondary, toForm } = props
  const qc = useQueryClient()
  const { data = [], isLoading } = useQuery({ queryKey: [queryKey], queryFn: api.list })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<T | null>(null)
  const [form, setForm] = useState<Record<string, unknown>>({})

  const invalidate = () => qc.invalidateQueries({ queryKey: [queryKey] })
  const saveMutation = useMutation({
    mutationFn: (vars: { id?: string; input: Record<string, unknown> }) =>
      vars.id ? api.update(vars.id, vars.input) : api.create(vars.input),
    onSuccess: () => { invalidate(); closeDialog() },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.remove(id),
    onSuccess: invalidate,
  })

  function openCreate() {
    setEditing(null)
    setForm({})
    setOpen(true)
  }
  function openEdit(item: T) {
    setEditing(item)
    setForm(toForm ? toForm(item) : (item as unknown as Record<string, unknown>))
    setOpen(true)
  }
  function closeDialog() {
    setOpen(false)
    setEditing(null)
  }
  function submit(e: React.FormEvent) {
    e.preventDefault()
    const input: Record<string, unknown> = {}
    for (const f of fields) {
      const v = form[f.name]
      input[f.name] = v === '' || v === undefined ? null : v
    }
    saveMutation.mutate({ id: editing?.id, input })
  }

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Typography variant="h6">{title}</Typography>
          <Button startIcon={<Add />} variant="contained" size="small" onClick={openCreate}>
            Add
          </Button>
        </Stack>

        {isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : data.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography color="text.secondary" gutterBottom>Nothing here yet.</Typography>
            <Button startIcon={<Add />} variant="outlined" size="small" onClick={openCreate}>
              Add {title.toLowerCase()}
            </Button>
          </Box>
        ) : (
          <List dense>
            {data.map((item) => (
              <ListItem
                key={item.id}
                secondaryAction={
                  <>
                    <IconButton edge="end" onClick={() => openEdit(item)}><Edit fontSize="small" /></IconButton>
                    <IconButton edge="end" onClick={() => deleteMutation.mutate(item.id)}><Delete fontSize="small" /></IconButton>
                  </>
                }
              >
                <ListItemText primary={primary(item)} secondary={secondary?.(item)} />
              </ListItem>
            ))}
          </List>
        )}
      </CardContent>

      <Dialog open={open} onClose={closeDialog} fullWidth maxWidth="sm">
        <form onSubmit={submit}>
          <DialogTitle>{editing ? `Edit ${title}` : `Add ${title}`}</DialogTitle>
          <DialogContent>
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} mt={1}>
              {fields.map((f) => f.type === 'sociallinks' ? (
                <Box key={f.name} sx={{ gridColumn: '1 / -1' }}>
                  <SocialLinksField
                    label={f.label}
                    value={(form[f.name] as SocialLink[]) ?? []}
                    onChange={(next) => setForm((s) => ({ ...s, [f.name]: next }))}
                  />
                </Box>
              ) : (
                <TextField
                  key={f.name}
                  label={f.label}
                  required={f.required}
                  select={f.type === 'select'}
                  type={f.type === 'date' ? 'date' : 'text'}
                  multiline={f.type === 'multiline'}
                  minRows={f.type === 'multiline' ? 2 : undefined}
                  InputLabelProps={f.type === 'date' ? { shrink: true } : undefined}
                  value={(form[f.name] as string) ?? ''}
                  onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
                  sx={{ gridColumn: f.fullWidth || f.type === 'multiline' ? '1 / -1' : undefined }}
                >
                  {f.options?.map((o) => (
                    <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                  ))}
                </TextField>
              ))}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeDialog}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Card>
  )
}
