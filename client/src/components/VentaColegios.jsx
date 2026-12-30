import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { pesos, fechaLarga } from '../lib/pesos.js';

const ESTADOS = { por_pagar: 'Por pagar', pagada: 'Pagada', anulada: 'Anulada' };

// Venta de PIAR a colegios: precios, interruptor y compras. Solo el administrador general.
export default function VentaColegios() {
  const [d, setD] = useState(null);
  const [precios, setPrecios] = useState({});
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const cargar = () => api.get('/compras').then((r) => { setD(r); setPrecios(Object.fromEntries(r.planes.map((p) => [p.id, String(p.precio)]))); }).catch((e) => setError(e.message));
  useEffect(() => { cargar(); }, []);
  async function hacer(tarea, mensaje) {
    setError(''); setOk('');
    try { const r = await tarea(); await cargar(); setOk(typeof mensaje === 'function' ? mensaje(r) : mensaje); } catch (e) { setError(e.message); }
  }
  const guardar = (abierta) => hacer(() => api.put('/compras/venta', { abierta, precios }), abierta ? 'La venta está abierta.' : 'Cambios guardados. La venta está cerrada.');
  function abrir() {
    if (window.confirm('¿Abrir la venta a colegios?\n\nCada colegio que pague podrá registrar estudiantes reales. Antes deben estar listos el acuerdo con los colegios, la autorización de las familias y las copias de seguridad.')) guardar(true);
  }
  function aprobar(c) {
    const numero = window.prompt(`Confirma que ya viste ${pesos(c.valor)} de ${c.colegio} en tu cuenta.\n\nEscribe el número de la transferencia:`);
    if (numero && numero.trim()) hacer(() => api.post(`/compras/${c.ref}/aprobar`, { numero }), `${c.colegio} quedó activo.`);
  }
  if (!d) return error ? <div className="mensaje-error">{error}</div> : null;
  return (
    <div className="card">
      <h2>Venta a colegios</h2>
      <p>{d.abierta ? 'La venta está abierta en piar.laureado.co/planes.' : 'La venta está cerrada. La página de planes dice «Próximamente».'}</p>
      <div className="fila">
        {d.planes.map((p) => (
          <div className="campo" key={p.id}><label htmlFor={`p-${p.id}`}>Plan {p.nombre}, hasta {p.estudiantes} estudiantes (pesos al año)</label>
            <input id={`p-${p.id}`} inputMode="numeric" value={precios[p.id] || ''} onChange={(e) => setPrecios({ ...precios, [p.id]: e.target.value.replace(/\D/g, '') })} /></div>
        ))}
      </div>
      <button type="button" className="btn" onClick={() => guardar(d.abierta)}>Guardar precios</button>{' '}
      {d.abierta ? <button type="button" className="btn sec" onClick={() => guardar(false)}>Cerrar la venta</button> : <button type="button" className="btn sec" onClick={abrir}>Abrir la venta</button>}
      {error && <div className="mensaje-error" role="alert">{error}</div>}
      {ok && <div role="status" style={{ color: 'var(--ok)', fontSize: 14, marginTop: 8 }}>{ok}</div>}
      <h3 style={{ marginTop: 22 }}>Compras</h3>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Colegio</th><th>Quién compró</th><th>Plan y valor</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {d.compras.map((c) => (
              <tr key={c.ref}>
                <td>{c.colegio}{c.nit && <><br /><small>NIT {c.nit}</small></>}</td>
                <td>{c.nombres}<br /><small>{c.correo}{c.celular && ` · ${c.celular}`}</small></td>
                <td>{d.planes.find((p) => p.id === c.plan)?.nombre || c.plan}<br /><small>{pesos(c.valor)}</small></td>
                <td>{ESTADOS[c.estado]}<br /><small>{c.estado === 'pagada' ? `${c.medio}, ${fechaLarga(c.pagado_en)}` : fechaLarga(c.creado_en)}</small>
                  {c.estado === 'pagada' && c.usuarios === 0 && <><br /><small style={{ color: 'var(--error)' }}>Sin cuenta: ese correo ya existía. Crea una abajo.</small></>}</td>
                <td>{c.estado === 'por_pagar' && <>
                  <button type="button" className="btn sec sm" onClick={() => hacer(() => api.post(`/compras/${c.ref}/comprobar`, {}), (r) => (r.estado === 'pagada' ? `${c.colegio} quedó activo.` : 'Wompi todavía no reporta ese pago.'))}>Comprobar en Wompi</button>{' '}
                  <button type="button" className="btn sec sm" onClick={() => aprobar(c)}>Recibí transferencia</button></>}</td>
              </tr>
            ))}
            {!d.compras.length && <tr><td colSpan="5">Todavía no hay compras.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
