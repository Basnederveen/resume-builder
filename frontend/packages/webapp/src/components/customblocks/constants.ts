import type { CustomBlock, CustomBlockType } from '../../lib/variants'

// A4 at 96dpi: 210mm = 794px logical (matches ResumePreview's A4_WIDTH). The overlay is rendered in
// logical px inside a `transform: scale(scale)` container, so block geometry (mm) maps to logical px
// with this constant and drag deltas (real client px) divide back out by `scale`.
export const PX_PER_MM = 794 / 210
export const PAGE_W_MM = 210
export const PAGE_H_MM = 297

export const mmToPx = (mm: number) => mm * PX_PER_MM

let seq = 0
const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `blk-${Date.now()}-${seq++}`

/** A fresh block of the given type, placed near the top-centre of the page. */
export function makeBlock(type: CustomBlockType, z: number): CustomBlock {
  const base: CustomBlock = {
    id: newId(),
    type,
    x: 70,
    y: 40,
    width: 70,
    height: 16,
    pageIndex: 0,
    z,
    rotation: 0,
    opacity: 1,
  }
  switch (type) {
    case 'text':
      return { ...base, text: 'New text', fontSizePt: 11, fontWeight: '400', color: '#111827', align: 'left' }
    case 'image':
      return { ...base, width: 40, height: 40, imageUrl: '', objectFit: 'cover', borderRadius: 0 }
    case 'divider':
      return { ...base, height: 1, width: 80, shape: 'line', strokeWidth: 0.4, color: '#111827' }
    case 'icon':
      return { ...base, width: 18, height: 18, shape: 'rect', color: '#2f7d8c', borderRadius: 1 }
    default:
      return base
  }
}
