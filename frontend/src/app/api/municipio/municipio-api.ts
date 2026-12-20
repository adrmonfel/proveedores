import { httpResource } from '@angular/common/http';
import { Injectable, Signal } from '@angular/core';
import { apiUrl } from '../api';
import type { Municipio, MunicipioDetalle } from './municipio.model';

// MunicipioController
@Injectable({ providedIn: 'root' })
export class MunicipioApi {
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
}
