import { useState } from 'react'
import Button from '../Button/Button.jsx'
import { apiError } from '../../api/client.js'
import { login } from '../../services/authService.js'
import './LoginPage.css'

export default function LoginPage({ onLogin }) {
  const [values, setValues] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function change(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const session = await login(values.username.trim(), values.password)
      onLogin(session)
    } catch (reason) {
      setError(apiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container account-page">
      <a href="#catalog">Volver a la tienda</a>
      <h1>Iniciar sesión</h1>
      <p>Ingresa para confirmar pedidos y consultar tus compras.</p>
      <form className="account-form stack" onSubmit={submit}>
        <div>
          <label className="form-label" htmlFor="login-username">Usuario</label>
          <input className="form-control" id="login-username" name="username" autoComplete="username" required value={values.username} onChange={change} />
        </div>
        <div>
          <label className="form-label" htmlFor="login-password">Contraseña</label>
          <input className="form-control" id="login-password" name="password" type="password" autoComplete="current-password" required value={values.password} onChange={change} />
        </div>
        {error && <p className="status-message status-message--error" role="alert">{error}</p>}
        <Button type="submit" disabled={submitting}>{submitting ? 'Ingresando…' : 'Ingresar'}</Button>
      </form>
    </main>
  )
}
