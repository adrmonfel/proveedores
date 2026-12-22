import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { mensajesError } from '../api';
import { ProvinciaApi } from './provincia-api';
import type { ProblemaConflicto } from '../views/problema.model';
import type { Provincia, ProvinciaDetalle } from './provincia.model';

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
    expect(mensajesError(recurso.error())).toEqual(['No se ha podido conectar con el servidor.']);

    recurso.reload();
    TestBed.tick();
    http.expectOne(URL).flush(PROVINCIAS);
    await esperarRespuesta();

    expect(recurso.error()).toBeUndefined();
    expect(recurso.value()).toEqual(PROVINCIAS);
  });

  describe('el listado global y las mutaciones', () => {
    const LISTADO = '/api/provincias';
    const COMUNITAT = { codigo: '10', nombre: 'Comunitat Valenciana' };
    const DETALLES: ProvinciaDetalle[] = [
      { codigo: '30', nombre: 'Murcia', comunidad: { codigo: '14', nombre: 'Región de Murcia' }, municipios: 45 },
      { codigo: '46', nombre: 'Valencia/València', comunidad: COMUNITAT, municipios: 266 },
    ];

    it('sin comunidad pide todas y al cambiar el filtro las de esa comunidad', async () => {
      const api = TestBed.inject(ProvinciaApi);
      const comunidad = signal('');
      const recurso = TestBed.runInInjectionContext(() => api.getProvinciasConRecuento(comunidad));
      TestBed.tick();
      http.expectOne({ method: 'GET', url: LISTADO }).flush(DETALLES);
      await esperarRespuesta();
      expect(recurso.value()).toEqual(DETALLES);

      comunidad.set('10');
      TestBed.tick();
      http.expectOne({ method: 'GET', url: `${LISTADO}?comunidad=10` }).flush([DETALLES[1]]);
      await esperarRespuesta();
      expect(recurso.value()).toEqual([DETALLES[1]]);

      comunidad.set('');
      TestBed.tick();
      http.expectOne({ method: 'GET', url: LISTADO }).flush(DETALLES);
      await esperarRespuesta();
      expect(recurso.value()).toEqual(DETALLES);
    });

    it('si se le dice cuándo hacen falta, no las pide hasta entonces', async () => {
      const hacenFalta = signal(false);
      const api = TestBed.inject(ProvinciaApi);
      const recurso = TestBed.runInInjectionContext(() => api.getProvinciasConRecuento(signal(''), hacenFalta));
      TestBed.tick();
      http.expectNone(LISTADO);
      expect(recurso.isLoading()).toBe(false);

      hacenFalta.set(true);
      TestBed.tick();
      http.expectOne({ method: 'GET', url: LISTADO }).flush(DETALLES);
      await esperarRespuesta();
      expect(recurso.value()).toEqual(DETALLES);
    });

    it('crea y edita con los códigos de texto', async () => {
      const api = TestBed.inject(ProvinciaApi);
      const datos = { codigo: '00', nombre: 'La Peña', comunidad: '10' };
      const creada: ProvinciaDetalle = { codigo: '00', nombre: 'La Peña', comunidad: COMUNITAT, municipios: 0 };
      const alta = firstValueFrom(api.crearProvincia(datos));
      const post = http.expectOne({ method: 'POST', url: LISTADO });
      expect(post.request.body).toEqual(datos);
      post.flush(creada, { status: 201, statusText: 'Created' });
      expect(await alta).toEqual(creada);

      const edicion = { nombre: 'La Pena', comunidad: '14' };
      const editada = { ...creada, nombre: 'La Pena', comunidad: DETALLES[0].comunidad };
      const cambio = firstValueFrom(api.editarProvincia('00', edicion));
      const put = http.expectOne({ method: 'PUT', url: `${LISTADO}/00` });
      expect(put.request.body).toEqual(edicion);
      put.flush(editada);
      expect(await cambio).toEqual(editada);
    });

    it('borra por el código y propaga el conflicto de dependencias', async () => {
      const api = TestBed.inject(ProvinciaApi);
      const baja = firstValueFrom(api.borrarProvincia('00'));
      http.expectOne({ method: 'DELETE', url: `${LISTADO}/00` }).flush(null, { status: 204, statusText: 'No Content' });
      await baja;

      const bloqueada = firstValueFrom(api.borrarProvincia('46'));
      const error: ProblemaConflicto = {
        title: 'Conflicto', status: 409, tipo: 'dependencias', dependiente: 'municipios', cantidad: 266,
      };
      http.expectOne({ method: 'DELETE', url: `${LISTADO}/46` }).flush(error, { status: 409, statusText: 'Conflict' });
      await expect(bloqueada).rejects.toMatchObject({ status: 409, error });
    });
  });
});
