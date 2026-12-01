import api, { authConfig } from '../api/client.js'

export async function createOrder(token, items) {
  const { data } = await api.post('orders/', { items }, authConfig(token))
  return data
}

export async function listMyOrders(token) {
  const { data } = await api.get('orders/', authConfig(token))
  return data.results || data
}
