import { api } from './api'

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
