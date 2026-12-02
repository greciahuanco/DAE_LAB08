import axios from 'axios'

const sessionKey = 'cine-aurora-session'
const apiBaseUrl = import.meta.env.VITE_API_URL
if (!apiBaseUrl) throw new Error('Define VITE_API_URL en el entorno de React.')

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
})

let accessToken = null
let refreshToken = null
let refreshRequest = null

function readSavedSession() {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(sessionKey) || 'null')
    return saved?.refresh && saved?.user ? saved : null
  } catch {
    return null
  }
}

export function restoreSession() {
  const saved = readSavedSession()
  accessToken = null
  refreshToken = saved?.refresh || null
  return saved?.user || null
}

export function setSession(session) {
  accessToken = session.access
  refreshToken = session.refresh
  window.sessionStorage.setItem(sessionKey, JSON.stringify({ refresh: session.refresh, user: session.user }))
}

export function clearSession() {
  accessToken = null
  refreshToken = null
  window.sessionStorage.removeItem(sessionKey)
}

export async function endSession() {
  const currentRefresh = refreshToken
  try {
    if (currentRefresh) await api.post('auth/logout/', { refresh: currentRefresh })
  } finally {
    clearSession()
  }
}

function notifySessionExpired() {
  clearSession()
  window.dispatchEvent(new Event('dae-session-expired'))
}

async function refreshAccessToken() {
  if (!refreshToken) throw new Error('No hay sesión renovable.')
  if (!refreshRequest) {
    refreshRequest = axios.post(`${api.defaults.baseURL}auth/token/refresh/`, { refresh: refreshToken }, { timeout: api.defaults.timeout })
      .then(({ data }) => {
        accessToken = data.access
        refreshToken = data.refresh || refreshToken
        const saved = readSavedSession()
        if (saved) window.sessionStorage.setItem(sessionKey, JSON.stringify({ ...saved, refresh: refreshToken }))
        return accessToken
      })
      .finally(() => { refreshRequest = null })
  }
  return refreshRequest
}

api.interceptors.request.use((config) => {
  if (accessToken && !config.headers.Authorization) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const authRequest = original?.url?.includes('/auth/token/') || original?.url?.includes('/auth/logout/')
    if (error.response?.status !== 401 || !original || original._retried || authRequest) throw error
    original._retried = true
    try {
      original.headers.Authorization = `Bearer ${await refreshAccessToken()}`
      return api(original)
    } catch (refreshError) {
      notifySessionExpired()
      throw refreshError
    }
  },
)

export function apiError(error) {
  const data = error.response?.data
  if (typeof data === 'string') return data
  if (data && typeof data === 'object') {
    return Object.values(data).flat().join(' ')
  }
  return 'No se pudo conectar con la API. Comprueba que Django esté en ejecución.'
}

export default api
