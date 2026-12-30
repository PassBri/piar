export const pesos = (n) => `$${Number(n).toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
export function fechaLarga(d) {
  if (!d) return '';
  const [a, m, dd] = String(d).slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, dd).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}
