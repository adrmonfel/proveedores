import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable, Signal } from '@angular/core';
import { apiUrl } from '../api';
import type { Provincia, ProvinciaAlta, ProvinciaDetalle, ProvinciaEdicion } from './provincia.model';

// ProvinciaController
@Injectable({ providedIn: 'root' })
export class ProvinciaApi {
  private readonly http = inject(HttpClient);

  /** Las provincias de la comunidad con ese código. Con `''` no pide nada. */
  getProvincias(comunidad: Signal<string>) {
    return httpResource<Provincia[]>(() => {
      const codigo = comunidad();
      return codigo ? apiUrl('comunidades', codigo, 'provincias') : undefined;
    });
  }

  /**
   * El listado con recuentos, filtrado por la comunidad con ese código. Con `''` las pide todas. Si se le pasa
   * `hacenFalta`, no pide nada mientras sea `false`.
   */
  getProvinciasConRecuento(comunidad: Signal<string>, hacenFalta?: Signal<boolean>) {
    return httpResource<ProvinciaDetalle[]>(() => {
      if (hacenFalta && !hacenFalta()) {
        return undefined;
      }
      const codigo = comunidad();
      return { url: apiUrl('provincias'), params: codigo ? { comunidad: codigo } : undefined };
    });
  }

  crearProvincia(datos: ProvinciaAlta) {
    return this.http.post<ProvinciaDetalle>(apiUrl('provincias'), datos);
  }

  editarProvincia(codigo: string, datos: ProvinciaEdicion) {
    return this.http.put<ProvinciaDetalle>(apiUrl('provincias', codigo), datos);
  }

  borrarProvincia(codigo: string) {
    return this.http.delete<void>(apiUrl('provincias', codigo));
  }
}
