import { api } from './api'

export type CustomBlockType = 'text' | 'image' | 'divider' | 'icon'

/** A free-placed overlay block. Geometry is in millimetres, document-top-relative. */
export interface CustomBlock {
  id: string
  type: CustomBlockType
  x: number
  y: number
  width: number
  height: number
  pageIndex: number
  z: number
  rotation: number
  opacity: number
  // text
  text?: string | null
  fontFamily?: string | null
  fontSizePt?: number | null
  fontWeight?: string | null
  color?: string | null
  align?: string | null
  backgroundColor?: string | null
  // image
  imageUrl?: string | null
  objectFit?: string | null
  borderRadius?: number | null
  // divider / icon
  shape?: string | null
  strokeWidth?: number | null
}

export interface Variant {
  id: string
  name: string
  targetRole?: string | null
  targetCompany?: string | null
  templateId?: string | null
  stylePresetId?: string | null
  profileId?: string | null
  themeJson?: string | null
  overrideHeadline?: string | null
  sortOrder: number
  customBlocks: CustomBlock[]
}

export interface VariantItemView {
  id: string
  itemType: string
  itemId: string
  isIncluded: boolean
  sortOrder: number
  overrideText?: string | null
  sourceText?: string | null
  label: string
  ownerType?: string | null
  ownerId?: string | null
}

export interface VariantDetail {
  variant: Variant
  items: VariantItemView[]
}

export interface VariantInput {
  name: string
  targetRole?: string | null
  targetCompany?: string | null
  templateId?: string | null
  stylePresetId?: string | null
  profileId?: string | null
  themeJson?: string | null
  overrideHeadline?: string | null
  customBlocks?: CustomBlock[]
}

export interface Template {
  id: string
  name: string
  isSystem: boolean
}

const base = '/api/v1/variants'

export const variantsApi = {
  list: () => api.get<Variant[]>(base),
  create: (input: VariantInput) => api.post<Variant>(base, input),
  get: (id: string) => api.get<VariantDetail>(`${base}/${id}`),
  update: (id: string, input: VariantInput) => api.put<Variant>(`${base}/${id}`, input),
  remove: (id: string) => api.del<void>(`${base}/${id}`),
  updateItem: (id: string, itemId: string, patch: { isIncluded?: boolean; sortOrder?: number; overrideText?: string | null }) =>
    api.put<void>(`${base}/${id}/items/${itemId}`, patch),
  render: (id: string) => api.getText(`${base}/${id}/render`),
}

export const templatesApi = {
  list: () => api.get<Template[]>('/api/v1/templates'),
}
