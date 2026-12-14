export const API_URL = import.meta.env.VITE_API_URL ?? 'https://hiring-dev.internal.kloudspot.com'

const TOKEN_KEY = 'cms_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  const token = auth ? getToken() : null
  const res = await fetch(API_URL + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(20_000),
  })
  if (res.status === 401 && token) {
    // token expired or invalid, send the user back to login
    clearToken()
    if (window.location.hash !== '#/login') window.location.hash = '#/login'
  }
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

const post = <T,>(path: string, body: unknown, auth = true) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) }, auth)

export async function login(email: string, password: string) {
  const data = await post<Record<string, unknown>>('/api/auth/login', { email, password }, false)
  const token = data.token ?? data.accessToken ?? data.jwt
  if (typeof token !== 'string') throw new Error('No token in login response')
  setToken(token)
}

export type Site = { siteId: string; name: string; timezone: string }
export type Range = { siteId: string; fromUtc: number; toUtc: number }

export const getSites = () => request<Site[]>('/api/sites')
export const getFootfall = (r: Range) => post<{ footfall: number }>('/api/analytics/footfall', r)
export const getDwell = (r: Range) => post<{ avgDwellMinutes: number }>('/api/analytics/dwell', r)
export const getOccupancy = (r: Range) => post<unknown>('/api/analytics/occupancy', r)
export const getDemographics = (r: Range) => post<unknown>('/api/analytics/demographics', r)

export type Entry = {
  personId: string
  personName: string
  gender?: string
  zoneName: string
  entryLocal: string
  exitLocal: string | null
  dwellMinutes: number | null
}
export type EntriesPage = { totalPages: number; totalRecords: number; records: Entry[] }

export const getEntries = (r: Range, pageNumber: number, pageSize = 20) =>
  post<EntriesPage>('/api/analytics/entry-exit', { ...r, pageNumber, pageSize })
