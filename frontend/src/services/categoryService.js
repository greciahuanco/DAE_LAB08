import api from '../api/client.js'

export async function listCategories() {
  const { data } = await api.get('catalog/categories/')
  return data.results || data
}

export async function getCategory(id) {
  const { data } = await api.get(`catalog/categories/${id}/`)
  return data
}

export async function createCategory(values) {
  const { data } = await api.post('catalog/categories/', values)
  return data
}

export async function updateCategory(id, values) {
  const { data } = await api.patch(`catalog/categories/${id}/`, values)
  return data
}

export async function deleteCategory(id) {
  return api.delete(`catalog/categories/${id}/`)
}
