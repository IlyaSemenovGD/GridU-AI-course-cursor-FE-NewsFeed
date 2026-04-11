const TOKEN_KEY = 'blog_access_token'

export function getApiBase(): string {
  const u = import.meta.env.VITE_API_URL
  return (typeof u === 'string' ? u : '').replace(/\/$/, '') || 'http://127.0.0.1:5000'
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiRequestError extends Error {
  status: number
  body: unknown

  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.body = body
  }
}

type RequestOptions = RequestInit & { skipAuth?: boolean }

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuth, headers: initHeaders, ...rest } = options
  const headers = new Headers(initHeaders)
  const body = rest.body
  if (body && typeof body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!skipAuth) {
    const t = getToken()
    if (t) headers.set('Authorization', `Bearer ${t}`)
  }

  const res = await fetch(`${getApiBase()}${path}`, { ...rest, headers })

  if (res.status === 204) {
    return undefined as T
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const msg =
      (typeof data.message === 'string' && data.message) ||
      (typeof data.error === 'string' && data.error) ||
      res.statusText
    throw new ApiRequestError(msg, res.status, data)
  }

  return data as T
}
