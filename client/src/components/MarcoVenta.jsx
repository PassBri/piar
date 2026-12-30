import { Link } from 'react-router-dom';
import icono from '../assets/icono-app.png';

// Marco de las páginas públicas de compra.
export default function MarcoVenta({ children }) {
  return (
    <div className="venta">
      <header className="venta-barra">
        <Link to="/planes" className="venta-marca"><img src={icono} alt="" /> PIAR para colegios</Link>
        <Link to="/login" className="btn sec">Entrar</Link>
      </header>
      <main>{children}</main>
      <footer className="venta-pie">
        <Link to="/privacidad">Privacidad</Link><Link to="/terminos">Términos</Link><Link to="/soporte">Soporte</Link>
        <a href="https://laureado.co/piar">Conocer PIAR</a>
      </footer>
    </div>
  );
}
