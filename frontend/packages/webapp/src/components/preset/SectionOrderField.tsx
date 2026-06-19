import { forwardRef } from 'react'
import { IconButton, Stack, Typography } from '@mui/material'
import { DragIndicator, Visibility, VisibilityOff } from '@mui/icons-material'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { SECTION_LABELS, type SectionItem } from '../../lib/styles'

interface Props {
  /** Reorderable sections (drag + hide), in current order. */
  sections: SectionItem[]
  onSectionsChange: (next: SectionItem[]) => void
  /** Hide-only sections (e.g. sidebar skills) — shown below, no drag. */
  toggles: SectionItem[]
  onTogglesChange: (next: SectionItem[]) => void
}

/// Drag to reorder the resume's sections and toggle each one's visibility. Mirrors the dnd-kit
/// pattern used by BulletsForOwner; emits ordered/visible state up to the editor (no API call).
export default function SectionOrderField({ sections, onSectionsChange, toggles, onTogglesChange }: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = sections.findIndex((s) => s.key === active.id)
    const newIndex = sections.findIndex((s) => s.key === over.id)
    onSectionsChange(arrayMove(sections, oldIndex, newIndex))
  }

  const toggleVisible = (list: SectionItem[], key: string, onChange: (n: SectionItem[]) => void) =>
    onChange(list.map((s) => (s.key === key ? { ...s, visible: !s.visible } : s)))

  return (
    <Stack spacing={0.5}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={sections.map((s) => s.key)} strategy={verticalListSortingStrategy}>
          {sections.map((s) => (
            <SortableRow
              key={s.key} item={s}
              onToggle={() => toggleVisible(sections, s.key, onSectionsChange)}
            />
          ))}
        </SortableContext>
      </DndContext>
      {toggles.map((s) => (
        <Row
          key={s.key} item={s} draggable={false}
          onToggle={() => toggleVisible(toggles, s.key, onTogglesChange)}
        />
      ))}
    </Stack>
  )
}

function SortableRow({ item, onToggle }: { item: SectionItem; onToggle: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.key })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }
  return <Row ref={setNodeRef} style={style} item={item} draggable onToggle={onToggle} dragProps={{ ...attributes, ...listeners }} />
}

interface RowProps {
  item: SectionItem
  draggable: boolean
  onToggle: () => void
  dragProps?: Record<string, unknown>
  style?: React.CSSProperties
}

const Row = forwardRef<HTMLDivElement, RowProps>(
  ({ item, draggable, onToggle, dragProps, style }, ref) => (
    <Stack
      ref={ref} style={style} direction="row" alignItems="center" spacing={0.5}
      sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, px: 0.5, py: 0.25, opacity: item.visible ? 1 : 0.55 }}
    >
      <IconButton size="small" disabled={!draggable} sx={{ cursor: draggable ? 'grab' : 'default' }} {...dragProps}>
        <DragIndicator fontSize="small" color={draggable ? 'action' : 'disabled'} />
      </IconButton>
      <Typography variant="body2" sx={{ flex: 1 }}>{SECTION_LABELS[item.key]}</Typography>
      <IconButton size="small" onClick={onToggle} title={item.visible ? 'Hide section' : 'Show section'}>
        {item.visible ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
      </IconButton>
    </Stack>
  ),
)
Row.displayName = 'Row'
