import { httpResource } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { apiUrl } from '../api';
import type { Comunidad } from './comunidad.model';

// ComunidadController
@Injectable({ providedIn: 'root' })
export class ComunidadApi {
  getComunidades() {
    return httpResource<Comunidad[]>(() => apiUrl('comunidades'));
  }
}
