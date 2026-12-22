import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { mensajesError } from '../api';
import { ComunidadApi } from './comunidad-api';
import type { Comunidad } from './comunidad.model';
import type { ProblemaConflicto } from '../views/problema.model';

describe('ComunidadApi', () => {
  const URL = '/api/comunidades';
  const COMUNIDADES: Comunidad[] = [
    { codigo: '10', nombre: 'Comunitat Valenciana', provincias: 2, municipios: 4 },
    { codigo: '14', nombre: 'Región de Murcia', provincias: 1, municipios: 2 },
  ];
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function pedirComunidades() {
    const api = TestBed.inject(ComunidadApi);
    const recurso = TestBed.runInInjectionContext(() => api.getComunidades());
    // Con la petición pendiente, whenStable() no termina: tick() solo la lanza.
    TestBed.tick();
    return recurso;
  }

  const esperarRespuesta = () => TestBed.inject(ApplicationRef).whenStable();

  it('pide las comunidades y no tiene valor hasta que llegan', async () => {
    const recurso = pedirComunidades();
    expect(recurso.isLoading()).toBe(true);
    expect(recurso.hasValue()).toBe(false);

    http.expectOne({ method: 'GET', url: URL }).flush(COMUNIDADES);
    await esperarRespuesta();

    expect(recurso.isLoading()).toBe(false);
    expect(recurso.hasValue()).toBe(true);
    expect(recurso.value()).toEqual(COMUNIDADES);
  });

  it('si se le dice cuándo hacen falta, no las pide hasta entonces', async () => {
    const hacenFalta = signal(false);
    const api = TestBed.inject(ComunidadApi);
    const recurso = TestBed.runInInjectionContext(() => api.getComunidades(hacenFalta));
    TestBed.tick();
    http.expectNone(URL);
    expect(recurso.isLoading()).toBe(false);

    hacenFalta.set(true);
    TestBed.tick();
    http.expectOne({ method: 'GET', url: URL }).flush(COMUNIDADES);
    await esperarRespuesta();
    expect(recurso.value()).toEqual(COMUNIDADES);
  });

  it('si falla, no tiene valor, da el mensaje y reload() repite la petición', async () => {
    const recurso = pedirComunidades();
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Internal Server Error' });
    await esperarRespuesta();

    expect(recurso.hasValue()).toBe(false);
    expect(() => recurso.value()).toThrow();
    expect(mensajesError(recurso.error())).toEqual(['No se ha podido conectar con el servidor.']);

    recurso.reload();
    TestBed.tick();
    http.expectOne(URL).flush(COMUNIDADES);
    await esperarRespuesta();

    expect(recurso.error()).toBeUndefined();
    expect(recurso.value()).toEqual(COMUNIDADES);
  });

  it('crea y edita comunidades en forma natural, con el código de texto', async () => {
    const api = TestBed.inject(ComunidadApi);
    const datos = { codigo: '00', nombre: 'La Peña' };
    const alta = firstValueFrom(api.crearComunidad(datos));
    const post = http.expectOne({ method: 'POST', url: URL });
    expect(post.request.body).toEqual(datos);
    const comunidad: Comunidad = { ...datos, provincias: 0, municipios: 0 };
    post.flush(comunidad, { status: 201, statusText: 'Created' });
    expect(await alta).toEqual(comunidad);

    const edicion = { nombre: 'La Pena' };
    const cambio = firstValueFrom(api.editarComunidad('00', edicion));
    const put = http.expectOne({ method: 'PUT', url: `${URL}/00` });
    expect(put.request.body).toEqual(edicion);
    put.flush({ ...comunidad, ...edicion });
    expect(await cambio).toEqual({ ...comunidad, ...edicion });
  });

  it('borra por el código de texto', async () => {
    const api = TestBed.inject(ComunidadApi);
    const baja = firstValueFrom(api.borrarComunidad('00'));
    http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush(null, {
      status: 204,
      statusText: 'No Content',
    });
    await baja;
  });

  it('propaga el conflicto de unicidad con el campo indicado por el servidor', async () => {
    const api = TestBed.inject(ComunidadApi);
    const alta = firstValueFrom(api.crearComunidad({ codigo: '00', nombre: 'La Peña' }));
    const error: ProblemaConflicto = {
      title: 'Conflicto', status: 409, tipo: 'unicidad', campo: 'nombre', detail: 'Nombre en uso',
    };
    http.expectOne({ method: 'POST', url: URL }).flush(error, { status: 409, statusText: 'Conflict' });
    await expect(alta).rejects.toMatchObject({ status: 409, error });
  });
});
