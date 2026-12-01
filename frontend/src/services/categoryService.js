import api, { authConfig } from '../api/client.js'

export async function listCategories(token) {
  const { data } = await api.get('catalog/categories/', token ? authConfig(token) : undefined)
  return data.results || data
}

export async function getCategory(token, id) {
  const { data } = await api.get(`catalog/categories/${id}/`, token ? authConfig(token) : undefined)
  return data
}

export async function createCategory(token, values) {
  const { data } = await api.post('catalog/categories/', values, authConfig(token))
  return data
}

export async function updateCategory(token, id, values) {
  const { data } = await api.patch(`catalog/categories/${id}/`, values, authConfig(token))
  return data
}

export async function deleteCategory(token, id) {
  return api.delete(`catalog/categories/${id}/`, authConfig(token))
}
