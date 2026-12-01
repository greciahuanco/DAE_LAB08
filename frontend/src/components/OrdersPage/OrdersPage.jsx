import { useEffect, useState } from 'react'
import Button from '../Button/Button.jsx'
import { apiError } from '../../api/client.js'
import { listMyOrders } from '../../services/orderService.js'
import './OrdersPage.css'

const statusLabels = {
  created: 'Creado',
  paid: 'Pagado',
  prepared: 'Preparado',
  shipped: 'Enviado',
  delivered: 'Entregado',
}

export default function OrdersPage({ token, lastOrder }) {
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    listMyOrders(token)
      .then((data) => {
        if (active) {
          setOrders(data)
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
  }, [token, retry, lastOrder])

  return (
    <main className="container orders-page">
      <h1>Mis pedidos</h1>
      {lastOrder && <p className="status-message" role="status">Pedido #{lastOrder.id} creado correctamente.</p>}
      {status === 'loading' && <p role="status">Cargando tus pedidos…</p>}
      {status === 'error' && <div className="stack"><p className="status-message status-message--error" role="alert">{error}</p><Button variant="secondary" onClick={() => { setStatus('loading'); setRetry((value) => value + 1) }}>Reintentar</Button></div>}
      {status === 'success' && orders.length === 0 && <p>Aún no tienes pedidos.</p>}
      {status === 'success' && orders.length > 0 && (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-card__header"><div><h2>Pedido #{order.id}</h2><p>{new Date(order.created_at).toLocaleString('es-PE')}</p></div><span className="order-status">{statusLabels[order.status] || order.status}</span></div>
              <ul>
                {order.items.map((item) => <li key={item.id}>{item.quantity} × {item.product_name} — S/ {Number(item.line_total).toFixed(2)}</li>)}
              </ul>
              <p className="order-card__total">Total confirmado por el servidor: <strong>S/ {Number(order.total).toFixed(2)}</strong></p>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
