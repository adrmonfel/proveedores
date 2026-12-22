import { HttpErrorResponse } from '@angular/common/http';
import type { Problema, ProblemaConflicto } from './views/problema.model';

export const API_BASE_URL = '/api';

const SIN_CONEXION = 'No se ha podido conectar con el servidor.';
const ERROR_INESPERADO = 'Ha ocurrido un error inesperado.';

/** Monta la URL de un endpoint: `apiUrl('provincias', '46', 'municipios')`. Codifica cada parte. */
export function apiUrl(...partes: string[]): string {
  return [API_BASE_URL, ...partes.map(encodeURIComponent)].join('/');
}

/**
 * Los textos que se enseñan al usuario cuando falla una petición. Recibe el `error()` de un
 * `httpResource`; si no hay error, la lista está vacía.
 */
export function mensajesError(error: unknown): string[] {
  if (!error) {
    return [];
  }
  if (!(error instanceof HttpErrorResponse)) {
    return [ERROR_INESPERADO];
  }
  if (error.status === 0) {
    return [SIN_CONEXION];
  }

  const cuerpo: unknown = error.error;
  if (typeof cuerpo !== 'object' || cuerpo === null) {
    // El backend siempre responde con JSON. Un 5xx sin él es del proxy, que no llega al backend.
    return [error.status >= 500 ? SIN_CONEXION : ERROR_INESPERADO];
  }

  // El cuerpo puede no ser un ProblemDetail: de él solo se usa lo que sea un texto.
  const { errors, detail } = cuerpo as Partial<Record<keyof Problema, unknown>>;
  const errores = Array.isArray(errors) ? errors.filter(esTexto) : [];
  if (errores.length > 0) {
    return errores.map(puntuarMensaje);
  }
  return [esTexto(detail) ? puntuarMensaje(detail) : ERROR_INESPERADO];
}

function puntuarMensaje(mensaje: string): string {
  const texto = mensaje.trim();
  return /[.!?…]$/.test(texto) ? texto : texto + '.';
}

function esTexto(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim() !== '';
}

/** Devuelve el conflicto estructurado de una respuesta 409 cuando tiene los datos esperados. */
export function problemaConflicto(error: unknown): ProblemaConflicto | undefined {
  if (!(error instanceof HttpErrorResponse) || error.status !== 409) {
    return undefined;
  }
  const cuerpo: unknown = error.error;
  if (typeof cuerpo !== 'object' || cuerpo === null) {
    return undefined;
  }
  const problema = cuerpo as Record<string, unknown>;
  if (problema['tipo'] === 'unicidad' && (problema['campo'] === 'codigo' || problema['campo'] === 'nombre')) {
    return cuerpo as ProblemaConflicto;
  }
  if (problema['tipo'] === 'dependencias' && esTexto(problema['dependiente']) &&
      typeof problema['cantidad'] === 'number' && Number.isSafeInteger(problema['cantidad']) && problema['cantidad'] > 0) {
    return cuerpo as ProblemaConflicto;
  }
  return undefined;
}
