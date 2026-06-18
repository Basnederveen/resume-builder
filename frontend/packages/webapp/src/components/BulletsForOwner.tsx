import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Box, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { DragIndicator, LinkOff } from '@mui/icons-material'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { blocksApi, linksApi } from '../lib/library'
import type { BlockLink, ContentBlock } from '../lib/types'

/// Manage the bullets attached to one experience/project: author new, reuse existing from the pool,
/// edit shared text, detach, and drag to reorder. A bullet can be linked to many owners.
export default function BulletsForOwner({ ownerType, ownerId }: { ownerType: string; ownerId: string }) {
  const qc = useQueryClient()
  const linksQ = useQuery({ queryKey: ['links', ownerType, ownerId], queryFn: () => linksApi.list(ownerType, ownerId) })
  const poolQ = useQuery({ queryKey: ['blocks'], queryFn: () => blocksApi.list() as Promise<ContentBlock[]> })

  const [draft, setDraft] = useState('')
  const [attachId, setAttachId] = useState('')
  const [order, setOrder] = useState<BlockLink[]>([])

  useEffect(() => { if (linksQ.data) setOrder(linksQ.data) }, [linksQ.data])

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
  const reorder = useMutation({ mutationFn: (ids: string[]) => linksApi.reorder(ids) })

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = order.findIndex((l) => l.id === active.id)
    const newIndex = order.findIndex((l) => l.id === over.id)
    const next = arrayMove(order, oldIndex, newIndex)
    setOrder(next)
    reorder.mutate(next.map((l) => l.id))
  }

  const linkedBlockIds = new Set(order.map((l) => l.blockId))
  const available = (poolQ.data ?? []).filter((b) => b.type === 'Bullet' && !linkedBlockIds.has(b.id))

  return (
    <Box>
      <Typography variant="overline" color="text.secondary">Bullets (drag to reorder)</Typography>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order.map((l) => l.id)} strategy={verticalListSortingStrategy}>
          <Stack spacing={1} mb={1.5}>
            {order.map((l) => (
              <SortableBullet
                key={l.id} link={l}
                onEdit={(text) => text !== l.text && editText.mutate({ blockId: l.blockId, text })}
                onDetach={() => detach.mutate(l.id)}
              />
            ))}
          </Stack>
        </SortableContext>
      </DndContext>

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

function SortableBullet({ link, onEdit, onDetach }:
  { link: BlockLink; onEdit: (text: string) => void; onDetach: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: link.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }
  return (
    <Stack ref={setNodeRef} style={style} direction="row" spacing={0.5} alignItems="center">
      <IconButton size="small" sx={{ cursor: 'grab' }} {...attributes} {...listeners}>
        <DragIndicator fontSize="small" />
      </IconButton>
      <TextField size="small" fullWidth defaultValue={link.text} key={link.text} onBlur={(e) => onEdit(e.target.value)} />
      <IconButton size="small" title="Detach (keeps it in the pool)" onClick={onDetach}>
        <LinkOff fontSize="small" />
      </IconButton>
    </Stack>
  )
}
