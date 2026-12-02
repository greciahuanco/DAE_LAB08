import api, { endSession } from '../api/client.js'

export async function login(username, password) {
  const { data } = await api.post('auth/token/', { username, password })
  return data
}

export async function logout() {
  await endSession()
}
