import { useEffect, useMemo, useState } from 'react'
import Button from '../Button/Button.jsx'
import { apiError } from '../../api/client.js'
import { listCategories } from '../../services/categoryService.js'
import { deleteProduct, listProducts } from '../../services/productService.js'
import ProductForm from './ProductForm.jsx'
import './CatalogPage.css'

export default function CatalogPage({ route, token, onAddToCart }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [retry, setRetry] = useState(0)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const routeParts = route.split('/')
  const productId = routeParts[1] === 'edit' ? routeParts[2] : null
  const creating = routeParts[1] === 'new' || Boolean(productId)

  useEffect(() => {
    let active = true
    Promise.all([listProducts(token), listCategories(token)])
      .then(([nextProducts, nextCategories]) => {
        if (active) {
          setProducts(nextProducts)
          setCategories(nextCategories)
          setError('')
          setStatus('success')
        }
      })
      .catch((reason) => {
        if (active) {
          setError(apiError(reason))
          setStatus('error')
        }
      })
    return () => { active = false }
  }, [token, retry])

  const visibleProducts = useMemo(() => selectedCategory === 'all'
    ? products
    : products.filter((product) => String(product.category.id) === selectedCategory), [products, selectedCategory])

  function refresh() {
    setError('')
    setStatus('loading')
    setRetry((value) => value + 1)
  }

  async function removeProduct(product) {
    if (!window.confirm(`¿Eliminar «${product.name}»?`)) return
    setDeletingId(product.id)
    setDeleteError('')
    try {
      await deleteProduct(token, product.id)
      setProducts((current) => current.filter((item) => item.id !== product.id))
    } catch (reason) {
      setDeleteError(apiError(reason))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <main className="container catalog-page">
      <div className="cluster catalog-page__top"><a href="#inicio">Volver a la cartelera</a></div>
      <h1>{creating ? productId ? 'Editar producto' : 'Agregar producto' : 'Catálogo de productos'}</h1>
      {creating && !token ? (
        <div className="stack"><p>Inicia sesión para administrar productos.</p><a href="#login">Ir al ingreso</a></div>
      ) : creating ? (
        <ProductForm token={token} productId={productId} categories={categories} onSaved={() => { refresh(); window.location.hash = 'catalog' }} onCancel={() => { window.location.hash = 'catalog' }} />
      ) : (
        <>
          <div className="catalog-toolbar">
            <div className="cluster"><label className="form-label" htmlFor="category-filter">Filtrar por categoría</label><select id="category-filter" className="form-control" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}><option value="all">Todas las categorías</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
            <div className="cluster">{token && <Button onClick={() => { window.location.hash = 'catalog/new' }}>Agregar producto</Button>}<Button variant="secondary" onClick={refresh} disabled={status === 'loading'}>Actualizar</Button></div>
          </div>
          {status === 'loading' && <div className="catalog-state" role="status"><p>Cargando catálogo…</p><div className="catalog-skeleton"><span /><span /><span /></div></div>}
          {status === 'error' && <div className="stack"><p role="alert" className="status-message status-message--error">{error}</p><Button variant="secondary" onClick={refresh}>Reintentar</Button></div>}
          {deleteError && <p role="alert" className="status-message status-message--error">{deleteError}</p>}
          {status === 'success' && (visibleProducts.length ? <div className="product-grid">{visibleProducts.map((product) => <article className="product-card" key={product.id}><a className="product-card__image-link" href={`#product/${product.id}`} aria-label={`Ver ${product.name}`}><img src={product.image} alt={product.name} /></a><div className="product-card__body"><p className="product-card__category">{product.category.name}</p><h2><a href={`#product/${product.id}`}>{product.name}</a></h2><p>{product.description}</p><strong>S/ {product.price}</strong><span className="product-card__stock">Stock: {product.stock}</span><div className="cluster">{token ? <><Button variant="secondary" onClick={() => { window.location.hash = `catalog/edit/${product.id}` }}>Editar</Button><Button variant="secondary" disabled={deletingId !== null} onClick={() => removeProduct(product)}>{deletingId === product.id ? 'Eliminando…' : 'Eliminar'}</Button></> : <Button onClick={() => onAddToCart(product)} disabled={product.stock < 1}>Agregar al carrito</Button>}</div></div></article>)}</div> : <p role="status">No hay productos en esta categoría.</p>)}
        </>
      )}
    </main>
  )
}
