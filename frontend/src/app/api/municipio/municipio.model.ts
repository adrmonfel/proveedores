import type { components, operations } from '../esquema';

export type Municipio = components['schemas']['MunicipioResponse'];

/** Un municipio, con los códigos de su provincia y de su comunidad. */
export type MunicipioDetalle = components['schemas']['MunicipioDetalleResponse'];

/** El del listado: con los códigos y los nombres de su provincia y de su comunidad. */
export type MunicipioCompleto = components['schemas']['MunicipioCompletoResponse'];
export type PaginaMunicipios = components['schemas']['PaginaMunicipiosResponse'];
/** La búsqueda, los filtros y la página que admite el listado. */
export type ConsultaMunicipios = NonNullable<operations['listarMunicipiosPaginados']['parameters']['query']>;
export type MunicipioAlta = components['schemas']['MunicipioAltaRequest'];
/** El `codigo` es el de destino, y solo hace falta para trasladar el municipio a otra provincia. */
export type MunicipioEdicion = components['schemas']['MunicipioEdicionRequest'];
