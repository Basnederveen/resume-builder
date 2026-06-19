import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, CircularProgress, Divider, MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material'
import { Save } from '@mui/icons-material'
import { templatesApi } from '../lib/variants'
import {
  stylesApi, capabilityFor, defaultState, parseTheme, composeTheme,
  FONT_OPTIONS, FONT_SCALES, HEADING_WEIGHTS, HEADING_TRANSFORMS, HEADING_SPACINGS,
  HEADING_RULES, BULLET_GLYPHS, SOCIAL_DISPLAY_OPTIONS,
  type EditorState, type Density, type SocialDisplay, type SaveStylePreset, type SectionItem,
} from '../lib/styles'
import PageHeader from '../components/PageHeader'
import ResumePreview from '../components/ResumePreview'
import ColorField from '../components/preset/ColorField'
import FontField from '../components/preset/FontField'
import ChoiceField from '../components/preset/ChoiceField'
import SliderField from '../components/preset/SliderField'
import SectionOrderField from '../components/preset/SectionOrderField'
import PaletteField from '../components/preset/PaletteField'

const SectionDivider = ({ children }: { children: React.ReactNode }) => (
  <Divider textAlign="left"><Typography variant="overline" color="text.secondary">{children}</Typography></Divider>
)

/** Map between a vocabulary's stable id (used by the segmented control) and its CSS value. */
function vocabId<T extends { id: string; value: string }>(opts: readonly T[], value: string) {
  return opts.find((o) => o.value === value)?.id ?? opts[0].id
}
function vocabValue<T extends { id: string; value: string }>(opts: readonly T[], id: string) {
  return opts.find((o) => o.id === id)?.value ?? ''
}

export default function PresetEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const qc = useQueryClient()

  const templatesQ = useQuery({ queryKey: ['templates'], queryFn: templatesApi.list })
  const presetQ = useQuery({ queryKey: ['style', id], queryFn: () => stylesApi.get(id!), enabled: !isNew })

  const [name, setName] = useState('My style')
  const [baseTemplateId, setBaseTemplateId] = useState('')
  const [theme, setTheme] = useState<EditorState | null>(null)
  const [initialized, setInitialized] = useState(false)

  const baseTemplate = templatesQ.data?.find((t) => t.id === baseTemplateId)
  const cap = useMemo(() => capabilityFor(baseTemplateId, baseTemplate?.name), [baseTemplateId, baseTemplate?.name])

  // One-time init: defaults for a new preset, or hydrate from the saved one.
  useEffect(() => {
    if (initialized) return
    if (isNew) {
      const first = templatesQ.data?.[0]
      if (!first) return
      const c = capabilityFor(first.id, first.name)
      setBaseTemplateId(first.id)
      setTheme(defaultState(c))
      setInitialized(true)
    } else {
      if (!presetQ.data || !templatesQ.data) return
      const p = presetQ.data
      const tpl = templatesQ.data.find((t) => t.id === p.baseTemplateId)
      const c = capabilityFor(p.baseTemplateId, tpl?.name)
      setName(p.name)
      setBaseTemplateId(p.baseTemplateId)
      setTheme(parseTheme(p.themeJson, c))
      setInitialized(true)
    }
  }, [isNew, templatesQ.data, presetQ.data, initialized])

  const patch = (p: Partial<EditorState>) => setTheme((t) => (t ? { ...t, ...p } : t))

  // Switching layout resets the layout/section arrangement to the new template's natives,
  // but keeps colors, fonts and typography.
  function changeTemplate(newId: string) {
    const tpl = templatesQ.data?.find((t) => t.id === newId)
    const c = capabilityFor(newId, tpl?.name)
    setBaseTemplateId(newId)
    setTheme((t) => (t ? {
      ...t,
      sidebarPosition: c.defaultSidebarPosition,
      showPhoto: c.defaultShowPhoto,
      sections: c.reorderSections.map((key) => ({ key, visible: true })),
      toggles: c.toggleSections.map((key) => ({ key, visible: true })),
    } : t))
  }

  const themeJson = useMemo(() => (theme ? composeTheme(theme, cap) : '{}'), [theme, cap])

  // Debounced live preview.
  const [previewHtml, setPreviewHtml] = useState('')
  useEffect(() => {
    if (!baseTemplateId || !theme) return
    const handle = setTimeout(() => {
      stylesApi.preview({ baseTemplateId, themeJson }).then(setPreviewHtml).catch(() => { /* keep last good preview */ })
    }, 300)
    return () => clearTimeout(handle)
  }, [baseTemplateId, themeJson, theme])

  const save = useMutation({
    mutationFn: (input: SaveStylePreset) => (isNew ? stylesApi.create(input) : stylesApi.update(id!, input)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['styles'] }); navigate('/templates') },
  })

  if ((!isNew && presetQ.isLoading) || !theme) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 150px)' }}>
      <Box sx={{ flexShrink: 0 }}>
        <PageHeader
          title={isNew ? 'New style' : 'Edit style'}
          subtitle="Pick a layout, then tweak colors, fonts, typography and section order. The preview updates as you go."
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
      </Box>

      <Box
        sx={{
          flex: 1, minHeight: 0,
          display: 'grid', gridTemplateColumns: { xs: '1fr', md: '360px 1fr' }, gap: 3,
        }}
      >
        {/* Controls */}
        <Box sx={{ height: '100%', overflow: 'auto', pr: 0.5 }}>
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={2.5}>
            <TextField label="Style name" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
            <TextField select label="Base layout" value={baseTemplateId} onChange={(e) => changeTemplate(e.target.value)} fullWidth>
              {(templatesQ.data ?? []).map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
            </TextField>

            <SectionDivider>Palette</SectionDivider>
            <PaletteField
              label="Quick palette"
              onApply={(p) => patch({ accent: p.accent, accentDk: p.accentDk, sidebarBg: p.sidebarBg, sidebarTx: p.sidebarTx })}
            />

            <SectionDivider>Colors</SectionDivider>
            <ColorField label="Accent" value={theme.accent} onChange={(v) => patch({ accent: v })} />
            <ColorField label="Accent (dark)" value={theme.accentDk} onChange={(v) => patch({ accentDk: v })} />
            {cap.usesSidebar && <>
              <ColorField label="Sidebar background" value={theme.sidebarBg} onChange={(v) => patch({ sidebarBg: v })} />
              <ColorField label="Sidebar text" value={theme.sidebarTx} onChange={(v) => patch({ sidebarTx: v })} />
            </>}
            <ColorField label="Body text" value={theme.textColor} onChange={(v) => patch({ textColor: v })} />
            <ColorField label="Muted text" value={theme.mutedColor} onChange={(v) => patch({ mutedColor: v })} />

            <SectionDivider>Fonts</SectionDivider>
            <FontField label="Headings" value={theme.fontHeading} options={FONT_OPTIONS} onChange={(v) => patch({ fontHeading: v })} />
            <FontField label="Body" value={theme.fontBody} options={FONT_OPTIONS} onChange={(v) => patch({ fontBody: v })} />
            <ChoiceField label="Text size" value={theme.scaleId} options={FONT_SCALES} onChange={(v) => patch({ scaleId: v })} />

            <SectionDivider>Spacing</SectionDivider>
            <ChoiceField
              label="Density" value={theme.density}
              options={[{ id: 'compact', label: 'Compact' }, { id: 'normal', label: 'Normal' }, { id: 'roomy', label: 'Roomy' }]}
              onChange={(v) => patch({ density: v as Density })}
            />

            <SectionDivider>Social links</SectionDivider>
            <ChoiceField label="Show as" value={theme.socialDisplay} options={SOCIAL_DISPLAY_OPTIONS}
              onChange={(v) => patch({ socialDisplay: v as SocialDisplay })} />

            <SectionDivider>Typography</SectionDivider>
            <ChoiceField label="Heading weight" options={HEADING_WEIGHTS}
              value={vocabId(HEADING_WEIGHTS, theme.headingWeight)}
              onChange={(idv) => patch({ headingWeight: vocabValue(HEADING_WEIGHTS, idv) })} />
            <ChoiceField label="Heading case" options={HEADING_TRANSFORMS}
              value={vocabId(HEADING_TRANSFORMS, theme.headingTransform)}
              onChange={(idv) => patch({ headingTransform: vocabValue(HEADING_TRANSFORMS, idv) })} />
            <ChoiceField label="Heading spacing" options={HEADING_SPACINGS}
              value={vocabId(HEADING_SPACINGS, theme.headingSpacing)}
              onChange={(idv) => patch({ headingSpacing: vocabValue(HEADING_SPACINGS, idv) })} />
            <ChoiceField label="Section rule" options={HEADING_RULES}
              value={vocabId(HEADING_RULES, theme.headingRule)}
              onChange={(idv) => patch({ headingRule: vocabValue(HEADING_RULES, idv) })} />
            <ChoiceField label="Bullet" options={BULLET_GLYPHS}
              value={vocabId(BULLET_GLYPHS, theme.bulletGlyph)}
              onChange={(idv) => patch({ bulletGlyph: vocabValue(BULLET_GLYPHS, idv) })} />

            <SectionDivider>Layout</SectionDivider>
            {cap.usesSidebar ? <>
              <ChoiceField label="Sidebar side" value={theme.sidebarPosition}
                options={[{ id: 'left', label: 'Left' }, { id: 'right', label: 'Right' }]}
                onChange={(v) => patch({ sidebarPosition: v as 'left' | 'right' })} />
              <SliderField label="Sidebar width" value={theme.sidebarWidth} min={48} max={84} unit="mm"
                onChange={(v) => patch({ sidebarWidth: v })} />
            </> : (
              <ChoiceField label="Header align" value={theme.headerAlign}
                options={[{ id: 'native', label: 'Native' }, { id: 'left', label: 'Left' }, { id: 'center', label: 'Center' }]}
                onChange={(v) => patch({ headerAlign: v as EditorState['headerAlign'] })} />
            )}
            <ChoiceField label="Photo" value={theme.showPhoto ? 'show' : 'hide'}
              options={[{ id: 'show', label: 'Show' }, { id: 'hide', label: 'Hide' }]}
              onChange={(v) => patch({ showPhoto: v === 'show' })} />

            <SectionDivider>Sections</SectionDivider>
            <Typography variant="caption" color="text.secondary">Drag to reorder; toggle the eye to show or hide.</Typography>
            <SectionOrderField
              sections={theme.sections} toggles={theme.toggles}
              onSectionsChange={(next: SectionItem[]) => patch({ sections: next })}
              onTogglesChange={(next: SectionItem[]) => patch({ toggles: next })}
            />
          </Stack>
        </Paper>
        </Box>

        {/* Live preview */}
        <Box sx={{ height: '100%', minWidth: 0 }}>
          <ResumePreview html={previewHtml} loading={!previewHtml} />
        </Box>
      </Box>
    </Box>
  )
}
