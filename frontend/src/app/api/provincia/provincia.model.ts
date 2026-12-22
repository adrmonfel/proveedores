import type { components } from '../esquema';

export type Provincia = components['schemas']['ProvinciaResponse'];
/** La del listado: con su comunidad y su recuento de municipios. */
export type ProvinciaDetalle = components['schemas']['ProvinciaDetalleResponse'];
export type ProvinciaAlta = components['schemas']['ProvinciaAltaRequest'];
export type ProvinciaEdicion = components['schemas']['ProvinciaEdicionRequest'];
