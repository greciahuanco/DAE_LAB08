import api, { authConfig } from '../api/client.js'

export async function listProducts(token) {
  const { data } = await api.get('catalog/products/', token ? authConfig(token) : undefined)
  return data.results || data
}

export async function getProduct(token, id) {
  const { data } = await api.get(`catalog/products/${id}/`, token ? authConfig(token) : undefined)
  return data
}

export async function createProduct(token, formData) {
  const { data } = await api.post('catalog/products/', formData, authConfig(token))
  return data
}

export async function updateProduct(token, id, formData) {
  const { data } = await api.patch(`catalog/products/${id}/`, formData, authConfig(token))
  return data
}

export async function deleteProduct(token, id) {
  return api.delete(`catalog/products/${id}/`, authConfig(token))
}
