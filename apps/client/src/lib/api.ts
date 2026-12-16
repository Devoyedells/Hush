function resolveApiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL
  if (typeof window === 'undefined') return configured || 'http://localhost:5500'
  const host = window.location.hostname
  const browserIsLan = !['localhost', '127.0.0.1', '::1'].includes(host)
  if (browserIsLan && configured) {
    try {
      const configuredUrl = new URL(configured)
      if (['localhost', '127.0.0.1', '::1'].includes(configuredUrl.hostname)) {
        return `${window.location.protocol}//${host}:5500`
      }
    } catch { /* Use the configured endpoint below. */ }
  }
  return configured || `${window.location.protocol}//${host}:5500`
}

const API = resolveApiBaseUrl()

export type Session = {
  accessToken: string
  tokenType?: 'Bearer'
  user: { id: string; name: string; email: string; avatarUrl?: string | null; role?: string; isLocal?: boolean }
}

export const apiBaseUrl = API

export function getSession(): Session | null {
  try {
    const session = JSON.parse(sessionStorage.getItem('hush_session') || 'null') as Session | null
    if (session?.accessToken) scheduleRefresh(session)
    return session
  }
  catch { return null }
}

export function saveSession(session: Session | null) {
  if (session) {
    sessionStorage.setItem('hush_session', JSON.stringify(session))
    scheduleRefresh(session)
  } else {
    sessionStorage.removeItem('hush_session')
    if (refreshTimer !== undefined) window.clearTimeout(refreshTimer)
    refreshTimer = undefined
  }
  window.dispatchEvent(new Event('hush-session-change'))
}

let refreshInFlight: Promise<Session | null> | null = null
let refreshTimer: number | undefined

export function refreshSession(): Promise<Session | null> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'X-Requested-With': 'XmlHttpRequest' },
        credentials: 'include',
      })
      if (!response.ok) {
        saveSession(null)
        return null
      }
      const session = await response.json() as Session
      saveSession(session)
      return session
    } catch {
      return null
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const url = `${API}/api/${path.replace(/^\/+/, '')}`
  const send = () => {
    const headers = new Headers(init.headers)
    const session = getSession()
    if (session?.accessToken) headers.set('Authorization', `Bearer ${session.accessToken}`)
    return fetch(url, { ...init, headers, credentials: 'include' })
  }

  const response = await send()
  if (response.status !== 401 || /^auth\/(google|refresh|logout)/.test(path.replace(/^\/+/, ''))) return response
  if (!await refreshSession()) return response
  return send()
}

function scheduleRefresh(session: Session) {
  if (refreshTimer !== undefined) window.clearTimeout(refreshTimer)
  try {
    const encodedPayload = session.accessToken.split('.')[1]
    const payload = JSON.parse(atob(encodedPayload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    if (typeof payload.exp !== 'number') return
    const delay = Math.max(payload.exp * 1000 - Date.now() - 60_000, 1000)
    refreshTimer = window.setTimeout(() => { void refreshSession() }, delay)
  } catch {
    refreshTimer = undefined
  }
}
