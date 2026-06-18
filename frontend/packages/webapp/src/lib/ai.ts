import { api } from './api'

export interface TailorLineResponse {
  original: string
  suggestion: string
}

export interface TailoredItem {
  variantItemId: string
  itemType: string
  original: string
  suggestion: string
}

export interface TailorVariantResponse {
  items: TailoredItem[]
}

export interface AiChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface AiChatResponse {
  reply: string
}

export interface CreateFromJobInput {
  jobDescription: string
  name?: string | null
  targetRole?: string | null
  targetCompany?: string | null
}

export interface CreateFromJobResponse {
  variantId: string
}

export interface AiUsageSummary {
  callCount: number
  totalInputTokens: number
  totalOutputTokens: number
}

const base = '/api/v1/ai'

export const aiApi = {
  tailorLine: (variantId: string, text: string, instruction?: string) =>
    api.post<TailorLineResponse>(`${base}/variants/${variantId}/tailor-line`, { text, instruction }),
  tailorVariant: (variantId: string) =>
    api.post<TailorVariantResponse>(`${base}/variants/${variantId}/tailor`),
  chat: (variantId: string, messages: AiChatTurn[]) =>
    api.post<AiChatResponse>(`${base}/variants/${variantId}/chat`, { messages }),
  createFromJob: (input: CreateFromJobInput) =>
    api.post<CreateFromJobResponse>(`${base}/variants/from-job`, input),
  usage: () => api.get<AiUsageSummary>(`${base}/usage`),
}
