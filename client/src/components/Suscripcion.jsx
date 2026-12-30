import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import TarjetasPlanes from './TarjetasPlanes.jsx';
import { fechaLarga } from '../lib/pesos.js';

// Suscripción del colegio, en «Mi colegio». Solo para colegios que compraron PIAR.
export default function Suscripcion({ inst, puede }) {
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [plan, setPlan] = useState(inst.licencia_plan || 'inicial');
  const [error, setError] = useState('');
  useEffect(() => { if (puede) api.get('/compras/planes').then(setDatos).catch(() => {}); }, [puede]);
  const hasta = String(inst.licencia_hasta).slice(0, 10);
  const vencida = hasta < new Date().toISOString().slice(0, 10);
  async function renovar() {
    setError('');
    try { navigate(`/compra/${(await api.post('/compras/renovar', { plan })).ref}`); } catch (e) { setError(e.message); }
  }
  return (
    <div className="card">
      <h2>Suscripción</h2>
      <p>{vencida ? `Venció el ${fechaLarga(hasta)}. El colegio puede consultar e imprimir todo, pero no hacer cambios.` : `Activa hasta el ${fechaLarga(hasta)}, para ${inst.licencia_estudiantes} estudiantes.`}</p>
      {puede && datos?.abierta && <>
        <p>Al renovar se suma un año{vencida ? ' desde hoy' : ' al que ya tienes'}.</p>
        <TarjetasPlanes planes={datos.planes} elegido={plan} onElegir={setPlan} />
        {error && <div className="mensaje-error" role="alert">{error}</div>}
        <button type="button" className="btn" style={{ marginTop: 14 }} onClick={renovar}>Renovar un año</button>
      </>}
    </div>
  );
}
