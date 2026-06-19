const API_BASE_URL = '/api/v1/admin/auth'
const ADMIN_TOKEN_KEY = 'admin_token'
const ADMIN_EXPIRES_KEY = 'admin_expires'

export interface AdminLoginResponse {
  token: string
  expiresAt: string
}

export async function adminLogin(username: string, password: string): Promise<AdminLoginResponse> {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Login failed' }))
    throw new Error(error.message || 'Invalid credentials')
  }

  const data: AdminLoginResponse = await response.json()
  localStorage.setItem(ADMIN_TOKEN_KEY, data.token)
  localStorage.setItem(ADMIN_EXPIRES_KEY, data.expiresAt)
  return data
}

export function adminLogout(): void {
  localStorage.removeItem(ADMIN_TOKEN_KEY)
  localStorage.removeItem(ADMIN_EXPIRES_KEY)
}

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY)
}

export function isAdminAuthenticated(): boolean {
  const token = getAdminToken()
  if (!token) return false

  const expiresAt = localStorage.getItem(ADMIN_EXPIRES_KEY)
  if (expiresAt && new Date(expiresAt) <= new Date()) {
    adminLogout()
    return false
  }

  if (token.split('.').length !== 3) {
    adminLogout()
    return false
  }

  return true
}

export async function fetchWithAdminAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAdminToken()
  if (!token || !isAdminAuthenticated()) {
    throw new Error('Not authenticated')
  }

  const headers = new Headers(options.headers)
  headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(url, { ...options, headers })
  if (response.status === 401) {
    adminLogout()
    throw new Error('Session expired')
  }
  return response
}
