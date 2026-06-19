import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, CircularProgress, Divider, MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material'
import { Save } from '@mui/icons-material'
import { templatesApi } from '../lib/variants'
import {
  stylesApi, densityToVars, varsToDensity, socialDisplayToVars, varsToSocialDisplay,
  FONT_OPTIONS, FONT_SCALES, SOCIAL_DISPLAY_OPTIONS, COLOR_DEFAULTS,
  type ThemeMap, type Density, type SocialDisplay, type SaveStylePreset,
} from '../lib/styles'
import PageHeader from '../components/PageHeader'
import ColorField from '../components/preset/ColorField'
import FontField from '../components/preset/FontField'
import ChoiceField from '../components/preset/ChoiceField'

const INTER = FONT_OPTIONS[0].stack
const usesSidebar = (templateName?: string) => /two-column|classic/i.test(templateName ?? '')

export default function PresetEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const qc = useQueryClient()

  const templatesQ = useQuery({ queryKey: ['templates'], queryFn: templatesApi.list })
  const presetQ = useQuery({
    queryKey: ['style', id],
    queryFn: () => stylesApi.get(id!),
    enabled: !isNew,
  })

  // ----- editor state -----
  const [name, setName] = useState('My style')
  const [baseTemplateId, setBaseTemplateId] = useState('')
  const [accent, setAccent] = useState(COLOR_DEFAULTS.accent)
  const [accentDk, setAccentDk] = useState(COLOR_DEFAULTS['accent-dk'])
  const [sidebarBg, setSidebarBg] = useState(COLOR_DEFAULTS['sidebar-bg'])
  const [sidebarTx, setSidebarTx] = useState(COLOR_DEFAULTS['sidebar-tx'])
  const [fontHeading, setFontHeading] = useState<string>(INTER)
  const [fontBody, setFontBody] = useState<string>(INTER)
  const [scaleId, setScaleId] = useState('normal')
  const [density, setDensity] = useState<Density>('normal')
  const [socialDisplay, setSocialDisplay] = useState<SocialDisplay>('both')
  const [hydrated, setHydrated] = useState(false)

  // Default the base layout once templates load (new presets).
  useEffect(() => {
    if (isNew && !baseTemplateId && templatesQ.data?.length) {
      setBaseTemplateId(templatesQ.data[0].id)
    }
  }, [isNew, baseTemplateId, templatesQ.data])

  // Hydrate from an existing preset.
  useEffect(() => {
    if (presetQ.data && !hydrated) {
      const p = presetQ.data
      let theme: ThemeMap = {}
      try { theme = JSON.parse(p.themeJson || '{}') } catch { theme = {} }
      setName(p.name)
      setBaseTemplateId(p.baseTemplateId)
      setAccent(theme['accent'] ?? COLOR_DEFAULTS.accent)
      setAccentDk(theme['accent-dk'] ?? COLOR_DEFAULTS['accent-dk'])
      setSidebarBg(theme['sidebar-bg'] ?? COLOR_DEFAULTS['sidebar-bg'])
      setSidebarTx(theme['sidebar-tx'] ?? COLOR_DEFAULTS['sidebar-tx'])
      setFontHeading(theme['font-heading'] ?? INTER)
      setFontBody(theme['font-body'] ?? INTER)
      setScaleId(FONT_SCALES.find((s) => s.value === theme['font-scale'])?.id ?? 'normal')
      setDensity(varsToDensity(theme))
      setSocialDisplay(varsToSocialDisplay(theme))
      setHydrated(true)
    }
  }, [presetQ.data, hydrated])

  const baseTemplate = templatesQ.data?.find((t) => t.id === baseTemplateId)
  const showSidebar = usesSidebar(baseTemplate?.name)

  // ----- compose theme -----
  const themeJson = useMemo(() => {
    const t: ThemeMap = { accent, 'accent-dk': accentDk }
    if (showSidebar) { t['sidebar-bg'] = sidebarBg; t['sidebar-tx'] = sidebarTx }
    t['font-heading'] = fontHeading
    t['font-body'] = fontBody
    const scale = FONT_SCALES.find((s) => s.id === scaleId)!.value
    if (scale !== '1') t['font-scale'] = scale
    Object.assign(t, densityToVars(density))
    Object.assign(t, socialDisplayToVars(socialDisplay))
    return JSON.stringify(t)
  }, [accent, accentDk, sidebarBg, sidebarTx, showSidebar, fontHeading, fontBody, scaleId, density, socialDisplay])

  // ----- debounced live preview -----
  const [previewHtml, setPreviewHtml] = useState('')
  useEffect(() => {
    if (!baseTemplateId) return
    const handle = setTimeout(() => {
      stylesApi.preview({ baseTemplateId, themeJson })
        .then(setPreviewHtml)
        .catch(() => { /* keep last good preview */ })
    }, 300)
    return () => clearTimeout(handle)
  }, [baseTemplateId, themeJson])

  // ----- save -----
  const save = useMutation({
    mutationFn: (input: SaveStylePreset) =>
      isNew ? stylesApi.create(input) : stylesApi.update(id!, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['styles'] })
      navigate('/templates')
    },
  })

  if (!isNew && presetQ.isLoading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  }

  return (
    <Box>
      <PageHeader
        title={isNew ? 'New style' : 'Edit style'}
        subtitle="Pick a layout, then tweak colors, fonts and spacing. The preview updates as you go."
        actions={
          <Stack direction="row" spacing={1}>
            <Button onClick={() => navigate('/templates')}>Cancel</Button>
            <Button
              variant="contained"
              startIcon={<Save />}
              disabled={!name.trim() || !baseTemplateId || save.isPending}
              onClick={() => save.mutate({ name: name.trim(), baseTemplateId, themeJson })}
            >
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </Stack>
        }
      />

      <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '340px 1fr' }} gap={3} alignItems="start">
        {/* Controls */}
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={2.5}>
            <TextField label="Style name" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
            <TextField
              select label="Base layout" value={baseTemplateId}
              onChange={(e) => setBaseTemplateId(e.target.value)} fullWidth
            >
              {(templatesQ.data ?? []).map((t) => (
                <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
              ))}
            </TextField>

            <Divider textAlign="left"><Typography variant="overline" color="text.secondary">Colors</Typography></Divider>
            <ColorField label="Accent" value={accent} onChange={setAccent} />
            <ColorField label="Accent (dark)" value={accentDk} onChange={setAccentDk} />
            {showSidebar && (
              <>
                <ColorField label="Sidebar background" value={sidebarBg} onChange={setSidebarBg} />
                <ColorField label="Sidebar text" value={sidebarTx} onChange={setSidebarTx} />
              </>
            )}

            <Divider textAlign="left"><Typography variant="overline" color="text.secondary">Fonts</Typography></Divider>
            <FontField label="Headings" value={fontHeading} options={FONT_OPTIONS} onChange={setFontHeading} />
            <FontField label="Body" value={fontBody} options={FONT_OPTIONS} onChange={setFontBody} />
            <ChoiceField label="Text size" value={scaleId} options={FONT_SCALES} onChange={setScaleId} />

            <Divider textAlign="left"><Typography variant="overline" color="text.secondary">Spacing</Typography></Divider>
            <ChoiceField
              label="Density" value={density}
              options={[{ id: 'compact', label: 'Compact' }, { id: 'normal', label: 'Normal' }, { id: 'roomy', label: 'Roomy' }]}
              onChange={(v) => setDensity(v as Density)}
            />

            <Divider textAlign="left"><Typography variant="overline" color="text.secondary">Social links</Typography></Divider>
            <ChoiceField
              label="Display" value={socialDisplay} options={SOCIAL_DISPLAY_OPTIONS}
              onChange={(v) => setSocialDisplay(v as SocialDisplay)}
            />
          </Stack>
        </Paper>

        {/* Live preview */}
        <Paper variant="outlined" sx={{ p: 1, height: '82vh', overflow: 'auto', bgcolor: 'grey.100' }}>
          {previewHtml ? (
            <iframe
              title="style preview"
              srcDoc={previewHtml}
              style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }}
            />
          ) : (
            <Stack alignItems="center" justifyContent="center" sx={{ height: '100%' }}>
              <CircularProgress />
            </Stack>
          )}
        </Paper>
      </Box>
    </Box>
  )
}
