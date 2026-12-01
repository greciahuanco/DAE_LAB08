import { useEffect, useState } from 'react'
import Button from '../Button/Button.jsx'
import { apiError } from '../../api/client.js'
import { getProduct } from '../../services/productService.js'
import './ProductDetailPage.css'

export default function ProductDetailPage({ productId, token, onAddToCart }) {
  const [product, setProduct] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    getProduct(token, productId)
      .then((data) => {
        if (active) setProduct(data)
      })
      .catch((reason) => {
        if (active) setError(apiError(reason))
      })
      .finally(() => {
        if (active) setStatus('success')
      })
    return () => { active = false }
  }, [productId, token])

  if (status === 'loading') return <main className="container product-detail"><p role="status">Cargando producto…</p></main>
  if (error || !product) return <main className="container product-detail"><p className="status-message status-message--error" role="alert">{error || 'No se encontró el producto.'}</p><a href="#catalog">Volver al catálogo</a></main>

  return (
    <main className="container product-detail">
      <a href="#catalog">Volver al catálogo</a>
      <article className="product-detail__card">
        <img src={product.image} alt={product.name} />
        <div className="stack">
          <p className="product-card__category">{product.category.name}</p>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          <strong>S/ {product.price}</strong>
          <p>Stock disponible: {product.stock}</p>
          {notice && <p role="status">{notice}</p>}
          <Button disabled={product.stock < 1} onClick={() => { onAddToCart(product); setNotice('Producto agregado al carrito.') }}>Agregar al carrito</Button>
        </div>
      </article>
    </main>
  )
}
