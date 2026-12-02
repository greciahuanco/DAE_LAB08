import api from '../api/client.js'

export async function listProducts() {
  const { data } = await api.get('catalog/products/')
  return data.results || data
}

export async function getProduct(id) {
  const { data } = await api.get(`catalog/products/${id}/`)
  return data
}

export async function createProduct(formData) {
  const { data } = await api.post('catalog/products/', formData)
  return data
}

export async function updateProduct(id, formData) {
  const { data } = await api.patch(`catalog/products/${id}/`, formData)
  return data
}

export async function deleteProduct(id) {
  return api.delete(`catalog/products/${id}/`)
}
