import { pesos } from '../lib/pesos.js';

export default function TarjetasPlanes({ planes, elegido, onElegir }) {
  return (
    <div className="venta-planes" role="radiogroup" aria-label="Planes">
      {planes.map((p) => (
        <label key={p.id} className={`venta-plan${elegido === p.id ? ' on' : ''}`}>
          <input type="radio" name="plan" value={p.id} checked={elegido === p.id} onChange={() => onElegir(p.id)} />
          <span className="venta-plan-nom">{p.nombre}</span>
          <strong>{p.precio ? pesos(p.precio) : 'Próximamente'}</strong>
          <span>{p.precio ? 'por un año, para todo el colegio' : 'Aún no está a la venta'}</span>
          <span className="venta-plan-cupo">Hasta {p.estudiantes} estudiantes con PIAR</span>
        </label>
      ))}
    </div>
  );
}
