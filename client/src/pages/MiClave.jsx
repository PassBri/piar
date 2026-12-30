import { useState } from 'react';
import { api } from '../api/client.js';

export default function MiClave() {
  const [f, setF] = useState({ actual: '', nueva: '', otra: '' });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  async function enviar(e) {
    e.preventDefault(); setError(''); setOk('');
    if (f.nueva !== f.otra) { setError('Las dos contraseñas nuevas no son iguales.'); return; }
    try {
      await api.put('/auth/clave', { actual: f.actual, nueva: f.nueva });
      setF({ actual: '', nueva: '', otra: '' }); setOk('Contraseña cambiada.');
    } catch (err) { setError(err.message); }
  }
  const campo = (k, t, ac) => (
    <div className="campo"><label htmlFor={`c-${k}`}>{t}</label>
      <input id={`c-${k}`} type="password" autoComplete={ac} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} required /></div>
  );
  return (
    <form className="card" style={{ maxWidth: 460 }} onSubmit={enviar}>
      <h2>Cambiar mi contraseña</h2>
      {campo('actual', 'Contraseña actual', 'current-password')}
      {campo('nueva', 'Contraseña nueva (8 o más, con letras y números)', 'new-password')}
      {campo('otra', 'Escribe otra vez la nueva', 'new-password')}
      {error && <div className="mensaje-error" role="alert">{error}</div>}
      {ok && <div role="status" style={{ color: 'var(--ok)', fontSize: 14, marginBottom: 10 }}>{ok}</div>}
      <button className="btn">Guardar</button>
    </form>
  );
}
