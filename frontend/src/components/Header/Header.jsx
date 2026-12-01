import './Header.css'
import Button from '../Button/Button.jsx'

function Header({ favoriteCount, cartCount, user, onLogout }) {
  return (
    <header className="site-header" id="inicio">
      <div className="site-header__content">
        <a className="site-header__brand" href="#inicio">
          Cine Aurora
        </a>
        <nav className="site-header__navigation" aria-label="Navegación principal">
          <a href="#inicio">Inicio</a>
          <a href="#cartelera">Cartelera</a>
          <a href="#catalog">Tienda</a>
          <a href="#cart">Carrito ({cartCount})</a>
          {user && <a href="#orders">Mis pedidos</a>}
          <a href="#promociones">Promociones</a>
          <a href="#exams">Exámenes</a>
          <a href="#contacto">Contacto</a>
        </nav>
        <span className="site-header__favorites">
          <span aria-hidden="true">♥</span> Favoritas: {favoriteCount}
        </span>
        {user ? (
          <div className="site-header__account"><span>Hola, {user.first_name || user.username}</span><Button className="site-header__logout" variant="quiet" onClick={onLogout}>Salir</Button></div>
        ) : <a className="site-header__login" href="#login">Ingresar</a>}
      </div>
    </header>
  )
}

export default Header

