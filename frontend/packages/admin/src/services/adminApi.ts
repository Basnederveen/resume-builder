import { fetchWithAdminAuth } from './adminAuth'

const BASE = '/api/v1/admin'

async function getJson<T>(path: string): Promise<T> {
  const res = await fetchWithAdminAuth(`${BASE}${path}`)
  if (!res.ok) throw new Error(await errorText(res))
  return res.json() as Promise<T>
}

async function sendJson<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await fetchWithAdminAuth(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await errorText(res))
  return (res.status === 204 ? (undefined as T) : ((await res.json()) as T))
}

async function errorText(res: Response): Promise<string> {
  const data = await res.json().catch(() => null)
  return (data && (data.message || data.error)) || `Request failed (${res.status})`
}

// ----- Types (mirror Rb.Contracts.Admin) -----
export interface RecentUser { id: string; email: string; createdAt: string; isPaid: boolean; aiCreditsBalance: number }
export interface DashboardStats {
  totalUsers: number; newUsersThisMonth: number; activeSubscriptions: number
  totalTemplates: number; systemTemplates: number; totalVariants: number
  aiCallsToday: number; aiCallsThisMonth: number; inputTokensThisMonth: number; outputTokensThisMonth: number
  revenueThisMonth: number; revenueTotal: number; environment: string; uptime: string
  recentUsers: RecentUser[]
}

export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }
export interface UserListItem {
  id: string; email: string; createdAt: string; aiCreditsBalance: number
  subscriptionStatus: string | null; currentPeriodEnd: string | null; aiCallsThisMonth: number
}
export interface AiUsageRow { feature: string; model: string; inputTokens: number; outputTokens: number; createdAt: string }
export interface CreditPurchaseRow { packId: string; quantity: number; totalAmount: number; status: string; createdAt: string }
export interface UserDetail {
  id: string; email: string; createdAt: string; aiCreditsBalance: number; paymentCustomerId: string | null
  subscriptionStatus: string | null; currentPeriodStart: string | null; currentPeriodEnd: string | null; canceledAt: string | null
  profileCount: number; variantCount: number; templateCount: number
  aiCallsTotal: number; inputTokensTotal: number; outputTokensTotal: number
  recentAiUsage: AiUsageRow[]; recentPurchases: CreditPurchaseRow[]
}

export interface TemplateListItem { id: string; name: string; isSystem: boolean; userId: string | null; createdAt: string; isBuiltIn: boolean }
export interface TemplateDetail { id: string; name: string; html: string; css: string; isSystem: boolean; userId: string | null; createdAt: string; isBuiltIn: boolean }
export interface TemplateInput { name: string; html: string; css: string }
export interface ValidationResult { ok: boolean; error: string | null }
export interface PreviewResult { ok: boolean; error: string | null; html: string | null }

export interface UsageByKey { key: string; calls: number; inputTokens: number; outputTokens: number }
export interface RecentPayment { eventType: string; amount: number; status: string; createdAt: string; processedAt: string | null }
export interface BillingOverview {
  activeSubscriptions: number; pastDueSubscriptions: number; canceledSubscriptions: number
  revenueThisMonth: number; revenueTotal: number
  creditPurchasesThisMonth: number; creditsSoldThisMonth: number
  aiCallsThisMonth: number; inputTokensThisMonth: number; outputTokensThisMonth: number
  usageByFeature: UsageByKey[]; usageByModel: UsageByKey[]; recentPayments: RecentPayment[]
}

// ----- Endpoints -----
export const adminApi = {
  getDashboard: () => getJson<DashboardStats>('/dashboard'),

  getUsers: (params: { search?: string; page?: number; pageSize?: number }) => {
    const q = new URLSearchParams()
    if (params.search) q.set('search', params.search)
    if (params.page) q.set('page', String(params.page))
    if (params.pageSize) q.set('pageSize', String(params.pageSize))
    return getJson<Paged<UserListItem>>(`/users?${q.toString()}`)
  },
  getUser: (id: string) => getJson<UserDetail>(`/users/${id}`),
  adjustCredits: (id: string, delta: number, reason?: string) =>
    sendJson<{ aiCreditsBalance: number }>(`/users/${id}/credits`, 'POST', { delta, reason }),

  getTemplates: () => getJson<TemplateListItem[]>('/templates'),
  getTemplate: (id: string) => getJson<TemplateDetail>(`/templates/${id}`),
  createTemplate: (input: TemplateInput) => sendJson<TemplateDetail>('/templates', 'POST', input),
  updateTemplate: (id: string, input: TemplateInput) => sendJson<TemplateDetail>(`/templates/${id}`, 'PUT', input),
  deleteTemplate: (id: string) => sendJson<void>(`/templates/${id}`, 'DELETE'),
  validateTemplate: (input: TemplateInput) => sendJson<ValidationResult>('/templates/validate', 'POST', input),
  previewTemplate: (input: TemplateInput) => sendJson<PreviewResult>('/templates/preview', 'POST', input),

  getBilling: () => getJson<BillingOverview>('/billing'),
}
