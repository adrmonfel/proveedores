import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { mensajesError } from '../api';
import { ComunidadApi } from './comunidad-api';
import type { Comunidad } from './comunidad.model';

describe('ComunidadApi', () => {
  const URL = '/api/comunidades';
  const COMUNIDADES: Comunidad[] = [
    { codigo: '10', nombre: 'Comunitat Valenciana' },
    { codigo: '14', nombre: 'Murcia, Región de' },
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

  it('si falla, no tiene valor, da el mensaje y reload() repite la petición', async () => {
    const recurso = pedirComunidades();
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Internal Server Error' });
    await esperarRespuesta();

    expect(recurso.hasValue()).toBe(false);
    expect(() => recurso.value()).toThrow();
    expect(mensajesError(recurso.error())).toEqual(['No se ha podido conectar con el servidor']);

    recurso.reload();
    TestBed.tick();
    http.expectOne(URL).flush(COMUNIDADES);
    await esperarRespuesta();

    expect(recurso.error()).toBeUndefined();
    expect(recurso.value()).toEqual(COMUNIDADES);
  });
});
