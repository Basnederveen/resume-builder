import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  IconButton, MenuItem, Paper, Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import { ArrowBack, Edit, PictureAsPdf } from '@mui/icons-material'
import { variantsApi, templatesApi, type VariantItemView } from '../lib/variants'
import { profilesApi } from '../lib/library'
import type { Profile } from '../lib/types'
import { getToken, ApiError } from '../lib/api'
import { aiApi } from '../lib/ai'
import { useAuth } from '../auth/authStore'

export default function VariantWorkspace() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const detailQ = useQuery({ queryKey: ['variant', id], queryFn: () => variantsApi.get(id) })
  const renderQ = useQuery({ queryKey: ['variant-render', id], queryFn: () => variantsApi.render(id) })
  const templatesQ = useQuery({ queryKey: ['templates'], queryFn: templatesApi.list })
  const profilesQ = useQuery({ queryKey: ['profiles'], queryFn: () => profilesApi.list() as Promise<Profile[]> })

  const [editItem, setEditItem] = useState<VariantItemView | null>(null)
  const [override, setOverride] = useState('')
  const [crafting, setCrafting] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const { refreshMe } = useAuth()

  async function craftWithAi() {
    if (!editItem) return
    setCrafting(true)
    try {
      const kind = editItem.itemType === 'Block' ? 'bullet' : editItem.itemType.toLowerCase()
      const res = await aiApi.craftSection({
        kind,
        currentText: override,
        jobDescription: detailQ.data?.variant.targetRole ?? null,
      })
      setOverride(res.draftText)
      await refreshMe() // reflect the spent credit
    } catch (e) {
      if (e instanceof ApiError && e.status === 402) setUpgradeOpen(true)
      else throw e
    } finally {
      setCrafting(false)
    }
  }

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
    mutationFn: (patch: Partial<{ name: string; targetRole: string; templateId: string; profileId: string }>) => {
      const v = detailQ.data!.variant
      return variantsApi.update(id, {
        name: patch.name ?? v.name,
        targetRole: patch.targetRole ?? v.targetRole,
        templateId: patch.templateId ?? v.templateId,
        profileId: patch.profileId ?? v.profileId,
        themeJson: v.themeJson,
        overrideHeadline: v.overrideHeadline,
        targetCompany: v.targetCompany,
      })
    },
    onSuccess: refresh,
  })

  if (detailQ.isLoading) return <Typography color="text.secondary">Loading…</Typography>
  if (!detailQ.data) return <Typography color="error">Variant not found.</Typography>
  const v = detailQ.data.variant
  const items = detailQ.data.items

  const byType = (t: string) => items.filter((i) => i.itemType === t)
  const summaryItems = byType('Summary')
  const bullets = byType('BulletLink')
  const bulletsFor = (ownerId: string) => bullets.filter((b) => b.ownerId === ownerId)

  function openOverride(item: VariantItemView) {
    setEditItem(item)
    setOverride(item.overrideText ?? item.sourceText ?? '')
  }

  function ItemRow({ item, indent = false, canEdit = false }:
    { item: VariantItemView; indent?: boolean; canEdit?: boolean }) {
    return (
      <Stack direction="row" alignItems="flex-start" spacing={0.5} sx={{ pl: indent ? 3 : 0 }}>
        <Checkbox
          size="small" checked={item.isIncluded}
          onChange={(e) => toggle.mutate({ itemId: item.id, isIncluded: e.target.checked })}
        />
        <Typography variant="body2" sx={{ flexGrow: 1, mt: 0.6, opacity: item.isIncluded ? 1 : 0.45 }}>
          {item.label}
          {item.overrideText && (
            <Tooltip title={`Tailored. Master: ${item.sourceText ?? ''}`}>
              <Box component="span" sx={{ ml: 0.5, color: 'warning.main', fontSize: 12 }}>✎</Box>
            </Tooltip>
          )}
        </Typography>
        {canEdit && (
          <IconButton size="small" onClick={() => openOverride(item)}><Edit sx={{ fontSize: 16 }} /></IconButton>
        )}
      </Stack>
    )
  }

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <Box mb={2}>
        <Typography variant="overline" color="primary">{title}</Typography>
        {children}
      </Box>
    )
  }

  const pdfHref = `/api/v1/export/${id}/pdf?token=${encodeURIComponent(getToken() ?? '')}`

  return (
    <Box>
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
          <IconButton onClick={() => navigate('/variants')}><ArrowBack /></IconButton>
          <TextField size="small" label="Name" defaultValue={v.name}
            onBlur={(e) => e.target.value !== v.name && saveMeta.mutate({ name: e.target.value })} />
          <TextField size="small" label="Target role" defaultValue={v.targetRole ?? ''}
            onBlur={(e) => saveMeta.mutate({ targetRole: e.target.value })} />
          <TextField size="small" select label="Profile" sx={{ minWidth: 160 }}
            value={v.profileId ?? (profilesQ.data?.[0]?.id ?? '')}
            onChange={(e) => saveMeta.mutate({ profileId: e.target.value })}>
            {(profilesQ.data ?? []).map((p) => <MenuItem key={p.id} value={p.id}>{p.label}</MenuItem>)}
          </TextField>
          <TextField size="small" select label="Template" sx={{ minWidth: 180 }}
            value={v.templateId ?? (templatesQ.data?.[0]?.id ?? '')}
            onChange={(e) => saveMeta.mutate({ templateId: e.target.value })}>
            {(templatesQ.data ?? []).map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
          </TextField>
          <Box flexGrow={1} />
          <Button startIcon={<PictureAsPdf />} variant="contained" href={pdfHref} target="_blank" rel="noopener">
            Export PDF
          </Button>
        </Stack>
      </Paper>

      <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '380px 1fr' }} gap={2} alignItems="start">
        {/* Left: composition tree */}
        <Paper variant="outlined" sx={{ p: 2, maxHeight: '80vh', overflow: 'auto' }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Toggle what appears; ✎ tailors a line for this variant only
          </Typography>

          {summaryItems.length > 0 && (
            <Section title="Summary">
              {summaryItems.map((s) => <ItemRow key={s.id} item={s} canEdit />)}
            </Section>
          )}

          {byType('Experience').length > 0 && (
            <Section title="Experience">
              {byType('Experience').map((exp) => (
                <Box key={exp.id}>
                  <ItemRow item={exp} />
                  {bulletsFor(exp.itemId).map((b) => <ItemRow key={b.id} item={b} indent canEdit />)}
                </Box>
              ))}
            </Section>
          )}

          {byType('Project').length > 0 && (
            <Section title="Projects">
              {byType('Project').map((p) => (
                <Box key={p.id}>
                  <ItemRow item={p} />
                  {bulletsFor(p.itemId).map((b) => <ItemRow key={b.id} item={b} indent canEdit />)}
                </Box>
              ))}
            </Section>
          )}

          {byType('Education').length > 0 && (
            <Section title="Education">
              {byType('Education').map((e) => <ItemRow key={e.id} item={e} />)}
            </Section>
          )}

          {byType('Skill').length > 0 && (
            <Section title="Skills">
              {byType('Skill').map((s) => <ItemRow key={s.id} item={s} />)}
            </Section>
          )}
        </Paper>

        {/* Right: live preview */}
        <Paper variant="outlined" sx={{ p: 1, height: '80vh', overflow: 'hidden' }}>
          {renderQ.data ? (
            <iframe title="preview" srcDoc={renderQ.data}
              style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }} />
          ) : (
            <Typography color="text.secondary" p={2}>Rendering…</Typography>
          )}
        </Paper>
      </Box>

      <Dialog open={!!editItem} onClose={() => setEditItem(null)} fullWidth maxWidth="sm">
        <DialogTitle>Tailor this line</DialogTitle>
        <DialogContent>
          <Typography variant="caption" color="text.secondary">Master (library)</Typography>
          <Paper variant="outlined" sx={{ p: 1, my: 1, bgcolor: 'grey.50' }}>
            <Typography variant="body2">{editItem?.sourceText}</Typography>
          </Paper>
          <Divider sx={{ my: 1 }} />
          <TextField label="This variant" fullWidth multiline minRows={2}
            value={override} onChange={(e) => setOverride(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => saveOverride.mutate({ itemId: editItem!.id, text: '' })}>Reset to master</Button>
          <Button onClick={craftWithAi} disabled={crafting}>
            {crafting ? 'Crafting…' : '✨ Craft with AI'}
          </Button>
          <Box flexGrow={1} />
          <Button onClick={() => setEditItem(null)}>Cancel</Button>
          <Button variant="contained" onClick={() => saveOverride.mutate({ itemId: editItem!.id, text: override })}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={upgradeOpen} onClose={() => setUpgradeOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Upgrade to use AI</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            AI crafting needs an active subscription or AI credits. Subscribe or buy a credit pack to continue.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUpgradeOpen(false)}>Not now</Button>
          <Button variant="contained" onClick={() => navigate('/billing')}>View plans</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
