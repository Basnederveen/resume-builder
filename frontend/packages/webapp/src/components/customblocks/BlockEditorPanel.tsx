import {
  Box, Button, Divider, IconButton, MenuItem, Slider, Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import {
  Delete, FlipToBack, FlipToFront, Image as ImageIcon, HorizontalRule, Notes, Square,
} from '@mui/icons-material'
import type { CustomBlock } from '../../lib/variants'
import type { BlockEditor } from './useBlockEditor'

const FONT_WEIGHTS = [
  { v: '400', label: 'Regular' }, { v: '500', label: 'Medium' },
  { v: '600', label: 'Semibold' }, { v: '700', label: 'Bold' },
]
const ALIGNS = ['left', 'center', 'right']
const SHAPES = ['rect', 'circle', 'triangle', 'line']

export default function BlockEditorPanel({ editor }: { editor: BlockEditor }) {
  const b = editor.selected
  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2">Custom blocks</Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button size="small" variant="outlined" startIcon={<Notes />} onClick={() => editor.add('text')}>Text</Button>
        <Button size="small" variant="outlined" startIcon={<ImageIcon />} onClick={() => editor.add('image')}>Image</Button>
        <Button size="small" variant="outlined" startIcon={<HorizontalRule />} onClick={() => editor.add('divider')}>Divider</Button>
        <Button size="small" variant="outlined" startIcon={<Square />} onClick={() => editor.add('icon')}>Shape</Button>
      </Stack>
      <Typography variant="caption" color="text.secondary">
        Drag to move, drag handles to resize. Click empty space to deselect; Delete removes the selected block.
      </Typography>

      {!b ? (
        <Typography variant="body2" color="text.secondary" sx={{ pt: 1 }}>
          Select a block to edit it, or add one above.
        </Typography>
      ) : (
        <>
          <Divider />
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography variant="overline" color="text.secondary" sx={{ flexGrow: 1 }}>
              {b.type} block
            </Typography>
            <Tooltip title="Bring to front"><IconButton size="small" onClick={() => editor.reorderZ(b.id, 'front')}><FlipToFront fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Send to back"><IconButton size="small" onClick={() => editor.reorderZ(b.id, 'back')}><FlipToBack fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => editor.remove(b.id)}><Delete fontSize="small" /></IconButton></Tooltip>
          </Stack>

          {b.type === 'text' && <TextFields b={b} editor={editor} />}
          {b.type === 'image' && <ImageFields b={b} editor={editor} />}
          {b.type === 'divider' && <DividerFields b={b} editor={editor} />}
          {b.type === 'icon' && <IconFields b={b} editor={editor} />}

          <Divider textAlign="left"><Typography variant="caption" color="text.secondary">Position &amp; size (mm)</Typography></Divider>
          <Stack direction="row" spacing={1}>
            <NumField label="X" value={b.x} onChange={(v) => editor.update(b.id, { x: v })} />
            <NumField label="Y" value={b.y} onChange={(v) => editor.update(b.id, { y: v })} />
          </Stack>
          <Stack direction="row" spacing={1}>
            <NumField label="W" value={b.width} onChange={(v) => editor.update(b.id, { width: v })} />
            <NumField label="H" value={b.height} onChange={(v) => editor.update(b.id, { height: v })} />
          </Stack>

          <LabelledSlider label="Opacity" value={b.opacity} min={0} max={1} step={0.05}
            onChange={(v) => editor.update(b.id, { opacity: v })} />
          <LabelledSlider label="Rotation" value={b.rotation} min={-180} max={180} step={1}
            onChange={(v) => editor.update(b.id, { rotation: v })} />
        </>
      )}
    </Stack>
  )
}

function TextFields({ b, editor }: { b: CustomBlock; editor: BlockEditor }) {
  return (
    <Stack spacing={1}>
      <TextField label="Text" size="small" fullWidth multiline minRows={2}
        value={b.text ?? ''} onChange={(e) => editor.update(b.id, { text: e.target.value })} />
      <Stack direction="row" spacing={1}>
        <NumField label="Size (pt)" value={b.fontSizePt ?? 11} onChange={(v) => editor.update(b.id, { fontSizePt: v })} />
        <TextField select label="Weight" size="small" fullWidth value={b.fontWeight ?? '400'}
          onChange={(e) => editor.update(b.id, { fontWeight: e.target.value })}>
          {FONT_WEIGHTS.map((w) => <MenuItem key={w.v} value={w.v}>{w.label}</MenuItem>)}
        </TextField>
      </Stack>
      <Stack direction="row" spacing={1}>
        <TextField select label="Align" size="small" fullWidth value={b.align ?? 'left'}
          onChange={(e) => editor.update(b.id, { align: e.target.value })}>
          {ALIGNS.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
        </TextField>
        <ColorField label="Color" value={b.color ?? '#111827'} onChange={(v) => editor.update(b.id, { color: v })} />
      </Stack>
    </Stack>
  )
}

function ImageFields({ b, editor }: { b: CustomBlock; editor: BlockEditor }) {
  return (
    <Stack spacing={1}>
      <TextField label="Image URL (https)" size="small" fullWidth value={b.imageUrl ?? ''}
        placeholder="https://…" onChange={(e) => editor.update(b.id, { imageUrl: e.target.value })}
        helperText="Paste an image URL. Uploads are coming soon." />
      <Stack direction="row" spacing={1}>
        <TextField select label="Fit" size="small" fullWidth value={b.objectFit ?? 'cover'}
          onChange={(e) => editor.update(b.id, { objectFit: e.target.value })}>
          <MenuItem value="cover">Cover</MenuItem>
          <MenuItem value="contain">Contain</MenuItem>
        </TextField>
        <NumField label="Radius (mm)" value={b.borderRadius ?? 0} onChange={(v) => editor.update(b.id, { borderRadius: v })} />
      </Stack>
    </Stack>
  )
}

function DividerFields({ b, editor }: { b: CustomBlock; editor: BlockEditor }) {
  return (
    <Stack direction="row" spacing={1}>
      <NumField label="Thickness (mm)" value={b.strokeWidth ?? 0.4} step={0.1}
        onChange={(v) => editor.update(b.id, { strokeWidth: v })} />
      <ColorField label="Color" value={b.color ?? '#111827'} onChange={(v) => editor.update(b.id, { color: v })} />
    </Stack>
  )
}

function IconFields({ b, editor }: { b: CustomBlock; editor: BlockEditor }) {
  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1}>
        <TextField select label="Shape" size="small" fullWidth value={b.shape ?? 'rect'}
          onChange={(e) => editor.update(b.id, { shape: e.target.value })}>
          {SHAPES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
        <ColorField label="Color" value={b.color ?? '#2f7d8c'} onChange={(v) => editor.update(b.id, { color: v })} />
      </Stack>
      {(b.shape === 'rect' || !b.shape) && (
        <NumField label="Radius (mm)" value={b.borderRadius ?? 0} onChange={(v) => editor.update(b.id, { borderRadius: v })} />
      )}
      {b.shape === 'line' && (
        <NumField label="Thickness (mm)" value={b.strokeWidth ?? 0.6} step={0.1}
          onChange={(v) => editor.update(b.id, { strokeWidth: v })} />
      )}
    </Stack>
  )
}

// ---- small field helpers ----

function NumField({ label, value, onChange, step = 1 }:
  { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <TextField
      label={label} type="number" size="small" fullWidth
      value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0}
      inputProps={{ step }}
      onChange={(e) => { const n = parseFloat(e.target.value); if (!Number.isNaN(n)) onChange(n) }}
    />
  )
}

function ColorField({ label, value, onChange }:
  { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Box sx={{ flex: 1 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)}
        style={{ width: '100%', height: 34, border: 'none', background: 'none', cursor: 'pointer' }} />
    </Box>
  )
}

function LabelledSlider({ label, value, min, max, step, onChange }:
  { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}: {Math.round(value * 100) / 100}</Typography>
      <Slider size="small" value={value} min={min} max={max} step={step}
        onChange={(_, v) => onChange(v as number)} />
    </Box>
  )
}
