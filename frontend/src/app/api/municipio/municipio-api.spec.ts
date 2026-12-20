import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { mensajesError } from '../api';
import { MunicipioApi } from './municipio-api';
import type { Municipio, MunicipioDetalle } from './municipio.model';

describe('MunicipioApi', () => {
  const VALENCIA: Municipio[] = [{ codigo: '46250', nombre: 'València' }];
  const CEUTA: Municipio[] = [{ codigo: '51001', nombre: 'Ceuta' }];
  const DETALLE_VALENCIA: MunicipioDetalle = {
    codigo: '46250',
    nombre: 'València',
    provincia: '46',
    comunidad: '10',
  };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  // Falla si ha salido alguna petición que el test no esperaba.
  afterEach(() => http.verify());

  function pedirMunicipios(codigo: string) {
    const api = TestBed.inject(MunicipioApi);
    const provincia = signal(codigo);
    const recurso = TestBed.runInInjectionContext(() => api.getMunicipios(provincia));
    // Con la petición pendiente, whenStable() no termina: tick() solo la lanza.
    TestBed.tick();
    return { provincia, recurso };
  }

  function pedirMunicipio(codigo: string) {
    const api = TestBed.inject(MunicipioApi);
    const municipio = signal(codigo);
    const recurso = TestBed.runInInjectionContext(() => api.getMunicipio(municipio));
    TestBed.tick();
    return { municipio, recurso };
  }

  const esperarRespuesta = () => TestBed.inject(ApplicationRef).whenStable();

  it('no pide nada sin provincia', () => {
    const { recurso } = pedirMunicipios('');

    http.expectNone(() => true);
    expect(recurso.status()).toBe('idle');
    expect(recurso.hasValue()).toBe(false);
  });

  it('pide los municipios al elegir la provincia', async () => {
    const { provincia, recurso } = pedirMunicipios('');

    provincia.set('46');
    TestBed.tick();
    http.expectOne({ method: 'GET', url: '/api/provincias/46/municipios' }).flush(VALENCIA);
    await esperarRespuesta();

    expect(recurso.value()).toEqual(VALENCIA);
  });

  it('al cambiar de provincia quita los municipios de la anterior y pide los nuevos', async () => {
    const { provincia, recurso } = pedirMunicipios('46');
    http.expectOne('/api/provincias/46/municipios').flush(VALENCIA);
    await esperarRespuesta();

    provincia.set('51');
    TestBed.tick();
    expect(recurso.hasValue()).toBe(false);
    http.expectOne('/api/provincias/51/municipios').flush(CEUTA);
    await esperarRespuesta();

    expect(recurso.value()).toEqual(CEUTA);
  });

  it('al quitar la provincia se queda sin municipios y no pide nada', async () => {
    const { provincia, recurso } = pedirMunicipios('46');
    http.expectOne('/api/provincias/46/municipios').flush(VALENCIA);
    await esperarRespuesta();

    provincia.set('');
    TestBed.tick();

    expect(recurso.status()).toBe('idle');
    expect(recurso.hasValue()).toBe(false);
  });

  it('si la provincia no existe, no tiene valor y da el detail del error', async () => {
    const { recurso } = pedirMunicipios('99');
    http
      .expectOne('/api/provincias/99/municipios')
      .flush(
        { title: 'No encontrado', status: 404, detail: 'No existe la provincia 99' },
        { status: 404, statusText: 'Not Found' },
      );
    await esperarRespuesta();

    expect(recurso.hasValue()).toBe(false);
    expect(mensajesError(recurso.error())).toEqual(['No existe la provincia 99']);
  });

  it('no busca nada sin código de municipio', () => {
    const { recurso } = pedirMunicipio('');

    http.expectNone(() => true);
    expect(recurso.status()).toBe('idle');
    expect(recurso.hasValue()).toBe(false);
  });

  it('busca el municipio al tener su código, con su provincia y su comunidad', async () => {
    const { municipio, recurso } = pedirMunicipio('');

    municipio.set('46250');
    TestBed.tick();
    http.expectOne({ method: 'GET', url: '/api/municipios/46250' }).flush(DETALLE_VALENCIA);
    await esperarRespuesta();

    expect(recurso.value()).toEqual(DETALLE_VALENCIA);
  });

  it('al quitar el código se queda sin municipio y no busca nada', async () => {
    const { municipio, recurso } = pedirMunicipio('46250');
    http.expectOne('/api/municipios/46250').flush(DETALLE_VALENCIA);
    await esperarRespuesta();

    municipio.set('');
    TestBed.tick();

    expect(recurso.status()).toBe('idle');
    expect(recurso.hasValue()).toBe(false);
  });

  it('si el municipio no existe, no tiene valor y da el detail del error', async () => {
    const detail = 'No existe ningún municipio con el código 99999';
    const { recurso } = pedirMunicipio('99999');
    http
      .expectOne('/api/municipios/99999')
      .flush(
        { title: 'No encontrado', status: 404, detail },
        { status: 404, statusText: 'Not Found' },
      );
    await esperarRespuesta();

    expect(recurso.hasValue()).toBe(false);
    expect(mensajesError(recurso.error())).toEqual([detail]);
  });
});
