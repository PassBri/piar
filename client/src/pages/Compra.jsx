import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import MarcoVenta from '../components/MarcoVenta.jsx';
import { pesos, fechaLarga } from '../lib/pesos.js';

const NO_PASO = ['DECLINED', 'ERROR', 'VOIDED'];

export default function Compra() {
  const { ref } = useParams();
  const [q] = useSearchParams();
  const id = q.get('id'); // lo agrega Wompi al volver
  const [o, setO] = useState(null);
  const [error, setError] = useState('');
  const [vueltas, setVueltas] = useState(0);
  const espera = o?.estado === 'por_pagar' && !!id && !NO_PASO.includes(o.pago);

  useEffect(() => {
    document.title = 'Tu compra | PIAR';
    (id ? api.post(`/compras/${ref}/comprobar`, { id }) : api.get(`/compras/${ref}`)).then((r) => { setO(r); setError(''); })
      .catch((e) => { setError(e.message); api.get(`/compras/${ref}`).then((r) => setO((v) => v || r)).catch(() => {}); });
  }, [ref, id, vueltas]);
  // Con PSE la respuesta puede tardar minutos: se vuelve a preguntar cada vez más despacio.
  useEffect(() => {
    if (!espera || vueltas > 20) return undefined;
    const t = setTimeout(() => setVueltas((v) => v + 1), 5000 + vueltas * 2000);
    return () => clearTimeout(t);
  }, [espera, vueltas, o]);

  return (
    <MarcoVenta>
      {!o && !error && <p role="status">Buscando tu compra…</p>}
      {!o && error && <><h1>No pudimos abrir la compra</h1><p role="alert">{error}</p></>}
      {o && (
        <div className="venta-caja" aria-live="polite">
          {o.estado === 'pagada' && <><h1>Pago aprobado</h1><p>{o.colegio} ya puede usar PIAR hasta el {fechaLarga(o.hasta)}. Entra con el correo y la contraseña que escribiste al comprar.</p>
            <ol className="venta-pasos"><li>Entra y completa los datos en «Mi colegio».</li><li>En «Administración», crea los cursos y las cuentas de coordinación, orientación y docentes.</li><li>Antes de registrar a un estudiante, ten la autorización firmada de su familia.</li></ol></>}
          {o.estado === 'anulada' && <><h1>Compra anulada</h1><p>El pago fue devuelto y esta suscripción ya no está activa.</p></>}
          {espera && <><h1>Confirmando tu pago</h1><p role="status">Suele tardar unos segundos; con PSE, varios minutos. Esta página se actualiza sola. No pagues dos veces: si la cierras, el colegio se activa igual cuando se apruebe el pago.</p></>}
          {o.estado === 'por_pagar' && !espera && <><h1>Revisa y paga</h1>{NO_PASO.includes(o.pago) && <p className="mensaje-error" role="alert">El pago no se aprobó y no se cobró. Intenta de nuevo o usa otro medio.</p>}
            <p>El pago se hace en Laureado con Wompi: tarjeta, PSE o Nequi. Guarda esta página para volver cuando quieras.</p></>}
          <dl className="venta-datos">
            <div><dt>Colegio</dt><dd>{o.colegio}</dd></div>
            {o.nit && <div><dt>NIT</dt><dd>{o.nit}</dd></div>}
            <div><dt>Plan</dt><dd>{o.plan}, hasta {o.estudiantes} estudiantes</dd></div>
            <div><dt>Duración</dt><dd>{o.meses} meses</dd></div>
            <div><dt>Referencia</dt><dd>{o.ref}</dd></div>
            {o.medio && <div><dt>Medio</dt><dd>{o.medio}</dd></div>}
            {o.pagado_en && <div><dt>Fecha del pago</dt><dd>{fechaLarga(o.pagado_en)}</dd></div>}
            <div className="venta-total"><dt>Total</dt><dd>{pesos(o.valor)}</dd></div>
          </dl>
          {error && <p className="mensaje-error" role="alert">{error}</p>}
          <p className="venta-acciones">
            {o.estado === 'por_pagar' && !espera && <a className="btn venta-seguir" href={o.pagar}>Ir a pagar {pesos(o.valor)}</a>}
            {o.estado === 'pagada' && <Link className="btn venta-seguir" to="/login">Entrar a PIAR</Link>}
            <button type="button" className="btn sec" onClick={() => window.print()}>Imprimir o guardar en PDF</button>
          </p>
          <p className="venta-nota">Este resumen no es una factura electrónica.</p>
        </div>
      )}
    </MarcoVenta>
  );
}
