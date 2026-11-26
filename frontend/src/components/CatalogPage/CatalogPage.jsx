import { useEffect, useMemo, useState } from 'react'
import Button from '../Button/Button.jsx'
import { apiError } from '../../api/client.js'
import { listCategories } from '../../services/categoryService.js'
import { deleteProduct, listProducts } from '../../services/productService.js'
import ProductForm from './ProductForm.jsx'
import './CatalogPage.css'

const tokenKey = 'dae-lab13-token'

export default function CatalogPage({ route }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey) || '')
  const [tokenInput, setTokenInput] = useState('')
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
    if (!token) return
    setStatus('loading')
    Promise.all([listProducts(token), listCategories(token)])
      .then(([nextProducts, nextCategories]) => {
        setProducts(nextProducts)
        setCategories(nextCategories)
        setStatus('success')
      })
      .catch((reason) => {
        setError(apiError(reason))
        setStatus('error')
      })
  }, [token, retry])

  const visibleProducts = useMemo(() => selectedCategory === 'all'
    ? products
    : products.filter((product) => String(product.category.id) === selectedCategory), [products, selectedCategory])

  function connect(event) {
    event.preventDefault()
    const nextToken = tokenInput.trim()
    if (!nextToken) return
    sessionStorage.setItem(tokenKey, nextToken)
    setToken(nextToken)
    setTokenInput('')
  }

  function disconnect() {
    sessionStorage.removeItem(tokenKey)
    setToken('')
    setProducts([])
    setCategories([])
  }

  function refresh() {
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
      <div className="cluster catalog-page__top"><a href="#inicio">Volver a la cartelera</a>{token && <Button variant="secondary" onClick={disconnect}>Desconectar API</Button>}</div>
      <h1>{creating ? productId ? 'Editar producto' : 'Agregar producto' : 'Catálogo de productos'}</h1>
      {!token ? (
        <form className="catalog-connect stack" onSubmit={connect}>
          <div><label className="form-label" htmlFor="catalog-token">Token de Django</label><input id="catalog-token" className="form-control" type="password" required value={tokenInput} onChange={(event) => setTokenInput(event.target.value)} /></div>
          <Button type="submit">Conectar catálogo</Button>
        </form>
      ) : creating ? (
        <ProductForm token={token} productId={productId} categories={categories} onSaved={() => { refresh(); window.location.hash = 'catalog' }} onCancel={() => { window.location.hash = 'catalog' }} />
      ) : (
        <>
          <div className="catalog-toolbar">
            <div className="cluster"><label className="form-label" htmlFor="category-filter">Filtrar por categoría</label><select id="category-filter" className="form-control" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}><option value="all">Todas las categorías</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
            <div className="cluster"><Button onClick={() => { window.location.hash = 'catalog/new' }}>Agregar producto</Button><Button variant="secondary" onClick={refresh} disabled={status === 'loading'}>Actualizar</Button></div>
          </div>
          {status === 'loading' && <div className="catalog-state" role="status"><p>Cargando catálogo…</p><div className="catalog-skeleton"><span /><span /><span /></div></div>}
          {status === 'error' && <div className="stack"><p role="alert" className="status-message status-message--error">{error}</p><Button variant="secondary" onClick={refresh}>Reintentar</Button></div>}
          {deleteError && <p role="alert" className="status-message status-message--error">{deleteError}</p>}
          {status === 'success' && (visibleProducts.length ? <div className="product-grid">{visibleProducts.map((product) => <article className="product-card" key={product.id}><img src={product.image} alt={product.name} /><div className="product-card__body"><p className="product-card__category">{product.category.name}</p><h2>{product.name}</h2><p>{product.description}</p><strong>S/ {product.price}</strong><span className="product-card__stock">Stock: {product.stock}</span><div className="cluster"><Button variant="secondary" onClick={() => { window.location.hash = `catalog/edit/${product.id}` }}>Editar</Button><Button variant="secondary" disabled={deletingId !== null} onClick={() => removeProduct(product)}>{deletingId === product.id ? 'Eliminando…' : 'Eliminar'}</Button></div></div></article>)}</div> : <p role="status">No hay productos en esta categoría.</p>)}
        </>
      )}
    </main>
  )
}
