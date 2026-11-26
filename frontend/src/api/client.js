import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/',
  timeout: 10000,
})

export function authConfig(token) {
  return { headers: { Authorization: `Token ${token}` } }
}

export function apiError(error) {
  const data = error.response?.data
  if (typeof data === 'string') return data
  if (data && typeof data === 'object') {
    return Object.values(data).flat().join(' ')
  }
  return 'No se pudo conectar con la API. Comprueba que Django esté en ejecución.'
}

export default api
