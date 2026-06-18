import { api } from './api'

export interface CraftSectionResponse {
  draftText: string
  model: string
  stubbed: boolean
}

export interface GenerateFromJdResponse {
  resumeMarkdown: string
  selectedHighlights: string[]
  model: string
  stubbed: boolean
}

const base = '/api/v1/ai'

export const aiApi = {
  // Gated: returns 402 (ApiError.status) if the user has no subscription and no credits.
  craftSection: (input: { kind: string; currentText: string; jobDescription?: string | null; tone?: string | null }) =>
    api.post<CraftSectionResponse>(`${base}/craft-section`, input),
  generateFromJd: (input: { profileId: string; jobDescription: string; targetRole?: string | null }) =>
    api.post<GenerateFromJdResponse>(`${base}/generate-from-jd`, input),
}
