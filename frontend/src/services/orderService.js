import api from '../api/client.js'

export async function createOrder(items) {
  const { data } = await api.post('orders/', { items })
  return data
}

export async function listMyOrders() {
  const { data } = await api.get('orders/')
  return data.results || data
}
