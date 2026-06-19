import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Drawer, IconButton, MenuItem, Paper, Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import { ArrowBack, AutoAwesome, Chat as ChatIcon, Close, Edit, PictureAsPdf, Send } from '@mui/icons-material'
import { variantsApi, templatesApi, type VariantItemView } from '../lib/variants'
import { aiApi, type AiChatTurn, type TailoredItem } from '../lib/ai'
import { stylesApi } from '../lib/styles'
import { profilesApi } from '../lib/library'
import type { Profile } from '../lib/types'
import { getToken, ApiError } from '../lib/api'
import { useAuth } from '../auth/authStore'

export default function VariantWorkspace() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { refreshMe } = useAuth()

  const detailQ = useQuery({ queryKey: ['variant', id], queryFn: () => variantsApi.get(id) })
  const renderQ = useQuery({ queryKey: ['variant-render', id], queryFn: () => variantsApi.render(id) })
  const templatesQ = useQuery({ queryKey: ['templates'], queryFn: templatesApi.list })
  const stylesQ = useQuery({ queryKey: ['styles'], queryFn: stylesApi.list })
  const profilesQ = useQuery({ queryKey: ['profiles'], queryFn: () => profilesApi.list() as Promise<Profile[]> })

  const [editItem, setEditItem] = useState<VariantItemView | null>(null)
  const [override, setOverride] = useState('')
  const [upgradeOpen, setUpgradeOpen] = useState(false)

  // AI: "tailor all" review dialog + assistant chat panel
  const [tailorResults, setTailorResults] = useState<TailoredItem[] | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMsgs, setChatMsgs] = useState<AiChatTurn[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatBusy, setChatBusy] = useState(false)

  // If the API says payment is required, open the upgrade prompt instead of a raw error.
  const handleAiError = (e: unknown) => { if (e instanceof ApiError && e.status === 402) setUpgradeOpen(true) }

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
    mutationFn: (patch: Partial<{ name: string; targetRole: string; templateId: string; profileId: string; stylePresetId: string | null }>) => {
      const v = detailQ.data!.variant
      return variantsApi.update(id, {
        name: patch.name ?? v.name,
        targetRole: patch.targetRole ?? v.targetRole,
        templateId: patch.templateId ?? v.templateId,
        stylePresetId: 'stylePresetId' in patch ? patch.stylePresetId : v.stylePresetId,
        profileId: patch.profileId ?? v.profileId,
        themeJson: v.themeJson,
        overrideHeadline: v.overrideHeadline,
        targetCompany: v.targetCompany,
      })
    },
    onSuccess: refresh,
  })

  // AI: suggest a rewrite for the line currently open in the tailor dialog.
  const suggestLine = useMutation({
    mutationFn: (text: string) => aiApi.tailorLine(id, text),
    onSuccess: (d) => { setOverride(d.suggestion); void refreshMe() },
    onError: handleAiError,
  })
  // AI: rewrite every included bullet, then review/apply.
  const tailorAll = useMutation({
    mutationFn: () => aiApi.tailorVariant(id),
    onSuccess: (d) => { setTailorResults(d.items); void refreshMe() },
    onError: handleAiError,
  })
  // Apply a single suggestion (from the review dialog) as a variant override.
  const applyOverride = useMutation({
    mutationFn: (vars: { itemId: string; text: string }) =>
      variantsApi.updateItem(id, vars.itemId, { overrideText: vars.text }),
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
    suggestLine.reset()
  }

  async function sendChat() {
    const text = chatInput.trim()
    if (!text || chatBusy) return
    const next: AiChatTurn[] = [...chatMsgs, { role: 'user', content: text }]
    setChatMsgs(next)
    setChatInput('')
    setChatBusy(true)
    try {
      const r = await aiApi.chat(id, next)
      setChatMsgs([...next, { role: 'assistant', content: r.reply }])
      void refreshMe()
    } catch (e) {
      handleAiError(e)
      const msg = e instanceof ApiError ? e.message : 'Something went wrong'
      setChatMsgs([...next, { role: 'assistant', content: `⚠️ ${msg}` }])
    } finally {
      setChatBusy(false)
    }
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
          <TextField size="small" select label="Style" sx={{ minWidth: 180 }}
            value={v.stylePresetId ?? ''}
            onChange={(e) => saveMeta.mutate({ stylePresetId: e.target.value || null })}
            helperText={v.stylePresetId ? 'Style controls the layout' : undefined}>
            <MenuItem value=""><em>None (pick a layout)</em></MenuItem>
            {(stylesQ.data ?? []).map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
          </TextField>
          {!v.stylePresetId && (
            <TextField size="small" select label="Layout" sx={{ minWidth: 180 }}
              value={v.templateId ?? (templatesQ.data?.[0]?.id ?? '')}
              onChange={(e) => saveMeta.mutate({ templateId: e.target.value })}>
              {(templatesQ.data ?? []).map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
            </TextField>
          )}
          <Box flexGrow={1} />
          <Button startIcon={tailorAll.isPending ? <CircularProgress size={16} /> : <AutoAwesome />}
            onClick={() => tailorAll.mutate()} disabled={tailorAll.isPending}>
            {tailorAll.isPending ? 'Tailoring…' : 'Tailor all with AI'}
          </Button>
          <Button startIcon={<ChatIcon />} onClick={() => setChatOpen(true)}>Assistant</Button>
          <Button startIcon={<PictureAsPdf />} variant="contained" href={pdfHref} target="_blank" rel="noopener">
            Export PDF
          </Button>
        </Stack>
      </Paper>

      {tailorAll.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {(tailorAll.error as ApiError)?.message ?? 'AI request failed'}
        </Alert>
      )}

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

      {/* Tailor a single line */}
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
          <Stack direction="row" alignItems="center" spacing={1} mt={1}>
            <Button size="small"
              startIcon={suggestLine.isPending ? <CircularProgress size={14} /> : <AutoAwesome />}
              disabled={suggestLine.isPending}
              onClick={() => suggestLine.mutate(override || editItem?.sourceText || '')}>
              {suggestLine.isPending ? 'Thinking…' : 'Suggest with AI'}
            </Button>
            <Typography variant="caption" color="text.secondary">
              Tailored for {v.targetRole || 'your target role'}
            </Typography>
          </Stack>
          {suggestLine.isError && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {(suggestLine.error as ApiError)?.message ?? 'AI request failed'}
            </Alert>
          )}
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

      {/* Upgrade prompt (billing gating) */}
      <Dialog open={upgradeOpen} onClose={() => setUpgradeOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Upgrade to use AI</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            AI features need an active subscription or AI credits. Subscribe or buy a credit pack to continue.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUpgradeOpen(false)}>Not now</Button>
          <Button variant="contained" onClick={() => navigate('/account/billing')}>View plans</Button>
        </DialogActions>
      </Dialog>

      {/* Review AI suggestions for the whole variant */}
      <Dialog open={!!tailorResults} onClose={() => setTailorResults(null)} fullWidth maxWidth="md">
        <DialogTitle>AI suggestions</DialogTitle>
        <DialogContent>
          {tailorResults?.length === 0 && (
            <Typography color="text.secondary">No bullets to tailor in this variant.</Typography>
          )}
          <Stack spacing={2}>
            {(tailorResults ?? []).map((t) => (
              <Paper key={t.variantItemId} variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Current</Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>{t.original}</Typography>
                <Typography variant="caption" color="primary">Suggested</Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>{t.suggestion}</Typography>
                <Stack direction="row" justifyContent="flex-end">
                  <Button size="small" variant="contained"
                    onClick={() => {
                      applyOverride.mutate({ itemId: t.variantItemId, text: t.suggestion })
                      setTailorResults((cur) => cur?.filter((x) => x.variantItemId !== t.variantItemId) ?? null)
                    }}>
                    Apply
                  </Button>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            (tailorResults ?? []).forEach((t) => applyOverride.mutate({ itemId: t.variantItemId, text: t.suggestion }))
            setTailorResults(null)
          }} disabled={!tailorResults?.length}>
            Apply all
          </Button>
          <Box flexGrow={1} />
          <Button onClick={() => setTailorResults(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Assistant chat */}
      <Drawer anchor="right" open={chatOpen} onClose={() => setChatOpen(false)}
        PaperProps={{ sx: { width: 420, p: 2, display: 'flex', flexDirection: 'column' } }}>
        <Stack direction="row" alignItems="center" mb={1}>
          <Typography variant="h6" flexGrow={1}>Resume assistant</Typography>
          <IconButton onClick={() => setChatOpen(false)}><Close /></IconButton>
        </Stack>
        <Typography variant="caption" color="text.secondary" mb={1}>
          Ask about tailoring “{v.name}” for {v.targetRole || 'your target role'}.
        </Typography>
        <Box sx={{ flexGrow: 1, overflow: 'auto', my: 1 }}>
          {chatMsgs.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              e.g. “How do I make this stronger for a senior role?”
            </Typography>
          )}
          <Stack spacing={1}>
            {chatMsgs.map((m, i) => (
              <Paper key={i} variant="outlined"
                sx={{ p: 1, bgcolor: m.role === 'user' ? 'primary.50' : 'grey.50', alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '90%' }}>
                <Typography variant="body2" whiteSpace="pre-wrap">{m.content}</Typography>
              </Paper>
            ))}
            {chatBusy && <CircularProgress size={18} />}
          </Stack>
        </Box>
        <Stack direction="row" spacing={1}>
          <TextField fullWidth size="small" placeholder="Ask the assistant…"
            value={chatInput} onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat() } }} />
          <IconButton color="primary" onClick={sendChat} disabled={chatBusy || !chatInput.trim()}><Send /></IconButton>
        </Stack>
      </Drawer>
    </Box>
  )
}
