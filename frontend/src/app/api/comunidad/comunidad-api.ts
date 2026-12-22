import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable, Signal } from '@angular/core';
import { apiUrl } from '../api';
import type { Comunidad, ComunidadAlta, ComunidadEdicion } from './comunidad.model';

// ComunidadController
@Injectable({ providedIn: 'root' })
export class ComunidadApi {
  private readonly http = inject(HttpClient);

  /** Todas las comunidades. Si se le pasa `hacenFalta`, no pide nada mientras sea `false`. */
  getComunidades(hacenFalta?: Signal<boolean>) {
    return httpResource<Comunidad[]>(() => hacenFalta && !hacenFalta() ? undefined : apiUrl('comunidades'));
  }

  crearComunidad(datos: ComunidadAlta) {
    return this.http.post<Comunidad>(apiUrl('comunidades'), datos);
  }

  editarComunidad(codigo: string, datos: ComunidadEdicion) {
    return this.http.put<Comunidad>(apiUrl('comunidades', codigo), datos);
  }

  borrarComunidad(codigo: string) {
    return this.http.delete<void>(apiUrl('comunidades', codigo));
  }
}
