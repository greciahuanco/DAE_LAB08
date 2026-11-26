import { useEffect, useState } from 'react'
import Button from '../Button/Button.jsx'
import { apiError } from '../../api/client.js'
import { createProduct, getProduct, updateProduct } from '../../services/productService.js'

const emptyProduct = { name: '', description: '', price: '', stock: '0', category_id: '' }

export default function ProductForm({ token, productId, categories, onSaved, onCancel }) {
  const [values, setValues] = useState(emptyProduct)
  const [image, setImage] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(Boolean(productId))

  useEffect(() => {
    if (!productId) return
    getProduct(token, productId)
      .then((product) => setValues({ name: product.name, description: product.description, price: product.price, stock: String(product.stock), category_id: String(product.category.id) }))
      .catch((reason) => setError(apiError(reason)))
      .finally(() => setLoading(false))
  }, [token, productId])

  function change(event) {
    setValues({ ...values, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const body = new FormData()
    Object.entries(values).forEach(([key, value]) => body.append(key, value))
    if (image) body.append('image', image)
    try {
      if (productId) await updateProduct(token, productId, body)
      else await createProduct(token, body)
      onSaved()
    } catch (reason) {
      setError(apiError(reason))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p role="status">Cargando producto…</p>

  return (
    <form className="catalog-form stack" onSubmit={submit}>
      <div><label className="form-label" htmlFor="product-name">Nombre</label><input id="product-name" className="form-control" name="name" required value={values.name} onChange={change} /></div>
      <div><label className="form-label" htmlFor="product-description">Descripción</label><textarea id="product-description" className="form-control" name="description" rows="3" value={values.description} onChange={change} /></div>
      <div className="catalog-form__row">
        <div><label className="form-label" htmlFor="product-price">Precio (S/)</label><input id="product-price" className="form-control" name="price" type="number" min="0.01" step="0.01" required value={values.price} onChange={change} /></div>
        <div><label className="form-label" htmlFor="product-stock">Stock</label><input id="product-stock" className="form-control" name="stock" type="number" min="0" required value={values.stock} onChange={change} /></div>
      </div>
      <div><label className="form-label" htmlFor="product-category">Categoría</label><select id="product-category" className="form-control" name="category_id" required value={values.category_id} onChange={change}><option value="">Selecciona una categoría</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
      <div><label className="form-label" htmlFor="product-image">Imagen del producto</label><input id="product-image" className="form-control" type="file" accept="image/*" required={!productId} onChange={(event) => setImage(event.target.files[0] || null)} /></div>
      {error && <p role="alert" className="status-message status-message--error">{error}</p>}
      <div className="cluster"><Button type="submit" disabled={saving}>{saving ? 'Guardando…' : productId ? 'Guardar cambios' : 'Crear producto'}</Button><Button variant="secondary" onClick={onCancel}>Cancelar</Button></div>
    </form>
  )
}
