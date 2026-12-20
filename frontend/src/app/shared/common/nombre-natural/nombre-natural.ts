/** Pasa un lado del nombre (el que hay entre barras) al orden natural. */
function ladoNatural(lado: string): string {
  const separador = lado.indexOf(', ');
  if (separador < 0) {
    return lado;
  }
  const principio = lado.slice(0, separador);
  const detras = lado.slice(separador + 2);
  if (detras.includes(' ') && !detras.endsWith(' de')) {
    return lado;
  }
  return detras.endsWith("'") ? `${detras}${principio}` : `${detras} ${principio}`;
}

/** Pasa un nombre del INE («Coruña, A») al orden natural («A Coruña»). Solo para mostrar. */
export function nombreNatural(nombre: string): string {
  return nombre.split('/').map(ladoNatural).join('/');
}
