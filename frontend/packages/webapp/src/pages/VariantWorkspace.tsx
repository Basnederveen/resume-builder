import { useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  IconButton, MenuItem, Paper, Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import { ArrowBack, Edit, PictureAsPdf } from '@mui/icons-material'
import { variantsApi, templatesApi, type VariantItemView } from '../lib/variants'
import { getToken } from '../lib/api'

const GROUPS: { type: string; label: string }[] = [
  { type: 'Block', label: 'Summary & bullets' },
  { type: 'Experience', label: 'Experience' },
  { type: 'Project', label: 'Projects' },
  { type: 'Education', label: 'Education' },
  { type: 'Skill', label: 'Skills' },
]

export default function VariantWorkspace() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const detailQ = useQuery({ queryKey: ['variant', id], queryFn: () => variantsApi.get(id) })
  const renderQ = useQuery({ queryKey: ['variant-render', id], queryFn: () => variantsApi.render(id) })
  const templatesQ = useQuery({ queryKey: ['templates'], queryFn: templatesApi.list })

  const [editItem, setEditItem] = useState<VariantItemView | null>(null)
  const [override, setOverride] = useState('')

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['variant', id] })
    qc.invalidateQueries({ queryKey: ['variant-render', id] })
  }

  const toggle = useMutation({
    mutationFn: (vars: { itemId: string; isIncluded: boolean }) =>
      variantsApi.updateItem(id, vars.itemId, { isIncluded: vars.isIncluded }),
    onSuccess: refresh,
  })
  const saveOverride = useMutation({
    mutationFn: (vars: { itemId: string; text: string | null }) =>
      variantsApi.updateItem(id, vars.itemId, { overrideText: vars.text }),
    onSuccess: () => { refresh(); setEditItem(null) },
  })
  const saveMeta = useMutation({
    mutationFn: (patch: Partial<{ name: string; targetRole: string; templateId: string }>) => {
      const v = detailQ.data!.variant
      return variantsApi.update(id, {
        name: patch.name ?? v.name,
        targetRole: patch.targetRole ?? v.targetRole,
        templateId: patch.templateId ?? v.templateId,
        themeJson: v.themeJson,
        overrideHeadline: v.overrideHeadline,
        targetCompany: v.targetCompany,
      })
    },
    onSuccess: refresh,
  })

  const grouped = useMemo(() => {
    const items = detailQ.data?.items ?? []
    return GROUPS.map((g) => ({ ...g, items: items.filter((i) => i.itemType === g.type) }))
      .filter((g) => g.items.length > 0)
  }, [detailQ.data])

  if (detailQ.isLoading) return <Typography color="text.secondary">Loading…</Typography>
  if (!detailQ.data) return <Typography color="error">Variant not found.</Typography>
  const v = detailQ.data.variant

  function openOverride(item: VariantItemView) {
    setEditItem(item)
    setOverride(item.overrideText ?? item.sourceText ?? '')
  }

  const pdfHref = `/api/v1/export/${id}/pdf?token=${encodeURIComponent(getToken() ?? '')}`

  return (
    <Box>
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
          <IconButton onClick={() => navigate('/variants')}><ArrowBack /></IconButton>
          <TextField
            size="small" label="Name" defaultValue={v.name}
            onBlur={(e) => e.target.value !== v.name && saveMeta.mutate({ name: e.target.value })}
          />
          <TextField
            size="small" label="Target role" defaultValue={v.targetRole ?? ''}
            onBlur={(e) => saveMeta.mutate({ targetRole: e.target.value })}
          />
          <TextField
            size="small" select label="Template" sx={{ minWidth: 200 }}
            value={v.templateId ?? (templatesQ.data?.[0]?.id ?? '')}
            onChange={(e) => saveMeta.mutate({ templateId: e.target.value })}
          >
            {(templatesQ.data ?? []).map((t) => (
              <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
            ))}
          </TextField>
          <Box flexGrow={1} />
          <Button startIcon={<PictureAsPdf />} variant="contained" href={pdfHref} target="_blank" rel="noopener">
            Export PDF
          </Button>
        </Stack>
      </Paper>

      <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '360px 1fr' }} gap={2} alignItems="start">
        {/* Left: composition tree */}
        <Paper variant="outlined" sx={{ p: 2, maxHeight: '80vh', overflow: 'auto' }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Toggle what appears in this variant
          </Typography>
          {grouped.map((g) => (
            <Box key={g.type} mb={2}>
              <Typography variant="overline" color="primary">{g.label}</Typography>
              {g.items.map((item) => (
                <Stack key={item.id} direction="row" alignItems="flex-start" spacing={0.5}>
                  <Checkbox
                    size="small" checked={item.isIncluded}
                    onChange={(e) => toggle.mutate({ itemId: item.id, isIncluded: e.target.checked })}
                  />
                  <Typography
                    variant="body2"
                    sx={{ flexGrow: 1, mt: 0.6, opacity: item.isIncluded ? 1 : 0.5 }}
                  >
                    {item.label}
                    {item.overrideText && (
                      <Tooltip title={`Tailored (master: ${item.sourceText ?? ''})`}>
                        <Box component="span" sx={{ ml: 0.5, color: 'warning.main', fontSize: 12 }}>✎ edited</Box>
                      </Tooltip>
                    )}
                  </Typography>
                  {item.itemType === 'Block' && (
                    <IconButton size="small" onClick={() => openOverride(item)}><Edit fontSize="small" /></IconButton>
                  )}
                </Stack>
              ))}
            </Box>
          ))}
        </Paper>

        {/* Right: live preview */}
        <Paper variant="outlined" sx={{ p: 1, height: '80vh', overflow: 'hidden' }}>
          {renderQ.data ? (
            <iframe
              title="preview"
              srcDoc={renderQ.data}
              style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }}
            />
          ) : (
            <Typography color="text.secondary" p={2}>Rendering…</Typography>
          )}
        </Paper>
      </Box>

      {/* Override / diff dialog */}
      <Dialog open={!!editItem} onClose={() => setEditItem(null)} fullWidth maxWidth="sm">
        <DialogTitle>Tailor this line</DialogTitle>
        <DialogContent>
          <Typography variant="caption" color="text.secondary">Master (library)</Typography>
          <Paper variant="outlined" sx={{ p: 1, my: 1, bgcolor: 'grey.50' }}>
            <Typography variant="body2">{editItem?.sourceText}</Typography>
          </Paper>
          <Divider sx={{ my: 1 }} />
          <TextField
            label="This variant" fullWidth multiline minRows={2}
            value={override} onChange={(e) => setOverride(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => saveOverride.mutate({ itemId: editItem!.id, text: '' })}>Reset to master</Button>
          <Box flexGrow={1} />
          <Button onClick={() => setEditItem(null)}>Cancel</Button>
          <Button variant="contained" onClick={() => saveOverride.mutate({ itemId: editItem!.id, text: override })}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
