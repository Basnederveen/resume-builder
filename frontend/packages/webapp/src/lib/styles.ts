import { api } from './api'

/** A flat theme map serialized to ThemeJson; each key becomes a CSS var `--key`. */
export type ThemeMap = Record<string, string>

export interface StylePreset {
  id: string
  name: string
  baseTemplateId: string
}

export interface StylePresetDetail extends StylePreset {
  themeJson: string
}

export interface SaveStylePreset {
  name: string
  baseTemplateId: string
  themeJson: string
}

const base = '/api/v1/styles'

export const stylesApi = {
  list: () => api.get<StylePreset[]>(base),
  get: (id: string) => api.get<StylePresetDetail>(`${base}/${id}`),
  create: (input: SaveStylePreset) => api.post<StylePresetDetail>(base, input),
  update: (id: string, input: SaveStylePreset) => api.put<StylePresetDetail>(`${base}/${id}`, input),
  remove: (id: string) => api.del<void>(`${base}/${id}`),
  preview: (input: { baseTemplateId: string; themeJson: string }) =>
    api.postText(`${base}/preview`, input),
}

// ---- Control vocabulary (mirrors backend FontCatalog & template fallbacks) ----

/** Font stacks MUST match Rb.Core.Resume.FontCatalog so web-font links resolve server-side. */
export const FONT_OPTIONS = [
  { id: 'inter', label: 'Inter', stack: '"Inter","Segoe UI",system-ui,sans-serif' },
  { id: 'arial', label: 'Arial / Helvetica', stack: 'Arial, Helvetica, sans-serif' },
  { id: 'georgia', label: 'Georgia', stack: 'Georgia, "Times New Roman", serif' },
  { id: 'roboto', label: 'Roboto', stack: '"Roboto", sans-serif' },
  { id: 'opensans', label: 'Open Sans', stack: '"Open Sans", sans-serif' },
  { id: 'montserrat', label: 'Montserrat', stack: '"Montserrat", sans-serif' },
  { id: 'plexsans', label: 'IBM Plex Sans', stack: '"IBM Plex Sans", sans-serif' },
  { id: 'source', label: 'Source Sans 3', stack: '"Source Sans 3", sans-serif' },
  { id: 'lora', label: 'Lora', stack: '"Lora", serif' },
  { id: 'sourceserif', label: 'Source Serif 4', stack: '"Source Serif 4", serif' },
  { id: 'plexserif', label: 'IBM Plex Serif', stack: '"IBM Plex Serif", serif' },
  { id: 'playfair', label: 'Playfair Display', stack: '"Playfair Display", serif' },
] as const

const INTER = FONT_OPTIONS[0].stack

export const FONT_SCALES = [
  { id: 'small', label: 'Small', value: '0.92' },
  { id: 'normal', label: 'Normal', value: '1' },
  { id: 'large', label: 'Large', value: '1.08' },
] as const

export type Density = 'compact' | 'normal' | 'roomy'

/** Density expands to spacing vars. 'normal' sends none, so each template keeps its native spacing. */
export const DENSITY_VARS: Record<Density, ThemeMap> = {
  compact: { 'section-gap': '3.5mm', 'page-margin': '12mm', 'line-height': '1.3' },
  normal: {},
  roomy: { 'section-gap': '8mm', 'page-margin': '22mm', 'line-height': '1.7' },
}

export function densityToVars(d: Density): ThemeMap {
  return DENSITY_VARS[d]
}

export function varsToDensity(m: ThemeMap): Density {
  if (m['section-gap'] === DENSITY_VARS.compact['section-gap']) return 'compact'
  if (m['section-gap'] === DENSITY_VARS.roomy['section-gap']) return 'roomy'
  return 'normal'
}

export type SocialDisplay = 'both' | 'icon' | 'text'

export const SOCIAL_DISPLAY_OPTIONS = [
  { id: 'both', label: 'Icon + text' },
  { id: 'icon', label: 'Icon only' },
  { id: 'text', label: 'Text only' },
] as const

/**
 * Social-link display expands to CSS vars that hide the icon or the text. 'both' (the default)
 * sends nothing, so each template keeps its native icon+text rendering.
 */
export const SOCIAL_DISPLAY_VARS: Record<SocialDisplay, ThemeMap> = {
  both: {},
  icon: { 'social-text-display': 'none' },
  text: { 'social-icon-display': 'none' },
}

export function socialDisplayToVars(d: SocialDisplay): ThemeMap {
  return SOCIAL_DISPLAY_VARS[d]
}

export function varsToSocialDisplay(m: ThemeMap): SocialDisplay {
  if (m['social-text-display'] === 'none') return 'icon'
  if (m['social-icon-display'] === 'none') return 'text'
  return 'both'
}

/** Color defaults matching the system templates' CSS fallbacks — a new preset starts looking like today. */
export const COLOR_DEFAULTS: Record<string, string> = {
  accent: '#2f7d8c',
  'accent-dk': '#1d4d57',
  'sidebar-bg': '#1f2933',
  'sidebar-tx': '#cdd6dd',
  // Body text colors. A value equal to these is treated as "native" and not emitted.
  'text-color': '#1f2933',
  'muted-color': '#6b7682',
}

/** Typography choices. `value: ''` means "template native" → the key is omitted, fallback applies. */
export const HEADING_WEIGHTS = [
  { id: 'native', label: 'Native', value: '' },
  { id: 'normal', label: 'Regular', value: '400' },
  { id: 'semibold', label: 'Semibold', value: '600' },
  { id: 'bold', label: 'Bold', value: '700' },
  { id: 'xbold', label: 'Extra bold', value: '800' },
] as const

export const HEADING_TRANSFORMS = [
  { id: 'native', label: 'Native', value: '' },
  { id: 'upper', label: 'UPPERCASE', value: 'uppercase' },
  { id: 'none', label: 'As typed', value: 'none' },
] as const

export const HEADING_SPACINGS = [
  { id: 'native', label: 'Native', value: '' },
  { id: 'tight', label: 'Tight', value: '0' },
  { id: 'wide', label: 'Wide', value: '.12em' },
] as const

export const HEADING_RULES = [
  { id: 'native', label: 'Native', value: '' },
  { id: 'none', label: 'None', value: '0' },
  { id: 'bold', label: 'Bold', value: '3px' },
] as const

/** Bullet glyph values are CSS `content` strings, so they include their quotes. '' = template native. */
export const BULLET_GLYPHS = [
  { id: 'native', label: 'Native', value: '' },
  { id: 'dot', label: 'Dot •', value: '"•"' },
  { id: 'dash', label: 'Dash –', value: '"–"' },
  { id: 'arrow', label: 'Arrow ▸', value: '"▸"' },
  { id: 'square', label: 'Square ▪', value: '"▪"' },
  { id: 'none', label: 'None', value: '""' },
] as const

/** One-click color sets. Each applies the four accent/sidebar colors. */
export const COLOR_PALETTES = [
  { id: 'teal', label: 'Teal', accent: '#2f7d8c', accentDk: '#1d4d57', sidebarBg: '#1f2933', sidebarTx: '#cdd6dd' },
  { id: 'navy', label: 'Navy', accent: '#2563eb', accentDk: '#1e3a8a', sidebarBg: '#1e293b', sidebarTx: '#cbd5e1' },
  { id: 'plum', label: 'Plum', accent: '#7c3aed', accentDk: '#5b21b6', sidebarBg: '#2e1065', sidebarTx: '#ddd6fe' },
  { id: 'crimson', label: 'Crimson', accent: '#dc2626', accentDk: '#991b1b', sidebarBg: '#2a2222', sidebarTx: '#e7d6d6' },
  { id: 'forest', label: 'Forest', accent: '#15803d', accentDk: '#14532d', sidebarBg: '#1c2620', sidebarTx: '#cfe0d5' },
  { id: 'slate', label: 'Slate', accent: '#475569', accentDk: '#1e293b', sidebarBg: '#334155', sidebarTx: '#e2e8f0' },
  { id: 'amber', label: 'Amber', accent: '#d97706', accentDk: '#92400e', sidebarBg: '#292019', sidebarTx: '#e8dccb' },
] as const

// ---- Sections & template capabilities -----------------------------------------------------

export type SectionKey = 'summary' | 'experience' | 'projects' | 'skills' | 'education'

export const SECTION_LABELS: Record<SectionKey, string> = {
  summary: 'Summary',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
}

/** Natural document order; matches the `--ord-*` fallbacks in SystemTemplates.Frame. */
const NATURAL_ORDER: SectionKey[] = ['summary', 'experience', 'projects', 'skills', 'education']

/** Known system-template ids (mirror Rb.Data.SystemTemplates). */
export const SYSTEM_TEMPLATE_IDS = {
  classic: '11111111-1111-1111-1111-111111111111',
  modern: '22222222-2222-2222-2222-222222222222',
  minimal: '33333333-3333-3333-3333-333333333333',
  executive: '44444444-4444-4444-4444-444444444444',
  creative: '55555555-5555-5555-5555-555555555555',
  compact: '66666666-6666-6666-6666-666666666666',
  sidebarRight: '77777777-7777-7777-7777-777777777777',
} as const

export interface TemplateCapability {
  /** Two-column layout with a sidebar (skills + contact live in the sidebar). */
  usesSidebar: boolean
  /** Native sidebar side, used when a preset hasn't overridden it. */
  defaultSidebarPosition: 'left' | 'right'
  /** Whether the profile photo shows by default (true for sidebar templates). */
  defaultShowPhoto: boolean
  /** Sections that reorder/hide in the main flow, in natural order. */
  reorderSections: SectionKey[]
  /** Sections that can only be hidden (e.g. skills in the sidebar). */
  toggleSections: SectionKey[]
}

const TWO_COLUMN_MAIN: SectionKey[] = ['summary', 'experience', 'projects', 'education']
const SINGLE_COLUMN_ALL: SectionKey[] = ['summary', 'experience', 'projects', 'skills', 'education']

/** Resolve a template's editor capabilities. Keyed by id; falls back to a name heuristic. */
export function capabilityFor(templateId: string, templateName?: string): TemplateCapability {
  const sidebarLeft: TemplateCapability = {
    usesSidebar: true, defaultSidebarPosition: 'left', defaultShowPhoto: true,
    reorderSections: TWO_COLUMN_MAIN, toggleSections: ['skills'],
  }
  const sidebarRight: TemplateCapability = { ...sidebarLeft, defaultSidebarPosition: 'right' }
  const single: TemplateCapability = {
    usesSidebar: false, defaultSidebarPosition: 'left', defaultShowPhoto: false,
    reorderSections: SINGLE_COLUMN_ALL, toggleSections: [],
  }
  if (templateId === SYSTEM_TEMPLATE_IDS.classic) return sidebarLeft
  if (templateId === SYSTEM_TEMPLATE_IDS.sidebarRight) return sidebarRight
  if (
    templateId === SYSTEM_TEMPLATE_IDS.modern || templateId === SYSTEM_TEMPLATE_IDS.minimal ||
    templateId === SYSTEM_TEMPLATE_IDS.executive || templateId === SYSTEM_TEMPLATE_IDS.creative ||
    templateId === SYSTEM_TEMPLATE_IDS.compact
  ) return single
  // Unknown (user template): infer from the name.
  return /two-column|classic|sidebar/i.test(templateName ?? '') ? sidebarLeft : single
}

// ---- Editor state <-> ThemeJson ------------------------------------------------------------

export interface SectionItem {
  key: SectionKey
  visible: boolean
}

/** The full set of editor controls; serialized to / hydrated from ThemeJson via compose/parse. */
export interface EditorState {
  // colors
  accent: string
  accentDk: string
  sidebarBg: string
  sidebarTx: string
  textColor: string
  mutedColor: string
  // fonts
  fontHeading: string
  fontBody: string
  scaleId: string
  density: Density
  // social links
  socialDisplay: SocialDisplay
  // typography
  headingWeight: string
  headingTransform: string
  headingSpacing: string
  headingRule: string
  bulletGlyph: string
  // layout
  sidebarPosition: 'left' | 'right'
  sidebarWidth: number // mm
  headerAlign: 'native' | 'left' | 'center'
  showPhoto: boolean
  // sections
  sections: SectionItem[] // reorderable, ordered
  toggles: SectionItem[] // hide-only
}

/** A fresh editor state for a template: native look, all sections shown in natural order. */
export function defaultState(cap: TemplateCapability): EditorState {
  return {
    accent: COLOR_DEFAULTS.accent,
    accentDk: COLOR_DEFAULTS['accent-dk'],
    sidebarBg: COLOR_DEFAULTS['sidebar-bg'],
    sidebarTx: COLOR_DEFAULTS['sidebar-tx'],
    textColor: COLOR_DEFAULTS['text-color'],
    mutedColor: COLOR_DEFAULTS['muted-color'],
    fontHeading: INTER,
    fontBody: INTER,
    scaleId: 'normal',
    density: 'normal',
    socialDisplay: 'both',
    headingWeight: '',
    headingTransform: '',
    headingSpacing: '',
    headingRule: '',
    bulletGlyph: '',
    sidebarPosition: cap.defaultSidebarPosition,
    sidebarWidth: 64,
    headerAlign: 'native',
    showPhoto: cap.defaultShowPhoto,
    sections: cap.reorderSections.map((key) => ({ key, visible: true })),
    toggles: cap.toggleSections.map((key) => ({ key, visible: true })),
  }
}

const arraysEqual = (a: SectionKey[], b: SectionKey[]) =>
  a.length === b.length && a.every((v, i) => v === b[i])

/** Serialize editor state to a minimal ThemeJson: keys are omitted when they equal the native value. */
export function composeTheme(state: EditorState, cap: TemplateCapability): string {
  const t: ThemeMap = {}

  // Colors (omit when unchanged from the template's native fallback).
  if (state.accent !== COLOR_DEFAULTS.accent) t['accent'] = state.accent
  if (state.accentDk !== COLOR_DEFAULTS['accent-dk']) t['accent-dk'] = state.accentDk
  if (cap.usesSidebar) {
    if (state.sidebarBg !== COLOR_DEFAULTS['sidebar-bg']) t['sidebar-bg'] = state.sidebarBg
    if (state.sidebarTx !== COLOR_DEFAULTS['sidebar-tx']) t['sidebar-tx'] = state.sidebarTx
  }
  if (state.textColor && state.textColor !== COLOR_DEFAULTS['text-color']) t['text-color'] = state.textColor
  if (state.mutedColor && state.mutedColor !== COLOR_DEFAULTS['muted-color']) t['muted-color'] = state.mutedColor

  // Fonts.
  if (state.fontHeading !== INTER) t['font-heading'] = state.fontHeading
  if (state.fontBody !== INTER) t['font-body'] = state.fontBody
  const scale = FONT_SCALES.find((s) => s.id === state.scaleId)?.value ?? '1'
  if (scale !== '1') t['font-scale'] = scale
  Object.assign(t, densityToVars(state.density))
  Object.assign(t, socialDisplayToVars(state.socialDisplay))

  // Typography (value '' = native → skip).
  if (state.headingWeight) t['heading-weight'] = state.headingWeight
  if (state.headingTransform) t['heading-transform'] = state.headingTransform
  if (state.headingSpacing) t['heading-spacing'] = state.headingSpacing
  if (state.headingRule) t['heading-rule'] = state.headingRule
  if (state.bulletGlyph) t['bullet-glyph'] = state.bulletGlyph

  // Layout (only meaningful for sidebar templates).
  if (cap.usesSidebar) {
    const w = state.sidebarWidth
    if (state.sidebarPosition === 'right') {
      t['page-cols'] = `1fr ${w}mm`
      t['sidebar-ord'] = '1'
      t['main-ord'] = '0'
    } else {
      t['page-cols'] = `${w}mm 1fr`
      t['sidebar-ord'] = '0'
      t['main-ord'] = '1'
    }
  }

  // Header.
  if (state.headerAlign === 'left') { t['header-align'] = 'left'; t['header-justify'] = 'flex-start' }
  if (state.headerAlign === 'center') { t['header-align'] = 'center'; t['header-justify'] = 'center' }
  if (state.showPhoto !== cap.defaultShowPhoto) t['show-photo'] = state.showPhoto ? 'block' : 'none'

  // Sections: emit contiguous ord-* only when reordered away from natural order.
  const order = state.sections.map((s) => s.key)
  if (!arraysEqual(order, cap.reorderSections)) {
    state.sections.forEach((s, i) => { t[`ord-${s.key}`] = String(i + 1) })
  }
  // Visibility for any hidden section (reorderable or toggle-only).
  for (const s of [...state.sections, ...state.toggles]) {
    if (!s.visible) t[`show-${s.key}`] = 'none'
  }

  return JSON.stringify(t)
}

/** Hydrate editor state from a stored ThemeJson, using the template capability for natives. */
export function parseTheme(themeJson: string, cap: TemplateCapability): EditorState {
  let m: ThemeMap = {}
  try { m = JSON.parse(themeJson || '{}') } catch { m = {} }
  const s = defaultState(cap)

  s.accent = m['accent'] ?? s.accent
  s.accentDk = m['accent-dk'] ?? s.accentDk
  s.sidebarBg = m['sidebar-bg'] ?? s.sidebarBg
  s.sidebarTx = m['sidebar-tx'] ?? s.sidebarTx
  s.textColor = m['text-color'] ?? s.textColor
  s.mutedColor = m['muted-color'] ?? s.mutedColor

  s.fontHeading = m['font-heading'] ?? INTER
  s.fontBody = m['font-body'] ?? INTER
  s.scaleId = FONT_SCALES.find((x) => x.value === m['font-scale'])?.id ?? 'normal'
  s.density = varsToDensity(m)
  s.socialDisplay = varsToSocialDisplay(m)

  s.headingWeight = m['heading-weight'] ?? ''
  s.headingTransform = m['heading-transform'] ?? ''
  s.headingSpacing = m['heading-spacing'] ?? ''
  s.headingRule = m['heading-rule'] ?? ''
  s.bulletGlyph = m['bullet-glyph'] ?? ''

  // Layout.
  if (cap.usesSidebar) {
    s.sidebarPosition = m['sidebar-ord'] === '1' ? 'right'
      : (m['sidebar-ord'] === '0' ? 'left' : cap.defaultSidebarPosition)
    const width = m['page-cols']?.match(/(\d+(?:\.\d+)?)mm/)
    if (width) s.sidebarWidth = Math.round(Number(width[1]))
  }

  // Header.
  s.headerAlign = (m['header-align'] as EditorState['headerAlign']) ?? 'native'
  if (m['show-photo'] === 'block') s.showPhoto = true
  else if (m['show-photo'] === 'none') s.showPhoto = false

  // Sections: order reorderable keys by their ord-* (falling back to natural index).
  const ordOf = (k: SectionKey) => {
    const v = m[`ord-${k}`]
    return v !== undefined ? Number(v) : NATURAL_ORDER.indexOf(k) + 1
  }
  s.sections = [...cap.reorderSections]
    .sort((a, b) => ordOf(a) - ordOf(b))
    .map((key) => ({ key, visible: m[`show-${key}`] !== 'none' }))
  s.toggles = cap.toggleSections.map((key) => ({ key, visible: m[`show-${key}`] !== 'none' }))

  return s
}
