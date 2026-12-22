import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable, Signal } from '@angular/core';
import { apiUrl } from '../api';
import type {
  ConsultaMunicipios,
  Municipio,
  MunicipioAlta,
  MunicipioCompleto,
  MunicipioDetalle,
  MunicipioEdicion,
  PaginaMunicipios,
} from './municipio.model';

// MunicipioController
@Injectable({ providedIn: 'root' })
export class MunicipioApi {
  private readonly http = inject(HttpClient);

  /** Los municipios de la provincia con ese código. Con `''` no pide nada. */
  getMunicipios(provincia: Signal<string>) {
    return httpResource<Municipio[]>(() => {
      const codigo = provincia();
      return codigo ? apiUrl('provincias', codigo, 'municipios') : undefined;
    });
  }

  /** El municipio con ese código, con su provincia y su comunidad. Con `''` no pide nada. */
  getMunicipio(municipio: Signal<string>) {
    return httpResource<MunicipioDetalle>(() => {
      const codigo = municipio();
      return codigo ? apiUrl('municipios', codigo) : undefined;
    });
  }

  /**
   * Una página del listado de toda España, contando desde la 1. La búsqueda y los filtros por el código de
   * la comunidad y de la provincia se combinan, y con `''` no se aplican.
   */
  getMunicipiosPaginados(
    busqueda: Signal<string>,
    comunidad: Signal<string>,
    provincia: Signal<string>,
    pagina: Signal<number>,
  ) {
    return httpResource<PaginaMunicipios>(() => {
      const params: ConsultaMunicipios = {
        ...(busqueda() && { busqueda: busqueda() }),
        ...(comunidad() && { comunidad: comunidad() }),
        ...(provincia() && { provincia: provincia() }),
        pagina: pagina(),
      };
      return { url: apiUrl('municipios'), params };
    });
  }

  crearMunicipio(datos: MunicipioAlta) {
    return this.http.post<MunicipioCompleto>(apiUrl('municipios'), datos);
  }

  /** Con un código de otra provincia en los datos, además lo traslada a ella. */
  editarMunicipio(codigo: string, datos: MunicipioEdicion) {
    return this.http.put<MunicipioCompleto>(apiUrl('municipios', codigo), datos);
  }

  borrarMunicipio(codigo: string) {
    return this.http.delete<void>(apiUrl('municipios', codigo));
  }
}
