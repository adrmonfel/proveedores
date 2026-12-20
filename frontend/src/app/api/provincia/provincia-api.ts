import { httpResource } from '@angular/common/http';
import { Injectable, Signal } from '@angular/core';
import { apiUrl } from '../api';
import type { Provincia } from './provincia.model';

// ProvinciaController
@Injectable({ providedIn: 'root' })
export class ProvinciaApi {
  /** Las provincias de la comunidad con ese código. Con `''` no pide nada. */
  getProvincias(comunidad: Signal<string>) {
    return httpResource<Provincia[]>(() => {
      const codigo = comunidad();
      return codigo ? apiUrl('comunidades', codigo, 'provincias') : undefined;
    });
  }
}
