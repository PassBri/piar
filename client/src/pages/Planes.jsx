import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import MarcoVenta from '../components/MarcoVenta.jsx';
import TarjetasPlanes from '../components/TarjetasPlanes.jsx';
import { pesos } from '../lib/pesos.js';

const CUENTAS = [
  ['Rector o administrador', 'Crea las cuentas, los cursos y las áreas. Ve todo el colegio.'],
  ['Coordinador y orientador', 'Llevan el proceso de cada estudiante, incluidos los casos reservados.'],
  ['Docentes', 'Llenan los ajustes de los estudiantes y las áreas que tienen a cargo.'],
  ['Familias', 'Ven solo el expediente de su hijo o hija.'],
];

export default function Planes() {
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [lugares, setLugares] = useState([]);
  const [plan, setPlan] = useState('inicial');
  const [f, setF] = useState({ colegio: '', nit: '', codigo_dane: '', departamento: '', municipio: '', nombres: '', cargo: 'rector', correo: '', celular: '', clave: '', acepto: false });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const poner = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  useEffect(() => {
    document.title = 'Planes para colegios | PIAR';
    api.get('/compras/planes').then(setDatos).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (datos?.abierta) api.get('/compras/municipios').then(setLugares).catch((e) => setError(e.message)); }, [datos]);
  const municipios = useMemo(() => lugares.find((d) => d.codigo === f.departamento)?.municipios || [], [lugares, f.departamento]);
  const elegido = datos?.planes.find((p) => p.id === plan);

  async function enviar(e) {
    e.preventDefault();
    setError(''); setEnviando(true);
    try {
      const { departamento, ...resto } = f;
      const { ref } = await api.post('/compras', { ...resto, plan });
      navigate(`/compra/${ref}`);
    } catch (err) { setError(err.message); setEnviando(false); }
  }

  return (
    <MarcoVenta>
      <h1>PIAR para tu colegio</h1>
      <p className="venta-intro">El Plan Individual de Ajustes Razonables de cada estudiante, en un solo lugar: lo llenan docentes, orientación y familia, se le hace seguimiento y se imprime. Se paga una vez al año, según cuántos estudiantes tengan PIAR.</p>
      {!datos && !error && <p>Cargando…</p>}
      {datos && <TarjetasPlanes planes={datos.planes} elegido={plan} onElegir={setPlan} />}

      <section>
        <h2>Las cuentas del colegio</h2>
        <p>Todos los planes traen cuentas sin límite. Al pagar queda lista la tuya, y con ella creas las demás.</p>
        <dl className="venta-cuentas">{CUENTAS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
      </section>

      {datos && !datos.abierta && (
        <section className="venta-caja">
          <h2>Todavía no está a la venta</h2>
          <p>Si tu colegio quiere conocer PIAR, escríbenos y te contamos.</p>
          <a className="btn" href="https://laureado.co/preguntas#contacto">Escribirnos</a>
        </section>
      )}

      {datos?.abierta && (
        <form className="venta-caja" onSubmit={enviar}>
          <h2>Datos del colegio</h2>
          <div className="campo"><label htmlFor="v-col">Nombre del colegio</label><input id="v-col" value={f.colegio} onChange={poner('colegio')} maxLength={200} required /></div>
          <div className="fila">
            <div className="campo"><label htmlFor="v-dep">Departamento</label>
              <select id="v-dep" value={f.departamento} onChange={(e) => { const d = lugares.find((x) => x.codigo === e.target.value); setF({ ...f, departamento: e.target.value, municipio: d?.municipios.length === 1 ? d.municipios[0][0] : '' }); }} required>
                <option value="">Elige uno</option>{lugares.map((d) => <option key={d.codigo} value={d.codigo}>{d.nombre}</option>)}
              </select></div>
            <div className="campo"><label htmlFor="v-mun">Municipio</label>
              <select id="v-mun" value={f.municipio} onChange={poner('municipio')} disabled={!f.departamento} required>
                <option value="">Elige uno</option>{municipios.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select></div>
          </div>
          <div className="fila">
            <div className="campo"><label htmlFor="v-nit">NIT (opcional)</label><input id="v-nit" value={f.nit} onChange={poner('nit')} maxLength={30} /></div>
            <div className="campo"><label htmlFor="v-dane">Código DANE (opcional)</label><input id="v-dane" value={f.codigo_dane} onChange={poner('codigo_dane')} inputMode="numeric" maxLength={20} /></div>
          </div>
          <h2>Tu cuenta</h2>
          <div className="fila">
            <div className="campo"><label htmlFor="v-nom">Nombre completo</label><input id="v-nom" value={f.nombres} onChange={poner('nombres')} autoComplete="name" maxLength={160} required /></div>
            <div className="campo"><label htmlFor="v-car">Cargo</label>
              <select id="v-car" value={f.cargo} onChange={poner('cargo')}><option value="rector">Rector o rectora</option><option value="administrador">Otra persona autorizada por el colegio</option></select></div>
          </div>
          <div className="fila">
            <div className="campo"><label htmlFor="v-cor">Correo</label><input id="v-cor" type="email" value={f.correo} onChange={poner('correo')} autoComplete="email" maxLength={160} required /></div>
            <div className="campo"><label htmlFor="v-cel">Celular</label><input id="v-cel" type="tel" value={f.celular} onChange={poner('celular')} autoComplete="tel" maxLength={20} required /></div>
          </div>
          <div className="campo"><label htmlFor="v-cla">Contraseña</label><input id="v-cla" type="password" value={f.clave} onChange={poner('clave')} autoComplete="new-password" minLength={8} aria-describedby="v-cla-a" required />
            <small id="v-cla-a">De 8 caracteres o más, con letras y números. La usarás para entrar cuando el pago quede aprobado.</small></div>
          <label className="venta-acepto"><input type="checkbox" checked={f.acepto} onChange={poner('acepto')} required />
            <span>Actúo con autorización del colegio, acepto los <Link to="/terminos" target="_blank">términos</Link> y autorizo el <Link to="/privacidad" target="_blank">tratamiento de mis datos</Link>.</span></label>
          {error && <div className="mensaje-error" role="alert">{error}</div>}
          <button className="btn venta-seguir" disabled={enviando}>{enviando ? 'Un momento…' : `Continuar al pago, ${pesos(elegido.precio)}`}</button>
        </form>
      )}
      {error && !datos?.abierta && <div className="mensaje-error" role="alert">{error}</div>}
    </MarcoVenta>
  );
}
