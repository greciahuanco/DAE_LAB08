import Button from '../Button/Button.jsx'
import './CartPage.css'

function formatMoney(value) {
  return Number(value).toFixed(2)
}

export default function CartPage({ items, user, error, submitting, notice, onQuantityChange, onRemove, onCheckout }) {
  const provisionalTotal = items.reduce((total, item) => total + Number(item.price) * item.quantity, 0)

  return (
    <main className="container cart-page">
      <h1>Carrito de compras</h1>
      {notice && <p className="status-message" role="status">{notice}</p>}
      {error && <p className="status-message status-message--error" role="alert">{error}</p>}
      {items.length === 0 ? (
        <div className="cart-empty"><p>Tu carrito está vacío.</p><a href="#catalog">Volver a la tienda</a></div>
      ) : (
        <div className="cart-layout">
          <div className="cart-lines">
            {items.map((item) => (
              <article className="cart-line" key={item.id}>
                <img src={item.image} alt={item.name} />
                <div className="cart-line__details">
                  <p className="cart-line__category">{item.category?.name}</p>
                  <h2><a href={`#product/${item.id}`}>{item.name}</a></h2>
                  <p>S/ {formatMoney(item.price)} por unidad</p>
                  <label className="form-label" htmlFor={`quantity-${item.id}`}>Cantidad</label>
                  <input className="form-control cart-line__quantity" id={`quantity-${item.id}`} type="number" min="1" max={item.stock} value={item.quantity} onChange={(event) => onQuantityChange(item.id, Number(event.target.value))} />
                  <p>Subtotal: <strong>S/ {formatMoney(Number(item.price) * item.quantity)}</strong></p>
                </div>
                <Button variant="secondary" onClick={() => onRemove(item.id)}>Quitar</Button>
              </article>
            ))}
          </div>
          <aside className="cart-summary">
            <h2>Resumen</h2>
            <p>Total provisional <strong>S/ {formatMoney(provisionalTotal)}</strong></p>
            <p className="text-muted">El total y el stock se confirman en el servidor al crear el pedido.</p>
            {user ? (
              <Button onClick={onCheckout} disabled={submitting}>{submitting ? 'Procesando pedido…' : 'Confirmar pedido'}</Button>
            ) : (
              <Button onClick={() => { sessionStorage.setItem('dae-auth-return-to', '#cart'); window.location.hash = 'login' }}>Iniciar sesión para comprar</Button>
            )}
          </aside>
        </div>
      )}
    </main>
  )
}
