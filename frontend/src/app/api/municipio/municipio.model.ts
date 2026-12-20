import type { components } from '../esquema';

export type Municipio = components['schemas']['MunicipioResponse'];

/** Un municipio, con los códigos de su provincia y de su comunidad. */
export type MunicipioDetalle = components['schemas']['MunicipioDetalleResponse'];
