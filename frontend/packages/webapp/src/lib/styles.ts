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
  { id: 'lora', label: 'Lora', stack: '"Lora", serif' },
  { id: 'source', label: 'Source Sans 3', stack: '"Source Sans 3", sans-serif' },
] as const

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
}
