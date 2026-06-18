import { api } from './api'
import type { BillingInfo } from '../auth/authStore'

export interface CreditPack {
  id: string
  credits: number
  price: number
  displayName: string
}

export interface PlanInfo {
  subscriptionPriceMonthly: number
  subscriptionDisplayName: string
  creditPacks: CreditPack[]
}

export interface Checkout {
  paymentId: string
  checkoutUrl: string
}

const base = '/api/v1/billing'

export const billingApi = {
  plan: () => api.get<PlanInfo>(`${base}/plan`),
  status: () => api.get<BillingInfo>(`${base}/status`),
  subscribe: (returnUrl: string) => api.post<Checkout>(`${base}/subscribe`, { returnUrl }),
  buyCredits: (packId: string, returnUrl: string) =>
    api.post<Checkout>(`${base}/credits/purchase`, { packId, returnUrl }),
  verify: (paymentId: string) => api.post<BillingInfo>(`${base}/payment/${paymentId}/verify`),
  cancelSubscription: () => api.post<void>(`${base}/subscription/cancel`),
}
