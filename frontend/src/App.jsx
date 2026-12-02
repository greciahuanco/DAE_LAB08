import { useEffect, useState } from 'react'
import ExamsPage from './components/ExamsPage/ExamsPage.jsx'
import CatalogPage from './components/CatalogPage/CatalogPage.jsx'
import CartPage from './components/CartPage/CartPage.jsx'
import Footer from './components/Footer/Footer.jsx'
import Header from './components/Header/Header.jsx'
import Hero from './components/Hero/Hero.jsx'
import LoginPage from './components/LoginPage/LoginPage.jsx'
import MovieList from './components/MovieList/MovieList.jsx'
import OrdersPage from './components/OrdersPage/OrdersPage.jsx'
import ProductDetailPage from './components/ProductDetailPage/ProductDetailPage.jsx'
import PremieresSection from './components/PremieresSection/PremieresSection.jsx'
import { movies } from './data/movies.js'
import { useDebounce } from './hooks/useDebounce.js'
import { apiError, restoreSession, setSession, clearSession } from './api/client.js'
import { createOrder } from './services/orderService.js'
import { logout } from './services/authService.js'
import './styles/favorite-notice.css'

const searchDelay = 400
const favoritesStorageKey = 'cine-aurora-favorites'
const cartStorageKey = 'cine-aurora-cart'
const authReturnKey = 'dae-auth-return-to'

function readStorage(key, fallback) {
  try {
    const saved = window.localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function loadFavoriteMovies() {
  const favorites = readStorage(favoritesStorageKey, [])
  return Array.isArray(favorites) ? favorites : []
}

function loadCart() {
  const items = readStorage(cartStorageKey, [])
  return Array.isArray(items)
    ? items.filter((item) => item && Number.isInteger(item.id) && Number.isInteger(item.quantity) && item.quantity > 0)
    : []
}

function App() {
  const [route, setRoute] = useState(() => window.location.hash)
  const [favoriteMovies, setFavoriteMovies] = useState(loadFavoriteMovies)
  const [favoriteNotice, setFavoriteNotice] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [user, setUser] = useState(restoreSession)
  const [cart, setCart] = useState(loadCart)
  const [cartNotice, setCartNotice] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false)
  const [lastOrder, setLastOrder] = useState(null)
  const debouncedSearchText = useDebounce(searchText, searchDelay)
  const favoriteCount = favoriteMovies.length
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)

  useEffect(() => {
    function updateRoute() {
      setRoute(window.location.hash)
    }

    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    window.localStorage.setItem(favoritesStorageKey, JSON.stringify(favoriteMovies))
  }, [favoriteMovies])

  useEffect(() => {
    window.localStorage.setItem(cartStorageKey, JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    if (!favoriteNotice && !cartNotice) return
    const timer = window.setTimeout(() => {
      setFavoriteNotice(null)
      setCartNotice('')
    }, 3500)
    return () => window.clearTimeout(timer)
  }, [favoriteNotice, cartNotice])

  useEffect(() => {
    const needsIdentity = route === '#orders' || route.startsWith('#catalog/new') || route.startsWith('#catalog/edit/')
    if (needsIdentity && !user) {
      window.sessionStorage.setItem(authReturnKey, route)
      window.location.hash = 'login'
    }
  }, [route, user])

  useEffect(() => {
    function handleExpiredSession() {
      if (route === '#orders' || route === '#cart' || route.startsWith('#catalog/')) {
        window.sessionStorage.setItem(authReturnKey, route)
      }
      setUser(null)
      setLastOrder(null)
      window.location.hash = 'login'
    }
    window.addEventListener('dae-session-expired', handleExpiredSession)
    return () => window.removeEventListener('dae-session-expired', handleExpiredSession)
  }, [route])

  function handleSearchChange(event) {
    setSearchText(event.target.value)
  }

  function handleClearSearch() {
    setSearchText('')
  }

  function toggleFavorite(movie) {
    const isFavorite = favoriteMovies.some((favoriteMovie) => favoriteMovie.id === movie.id)
    const nextFavorites = isFavorite
      ? favoriteMovies.filter((favoriteMovie) => favoriteMovie.id !== movie.id)
      : [...favoriteMovies, movie]

    setFavoriteMovies(nextFavorites)
    setFavoriteNotice({
      message: isFavorite
        ? `Quitaste «${movie.title}» de tus favoritas`
        : `Agregaste «${movie.title}» a tus favoritas`,
    })
  }

  function handleShowMovies() {
    document.getElementById('movie-list-title')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  function addToCart(product) {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (existing && existing.quantity >= product.stock) {
        setCartNotice(`No puedes agregar más unidades de ${product.name}; revisa el stock disponible.`)
        return current
      }
      setCartNotice(`${product.name} se agregó al carrito.`)
      if (existing) {
        return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1, stock: product.stock } : item)
      }
      return [...current, { ...product, quantity: 1 }]
    })
    setCheckoutError('')
  }

  function changeCartQuantity(productId, quantity) {
    setCart((current) => current.map((item) => item.id === productId
      ? { ...item, quantity: Math.max(1, Math.min(item.stock, quantity || 1)) }
      : item))
    setCheckoutError('')
  }

  function removeFromCart(productId) {
    setCart((current) => current.filter((item) => item.id !== productId))
    setCheckoutError('')
  }

  async function placeOrder() {
    if (!user) {
      window.sessionStorage.setItem(authReturnKey, '#cart')
      window.location.hash = 'login'
      return
    }
    setCheckoutSubmitting(true)
    setCheckoutError('')
    try {
      const order = await createOrder(cart.map((item) => ({ product_id: item.id, quantity: item.quantity })))
      setLastOrder(order)
      setCart([])
      setCartNotice('')
      window.location.hash = 'orders'
    } catch (reason) {
      setCheckoutError(apiError(reason))
    } finally {
      setCheckoutSubmitting(false)
    }
  }

  function handleLogin(session) {
    setSession(session)
    setUser(session.user)
    const destination = window.sessionStorage.getItem(authReturnKey) || '#catalog'
    window.sessionStorage.removeItem(authReturnKey)
    window.location.hash = destination.replace(/^#/, '')
  }

  function handleLogout() {
    void logout().catch(() => clearSession())
    setUser(null)
    setLastOrder(null)
    window.location.hash = 'inicio'
  }

  const productMatch = route.match(/^#product\/(\d+)$/)
  const catalogRoute = route.startsWith('#catalog') ? route.replace('#catalog', 'catalog') : ''

  return (
    <>
      <Header favoriteCount={favoriteCount} cartCount={cartCount} user={user} onLogout={handleLogout} />
      {route.startsWith('#catalog') ? (
        <CatalogPage route={catalogRoute} isStaff={Boolean(user?.is_staff)} onAddToCart={addToCart} />
      ) : route === '#login' ? (
        <LoginPage onLogin={handleLogin} />
      ) : route === '#cart' ? (
        <CartPage
          items={cart}
          user={user}
          error={checkoutError}
          submitting={checkoutSubmitting}
          notice={cartNotice}
          onQuantityChange={changeCartQuantity}
          onRemove={removeFromCart}
          onCheckout={placeOrder}
        />
      ) : route === '#orders' && user ? (
        <OrdersPage lastOrder={lastOrder} />
      ) : productMatch ? (
        <ProductDetailPage productId={productMatch[1]} onAddToCart={addToCart} />
      ) : route === '#exams' || route === '#exams/new' ? (
        <ExamsPage creating={route === '#exams/new'} />
      ) : (
        <main id="cartelera">
          <Hero
            movie={movies[0]}
            searchValue={searchText}
            onSearchChange={handleSearchChange}
            onClearSearch={handleClearSearch}
            onShowMovies={handleShowMovies}
          />
          <PremieresSection />
          <MovieList
            movies={movies}
            favoriteMovies={favoriteMovies}
            onToggleFavorite={toggleFavorite}
            searchText={debouncedSearchText}
          />
        </main>
      )}
      <Footer />
      <div className="favorite-notice" role="status">
        {favoriteNotice && <p>{favoriteNotice.message}</p>}
      </div>
    </>
  )
}

export default App
