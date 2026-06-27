import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert, Box, Button, CircularProgress, Collapse, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Drawer, IconButton, MenuItem, Paper, Stack, Switch, TextField, Tooltip, Typography,
} from '@mui/material'
import {
  ArrowBack, AutoAwesome, Chat as ChatIcon, Close, Dashboard, Edit, ExpandMore, KeyboardArrowRight,
  PictureAsPdf, Send,
} from '@mui/icons-material'
import { variantsApi, templatesApi, type CustomBlock, type VariantItemView } from '../lib/variants'
import { aiApi, type AiChatTurn, type TailoredItem } from '../lib/ai'
import { stylesApi } from '../lib/styles'
import { profilesApi } from '../lib/library'
import type { Profile } from '../lib/types'
import { getToken, ApiError } from '../lib/api'
import { useAuth } from '../auth/authStore'
import ResumePreview from '../components/ResumePreview'
import BlocksOverlay from '../components/customblocks/BlocksOverlay'
import BlockEditorPanel from '../components/customblocks/BlockEditorPanel'
import { useBlockEditor } from '../components/customblocks/useBlockEditor'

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
  const [noKeyOpen, setNoKeyOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [blocksMode, setBlocksMode] = useState(false)

  // AI: "tailor all" review dialog + assistant chat panel
  const [tailorResults, setTailorResults] = useState<TailoredItem[] | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMsgs, setChatMsgs] = useState<AiChatTurn[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatBusy, setChatBusy] = useState(false)

  // If the user hasn't set their Anthropic key, prompt for it instead of showing a raw error.
  const handleAiError = (e: unknown) => { if (e instanceof ApiError && e.code === 'no_ai_key') setNoKeyOpen(true) }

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

  // Custom overlay blocks: persist the whole set via the variant PUT (alongside its other fields),
  // then refresh only the rendered HTML so the iframe reflects them (NOT the detail query — that
  // would re-seed the editor and drop the current selection mid-edit).
  const persistBlocks = (blocks: CustomBlock[]) => {
    const cur = detailQ.data?.variant
    if (!cur) return
    variantsApi.update(id, {
      name: cur.name, targetRole: cur.targetRole, targetCompany: cur.targetCompany,
      templateId: cur.templateId, stylePresetId: cur.stylePresetId, profileId: cur.profileId,
      themeJson: cur.themeJson, overrideHeadline: cur.overrideHeadline, customBlocks: blocks,
    })
      .then(() => qc.invalidateQueries({ queryKey: ['variant-render', id] }))
      .catch(() => { /* transient autosave failure; next edit retries */ })
  }
  const blockEditor = useBlockEditor(
    detailQ.data?.variant.customBlocks ?? [],
    persistBlocks,
    detailQ.data ? id : 'loading', // re-seed once when the variant finishes loading, then stay stable
  )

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

  function toggleCollapse(key: string) {
    setCollapsed((cur) => {
      const next = new Set(cur)
      if (next.has(key)) next.delete(key); else next.add(key)
      return next
    })
  }

  // Flip a batch of items to a target included state (section + global toggles).
  function setIncluded(list: VariantItemView[], isIncluded: boolean) {
    list.forEach((i) => { if (i.isIncluded !== isIncluded) toggle.mutate({ itemId: i.id, isIncluded }) })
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
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ pl: indent ? 2.5 : 0, py: 0.1 }}>
        <Switch
          size="small" checked={item.isIncluded}
          onChange={(e) => toggle.mutate({ itemId: item.id, isIncluded: e.target.checked })}
        />
        <Typography
          variant="body2"
          sx={{
            flexGrow: 1,
            color: item.isIncluded ? 'text.primary' : 'text.disabled',
            textDecoration: item.isIncluded ? 'none' : 'line-through',
          }}
        >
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

  // A collapsible section with a master switch that toggles every item it contains.
  function SectionPanel({ sectionKey, title, sectionItems, children }:
    { sectionKey: string; title: string; sectionItems: VariantItemView[]; children: React.ReactNode }) {
    const total = sectionItems.length
    const includedCount = sectionItems.filter((i) => i.isIncluded).length
    const allOn = total > 0 && includedCount === total
    const open = !collapsed.has(sectionKey)
    return (
      <Box sx={{ mb: 0.5 }}>
        <Stack
          direction="row" alignItems="center" spacing={0.5}
          sx={{ borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}
        >
          <IconButton size="small" onClick={() => toggleCollapse(sectionKey)} aria-label={open ? 'Collapse' : 'Expand'}>
            {open ? <ExpandMore fontSize="small" /> : <KeyboardArrowRight fontSize="small" />}
          </IconButton>
          <Typography
            variant="overline" color="primary"
            sx={{ flexGrow: 1, cursor: 'pointer', lineHeight: 1.6 }}
            onClick={() => toggleCollapse(sectionKey)}
          >
            {title}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
            {includedCount}/{total}
          </Typography>
          <Tooltip title={allOn ? 'Hide all in section' : 'Show all in section'}>
            <Switch size="small" checked={allOn} onChange={(e) => setIncluded(sectionItems, e.target.checked)} />
          </Tooltip>
        </Stack>
        <Collapse in={open}>
          <Box sx={{ pl: 0.5 }}>{children}</Box>
        </Collapse>
      </Box>
    )
  }

  const experiences = byType('Experience')
  const projects = byType('Project')
  const educations = byType('Education')
  const skills = byType('Skill')
  const expItems = [...experiences, ...experiences.flatMap((e) => bulletsFor(e.itemId))]
  const projItems = [...projects, ...projects.flatMap((p) => bulletsFor(p.itemId))]

  const pdfHref = `/api/v1/export/${id}/pdf?token=${encodeURIComponent(getToken() ?? '')}`

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 150px)' }}>
      {/* Header: back · editable name · primary actions */}
      <Stack
        direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap
        sx={{ flexShrink: 0, mb: 2 }}
      >
        <IconButton onClick={() => navigate('/variants')} aria-label="Back to variants"><ArrowBack /></IconButton>
        <TextField
          variant="standard" defaultValue={v.name} placeholder="Untitled variant"
          onBlur={(e) => e.target.value !== v.name && saveMeta.mutate({ name: e.target.value })}
          sx={{ minWidth: 200, '& .MuiInput-input': { fontSize: '1.35rem', fontWeight: 700, py: 0.25 } }}
        />
        <Box sx={{ flexGrow: 1 }} />
        <Button startIcon={tailorAll.isPending ? <CircularProgress size={16} /> : <AutoAwesome />}
          onClick={() => tailorAll.mutate()} disabled={tailorAll.isPending}>
          {tailorAll.isPending ? 'Tailoring…' : 'Tailor all with AI'}
        </Button>
        <Button startIcon={<ChatIcon />} onClick={() => setChatOpen(true)}>Assistant</Button>
        <Button startIcon={<Dashboard />} variant={blocksMode ? 'contained' : 'outlined'}
          color={blocksMode ? 'secondary' : 'primary'} onClick={() => setBlocksMode((m) => !m)}>
          {blocksMode ? 'Done' : 'Custom blocks'}
        </Button>
        <Button startIcon={<PictureAsPdf />} variant="contained" href={pdfHref} target="_blank" rel="noopener">
          Export PDF
        </Button>
      </Stack>

      {tailorAll.isError && (
        <Alert severity="error" sx={{ mb: 2, flexShrink: 0 }}>
          {(tailorAll.error as ApiError)?.message ?? 'AI request failed'}
        </Alert>
      )}

      <Box
        sx={{
          flex: 1, minHeight: 0,
          display: 'grid', gridTemplateColumns: { xs: '1fr', md: '360px 1fr' }, gap: 2,
        }}
      >
        {/* Left: settings + section outline (single scroll). In custom-blocks mode the block
            palette/inspector takes over this column. */}
        <Box sx={{ height: '100%', overflow: 'auto', pr: 0.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {blocksMode ? (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <BlockEditorPanel editor={blockEditor} />
            </Paper>
          ) : (
          <>
          {/* Settings */}
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack spacing={2}>
              <Divider textAlign="left"><Typography variant="overline" color="text.secondary">Details</Typography></Divider>
              <TextField label="Target role" defaultValue={v.targetRole ?? ''} fullWidth
                onBlur={(e) => saveMeta.mutate({ targetRole: e.target.value })} />
              <TextField select label="Profile" fullWidth
                value={v.profileId ?? (profilesQ.data?.[0]?.id ?? '')}
                onChange={(e) => saveMeta.mutate({ profileId: e.target.value })}>
                {(profilesQ.data ?? []).map((p) => <MenuItem key={p.id} value={p.id}>{p.label}</MenuItem>)}
              </TextField>

              <Divider textAlign="left"><Typography variant="overline" color="text.secondary">Appearance</Typography></Divider>
              <TextField select label="Style" fullWidth
                value={v.stylePresetId ?? ''}
                onChange={(e) => saveMeta.mutate({ stylePresetId: e.target.value || null })}
                helperText={v.stylePresetId ? 'Style controls the layout' : 'Pick a style, or choose a layout below'}>
                <MenuItem value=""><em>None (pick a layout)</em></MenuItem>
                {(stylesQ.data ?? []).map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
              </TextField>
              {!v.stylePresetId && (
                <TextField select label="Layout" fullWidth
                  value={v.templateId ?? (templatesQ.data?.[0]?.id ?? '')}
                  onChange={(e) => saveMeta.mutate({ templateId: e.target.value })}>
                  {(templatesQ.data ?? []).map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
                </TextField>
              )}
            </Stack>
          </Paper>

          {/* Section outline */}
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>Sections</Typography>
              <Button size="small" onClick={() => setIncluded(items, true)}>Show all</Button>
              <Button size="small" color="inherit" onClick={() => setIncluded(items, false)}>Hide all</Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Toggle what appears; ✎ tailors a line for this variant only.
            </Typography>

            {summaryItems.length > 0 && (
              <SectionPanel sectionKey="summary" title="Summary" sectionItems={summaryItems}>
                {summaryItems.map((s) => <ItemRow key={s.id} item={s} canEdit />)}
              </SectionPanel>
            )}

            {experiences.length > 0 && (
              <SectionPanel sectionKey="experience" title="Experience" sectionItems={expItems}>
                {experiences.map((exp) => (
                  <Box key={exp.id}>
                    <ItemRow item={exp} />
                    {bulletsFor(exp.itemId).map((b) => <ItemRow key={b.id} item={b} indent canEdit />)}
                  </Box>
                ))}
              </SectionPanel>
            )}

            {projects.length > 0 && (
              <SectionPanel sectionKey="projects" title="Projects" sectionItems={projItems}>
                {projects.map((p) => (
                  <Box key={p.id}>
                    <ItemRow item={p} />
                    {bulletsFor(p.itemId).map((b) => <ItemRow key={b.id} item={b} indent canEdit />)}
                  </Box>
                ))}
              </SectionPanel>
            )}

            {educations.length > 0 && (
              <SectionPanel sectionKey="education" title="Education" sectionItems={educations}>
                {educations.map((e) => <ItemRow key={e.id} item={e} />)}
              </SectionPanel>
            )}

            {skills.length > 0 && (
              <SectionPanel sectionKey="skills" title="Skills" sectionItems={skills}>
                {skills.map((s) => <ItemRow key={s.id} item={s} />)}
              </SectionPanel>
            )}
          </Paper>
          </>
          )}
        </Box>

        {/* Right: live preview (with the custom-blocks overlay when in blocks mode) */}
        <Box sx={{ height: '100%', minWidth: 0 }}>
          <ResumePreview
            html={renderQ.data}
            loading={!renderQ.data}
            overlay={blocksMode
              ? ({ scale, docHeight }) => <BlocksOverlay editor={blockEditor} scale={scale} docHeight={docHeight} />
              : undefined}
          />
        </Box>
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

      {/* AI key prompt (bring-your-own-key) */}
      <Dialog open={noKeyOpen} onClose={() => setNoKeyOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add your Anthropic API key</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            AI features use your own Anthropic API key. Add one in account settings to continue — it's
            stored encrypted and only used for your requests.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNoKeyOpen(false)}>Not now</Button>
          <Button variant="contained" onClick={() => navigate('/account/ai-key')}>Add API key</Button>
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
