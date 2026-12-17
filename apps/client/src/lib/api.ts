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
export type LocalDevicePlayer = { roomCode: string; session: Session }

const LOCAL_DEVICE_PLAYERS_KEY = 'hush_local_device_players'

export const apiBaseUrl = API

export function getSession(): Session | null {
  try {
    const session = JSON.parse(sessionStorage.getItem('hush_session') || localStorage.getItem('hush_session') || 'null') as Session | null
    if (session?.accessToken && !session.user.isLocal) scheduleRefresh(session)
    return session
  }
  catch { return null }
}

export function saveSession(session: Session | null) {
  if (session) {
    if (session.user.isLocal) {
      localStorage.setItem('hush_session', JSON.stringify(session))
      sessionStorage.removeItem('hush_session')
    } else {
      sessionStorage.setItem('hush_session', JSON.stringify(session))
      localStorage.removeItem('hush_session')
      scheduleRefresh(session)
    }
  } else {
    sessionStorage.removeItem('hush_session')
    localStorage.removeItem('hush_session')
    if (refreshTimer !== undefined) window.clearTimeout(refreshTimer)
    refreshTimer = undefined
  }
  window.dispatchEvent(new Event('hush-session-change'))
}

let refreshInFlight: Promise<Session | null> | null = null
let refreshTimer: number | undefined

export function refreshSession(): Promise<Session | null> {
  const current = getSession()
  if (current?.user.isLocal) return Promise.resolve(current)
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

export async function apiFetch(path: string, init: RequestInit = {}, accessTokenOverride?: string) {
  const url = `${API}/api/${path.replace(/^\/+/, '')}`
  let tokenOverride = accessTokenOverride
  const send = () => {
    const headers = new Headers(init.headers)
    const session = getSession()
    const accessToken = tokenOverride || session?.accessToken
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    return fetch(url, { ...init, headers, credentials: 'include' })
  }

  const response = await send()
  if (response.status !== 401 || /^auth\/(google|refresh|logout)/.test(path.replace(/^\/+/, ''))) return response
  const current = getSession()
  if (tokenOverride && tokenOverride !== current?.accessToken) return response
  if (current?.user.isLocal) return response
  if (!await refreshSession()) return response
  if (tokenOverride) tokenOverride = getSession()?.accessToken
  return send()
}

export function readLocalDevicePlayers(roomCode?: string): LocalDevicePlayer[] {
  try {
    const players = JSON.parse(localStorage.getItem(LOCAL_DEVICE_PLAYERS_KEY) || '[]') as LocalDevicePlayer[]
    return roomCode ? players.filter(player => player.roomCode === roomCode.toUpperCase()) : players
  } catch { return [] }
}

export function addLocalDevicePlayer(roomCode: string, session: Session) {
  const normalizedCode = roomCode.toUpperCase()
  const players = readLocalDevicePlayers().filter(player => !(player.roomCode === normalizedCode && player.session.user.id === session.user.id))
  players.push({ roomCode: normalizedCode, session })
  localStorage.setItem(LOCAL_DEVICE_PLAYERS_KEY, JSON.stringify(players))
}

export function removeLocalDevicePlayer(roomCode: string, userId: string) {
  const normalizedCode = roomCode.toUpperCase()
  const players = readLocalDevicePlayers().filter(player => !(player.roomCode === normalizedCode && player.session.user.id === userId))
  localStorage.setItem(LOCAL_DEVICE_PLAYERS_KEY, JSON.stringify(players))
}

export function updateLocalDevicePlayerName(roomCode: string, userId: string, name: string) {
  const normalizedCode = roomCode.toUpperCase()
  const players = readLocalDevicePlayers().map(player =>
    player.roomCode === normalizedCode && player.session.user.id === userId
      ? { ...player, session: { ...player.session, user: { ...player.session.user, name } } }
      : player,
  )
  localStorage.setItem(LOCAL_DEVICE_PLAYERS_KEY, JSON.stringify(players))
  const current = getSession()
  if (current?.user.id === userId) saveSession({ ...current, user: { ...current.user, name } })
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
