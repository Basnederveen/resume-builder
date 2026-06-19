import { api } from './api'

export interface Order {
  id: string
  date: string
  type: string
  description: string
  amount: number
  status: string
  credits: number | null
  providerPaymentId: string
}

export interface AiUsageSummary {
  callCount: number
  totalInputTokens: number
  totalOutputTokens: number
}

export interface AiUsageByKey {
  key: string
  calls: number
  inputTokens: number
  outputTokens: number
}

export interface AiUsageRecentCall {
  date: string
  feature: string
  model: string
  inputTokens: number
  outputTokens: number
}

export interface AiUsageDetail {
  summary: AiUsageSummary
  byFeature: AiUsageByKey[]
  byModel: AiUsageByKey[]
  recent: AiUsageRecentCall[]
}

export const accountApi = {
  orders: () => api.get<Order[]>('/api/v1/billing/orders'),
  order: (id: string) => api.get<Order>(`/api/v1/billing/orders/${id}`),
  usageDetail: () => api.get<AiUsageDetail>('/api/v1/ai/usage/detail'),
  updateProfile: (fullName: string) => api.put<void>('/api/v1/account/profile', { fullName }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<void>('/api/v1/account/change-password', { currentPassword, newPassword }),
}
