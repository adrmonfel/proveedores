import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { mensajesError } from '../api';
import { ProvinciaApi } from './provincia-api';
import type { Provincia } from './provincia.model';

describe('ProvinciaApi', () => {
  const URL = '/api/comunidades/10/provincias';
  const PROVINCIAS: Provincia[] = [
    { codigo: '12', nombre: 'Castellón/Castelló' },
    { codigo: '46', nombre: 'Valencia/València' },
  ];
  const MURCIA: Provincia[] = [{ codigo: '30', nombre: 'Murcia' }];
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function pedirProvincias(codigo: string) {
    const api = TestBed.inject(ProvinciaApi);
    const comunidad = signal(codigo);
    const recurso = TestBed.runInInjectionContext(() => api.getProvincias(comunidad));
    // Con la petición pendiente, whenStable() no termina: tick() solo la lanza.
    TestBed.tick();
    return { comunidad, recurso };
  }

  const esperarRespuesta = () => TestBed.inject(ApplicationRef).whenStable();

  it('no pide nada sin comunidad', () => {
    const { recurso } = pedirProvincias('');

    http.expectNone(() => true);
    expect(recurso.status()).toBe('idle');
    expect(recurso.hasValue()).toBe(false);
  });

  it('al cambiar de comunidad quita las provincias de la anterior y pide las nuevas', async () => {
    const { comunidad, recurso } = pedirProvincias('10');
    http.expectOne(URL).flush(PROVINCIAS);
    await esperarRespuesta();

    comunidad.set('14');
    TestBed.tick();
    expect(recurso.hasValue()).toBe(false);
    http.expectOne('/api/comunidades/14/provincias').flush(MURCIA);
    await esperarRespuesta();

    expect(recurso.value()).toEqual(MURCIA);
  });

  it('al quitar la comunidad se queda sin provincias y no pide nada', async () => {
    const { comunidad, recurso } = pedirProvincias('10');
    http.expectOne(URL).flush(PROVINCIAS);
    await esperarRespuesta();

    comunidad.set('');
    TestBed.tick();

    expect(recurso.status()).toBe('idle');
    expect(recurso.hasValue()).toBe(false);
  });

  it('pide las provincias y no tiene valor hasta que llegan', async () => {
    const { recurso } = pedirProvincias('10');
    expect(recurso.isLoading()).toBe(true);
    expect(recurso.hasValue()).toBe(false);

    http.expectOne({ method: 'GET', url: URL }).flush(PROVINCIAS);
    await esperarRespuesta();

    expect(recurso.isLoading()).toBe(false);
    expect(recurso.hasValue()).toBe(true);
    expect(recurso.value()).toEqual(PROVINCIAS);
  });

  it('si falla, no tiene valor, da el mensaje y reload() repite la petición', async () => {
    const { recurso } = pedirProvincias('10');
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Internal Server Error' });
    await esperarRespuesta();

    expect(recurso.hasValue()).toBe(false);
    expect(() => recurso.value()).toThrow();
    expect(mensajesError(recurso.error())).toEqual(['No se ha podido conectar con el servidor']);

    recurso.reload();
    TestBed.tick();
    http.expectOne(URL).flush(PROVINCIAS);
    await esperarRespuesta();

    expect(recurso.error()).toBeUndefined();
    expect(recurso.value()).toEqual(PROVINCIAS);
  });
});
