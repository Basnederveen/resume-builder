import { useEffect } from 'react'
import {
  DndContext, PointerSensor, useDraggable, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core'
import type { CustomBlock } from '../../lib/variants'
import { mmToPx, PAGE_H_MM, PX_PER_MM } from './constants'
import type { BlockEditor } from './useBlockEditor'

interface Props {
  editor: BlockEditor
  /** Current fit scale of the sheet, used to convert client-px drag deltas back to mm. */
  scale: number
  /** Logical-px height of the document (for drawing page-boundary guides). */
  docHeight: number
}

// 8 resize handles: each names which edges it moves (hx/hy ∈ {-1,0,1}, not both 0).
const HANDLES: { hx: -1 | 0 | 1; hy: -1 | 0 | 1; cursor: string }[] = [
  { hx: -1, hy: -1, cursor: 'nwse-resize' }, { hx: 0, hy: -1, cursor: 'ns-resize' }, { hx: 1, hy: -1, cursor: 'nesw-resize' },
  { hx: -1, hy: 0, cursor: 'ew-resize' }, { hx: 1, hy: 0, cursor: 'ew-resize' },
  { hx: -1, hy: 1, cursor: 'nesw-resize' }, { hx: 0, hy: 1, cursor: 'ns-resize' }, { hx: 1, hy: 1, cursor: 'nwse-resize' },
]

export default function BlocksOverlay({ editor, scale, docHeight }: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  // Delete key removes the selected block.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.key === 'Delete' || e.key === 'Backspace') && editor.selectedId) {
        const el = document.activeElement
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return
        e.preventDefault()
        editor.remove(editor.selectedId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editor])

  function onDragEnd(e: DragEndEvent) {
    const id = String(e.active.id)
    const block = editor.blocks.find((b) => b.id === id)
    if (!block) return
    const dxMm = e.delta.x / (scale * PX_PER_MM)
    const dyMm = e.delta.y / (scale * PX_PER_MM)
    editor.update(id, { x: block.x + dxMm, y: block.y + dyMm })
  }

  const pageLines: number[] = []
  for (let y = PAGE_H_MM; mmToPx(y) < docHeight; y += PAGE_H_MM) pageLines.push(mmToPx(y))

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <div
        style={{ position: 'absolute', inset: 0 }}
        onPointerDown={(e) => { if (e.target === e.currentTarget) editor.select(null) }}
      >
        {pageLines.map((top, i) => (
          <div
            key={i}
            style={{
              position: 'absolute', left: 0, right: 0, top,
              borderTop: '1px dashed rgba(99,102,241,0.5)', pointerEvents: 'none',
            }}
          />
        ))}
        {editor.blocks.map((b) => (
          <Handle key={b.id} block={b} editor={editor} scale={scale} selected={b.id === editor.selectedId} />
        ))}
      </div>
    </DndContext>
  )
}

function Handle({ block, editor, scale, selected }:
  { block: CustomBlock; editor: BlockEditor; scale: number; selected: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: block.id })

  // dnd-kit transform is in client px; divide by scale to express it in the overlay's logical px.
  const tx = transform ? transform.x / scale : 0
  const ty = transform ? transform.y / scale : 0

  function startResize(e: React.PointerEvent, hx: number, hy: number) {
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX, startY = e.clientY
    const { x: x0, y: y0, width: w0, height: h0 } = block
    function onMove(ev: PointerEvent) {
      const dxMm = (ev.clientX - startX) / (scale * PX_PER_MM)
      const dyMm = (ev.clientY - startY) / (scale * PX_PER_MM)
      const patch: Partial<CustomBlock> = {}
      if (hx < 0) { patch.x = x0 + dxMm; patch.width = Math.max(2, w0 - dxMm) }
      else if (hx > 0) { patch.width = Math.max(2, w0 + dxMm) }
      if (hy < 0) { patch.y = y0 + dyMm; patch.height = Math.max(2, h0 - dyMm) }
      else if (hy > 0) { patch.height = Math.max(2, h0 + dyMm) }
      editor.update(block.id, patch)
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onPointerDown={(e) => { e.stopPropagation(); editor.select(block.id) }}
      style={{
        position: 'absolute',
        left: mmToPx(block.x),
        top: mmToPx(block.y),
        width: mmToPx(block.width),
        height: mmToPx(Math.max(block.height, 6)), // keep thin blocks (dividers) grabbable
        transform: `translate3d(${tx}px, ${ty}px, 0)`,
        cursor: 'move',
        touchAction: 'none',
        boxSizing: 'border-box',
        border: selected ? '1.5px solid #6366f1' : '1px dashed rgba(99,102,241,0.45)',
        background: selected ? 'rgba(99,102,241,0.06)' : 'transparent',
        opacity: isDragging ? 0.85 : 1,
        zIndex: block.z,
      }}
    >
      {selected && HANDLES.map(({ hx, hy, cursor }) => (
        <div
          key={`${hx},${hy}`}
          onPointerDown={(e) => startResize(e, hx, hy)}
          style={{
            position: 'absolute',
            width: 9, height: 9, background: '#fff', border: '1.5px solid #6366f1', borderRadius: 2,
            left: hx < 0 ? -5 : hx > 0 ? 'calc(100% - 5px)' : 'calc(50% - 5px)',
            top: hy < 0 ? -5 : hy > 0 ? 'calc(100% - 5px)' : 'calc(50% - 5px)',
            cursor, touchAction: 'none',
          }}
        />
      ))}
    </div>
  )
}
