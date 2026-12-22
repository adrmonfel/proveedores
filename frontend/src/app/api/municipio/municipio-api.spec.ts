import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { mensajesError } from '../api';
import { MunicipioApi } from './municipio-api';
import type { ProblemaConflicto } from '../views/problema.model';
import type { Municipio, MunicipioCompleto, MunicipioDetalle, PaginaMunicipios } from './municipio.model';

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
    expect(mensajesError(recurso.error())).toEqual(['No existe la provincia 99.']);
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
    expect(mensajesError(recurso.error())).toEqual([detail + '.']);
  });

  describe('el listado paginado y las mutaciones', () => {
    const LISTADO = '/api/municipios';
    const GATOVA: MunicipioCompleto = {
      codigo: '46902',
      nombre: 'Gátova',
      provincia: { codigo: '46', nombre: 'Valencia/València' },
      comunidad: { codigo: '10', nombre: 'Comunitat Valenciana' },
    };
    const PAGINA: PaginaMunicipios = { elementos: [GATOVA], total: 8132, pagina: 1, tamano: 20 };

    function pedirPagina() {
      const api = TestBed.inject(MunicipioApi);
      const consulta = { busqueda: signal(''), comunidad: signal(''), provincia: signal(''), pagina: signal(1) };
      const recurso = TestBed.runInInjectionContext(() =>
        api.getMunicipiosPaginados(consulta.busqueda, consulta.comunidad, consulta.provincia, consulta.pagina),
      );
      TestBed.tick();
      return { consulta, recurso };
    }

    it('sin búsqueda ni filtros pide solo la página', async () => {
      const { recurso } = pedirPagina();
      expect(recurso.hasValue()).toBe(false);
      http.expectOne({ method: 'GET', url: `${LISTADO}?pagina=1` }).flush(PAGINA);
      await esperarRespuesta();
      expect(recurso.value()).toEqual(PAGINA);
    });

    it('combina la búsqueda, los filtros y la página, y quita los que se vacían', async () => {
      const { consulta, recurso } = pedirPagina();
      http.expectOne(`${LISTADO}?pagina=1`).flush(PAGINA);
      await esperarRespuesta();

      consulta.busqueda.set('peña 100% +a&b');
      consulta.comunidad.set('08');
      consulta.provincia.set('02');
      consulta.pagina.set(3);
      TestBed.tick();
      expect(recurso.hasValue()).toBe(false);
      const peticion = http.expectOne(({ url }) => url === LISTADO);
      const parametros = new URL(peticion.request.urlWithParams, 'http://localhost').searchParams;
      expect(Object.fromEntries(parametros)).toEqual({
        busqueda: 'peña 100% +a&b', comunidad: '08', provincia: '02', pagina: '3',
      });
      const vacia: PaginaMunicipios = { elementos: [], total: 0, pagina: 3, tamano: 20 };
      peticion.flush(vacia);
      await esperarRespuesta();
      expect(recurso.value()).toEqual(vacia);

      consulta.busqueda.set('');
      consulta.comunidad.set('');
      consulta.pagina.set(1);
      TestBed.tick();
      http.expectOne(`${LISTADO}?provincia=02&pagina=1`).flush(PAGINA);
      await esperarRespuesta();
    });

    it('la respuesta de una búsqueda anterior no sustituye a la última', async () => {
      const { consulta, recurso } = pedirPagina();
      const anterior = http.expectOne(`${LISTADO}?pagina=1`);
      consulta.busqueda.set('gat');
      TestBed.tick();
      expect(anterior.cancelled).toBe(true);
      http.expectOne(`${LISTADO}?busqueda=gat&pagina=1`).flush({ ...PAGINA, total: 1 });
      await esperarRespuesta();
      expect(recurso.value()?.total).toBe(1);
    });

    it('crea, edita y traslada con los códigos de texto', async () => {
      const api = TestBed.inject(MunicipioApi);
      const datos = { codigo: '02001', nombre: 'La Peña' };
      const alta = firstValueFrom(api.crearMunicipio(datos));
      const post = http.expectOne({ method: 'POST', url: LISTADO });
      expect(post.request.body).toEqual(datos);
      const creado = { ...GATOVA, ...datos };
      post.flush(creado, { status: 201, statusText: 'Created' });
      expect(await alta).toEqual(creado);

      const edicion = firstValueFrom(api.editarMunicipio('02001', { nombre: 'La Pena' }));
      const put = http.expectOne({ method: 'PUT', url: `${LISTADO}/02001` });
      expect(put.request.body).toEqual({ nombre: 'La Pena' });
      put.flush({ ...creado, nombre: 'La Pena' });
      expect(await edicion).toEqual({ ...creado, nombre: 'La Pena' });

      const traslado = firstValueFrom(api.editarMunicipio('02001', { codigo: '01009', nombre: 'La Peña' }));
      const putTraslado = http.expectOne({ method: 'PUT', url: `${LISTADO}/02001` });
      expect(putTraslado.request.body).toEqual({ codigo: '01009', nombre: 'La Peña' });
      putTraslado.flush({ ...creado, codigo: '01009' });
      expect((await traslado).codigo).toBe('01009');
    });

    it('borra por el código y propaga el conflicto de unicidad', async () => {
      const api = TestBed.inject(MunicipioApi);
      const baja = firstValueFrom(api.borrarMunicipio('02001'));
      http.expectOne({ method: 'DELETE', url: `${LISTADO}/02001` }).flush(null, { status: 204, statusText: 'No Content' });
      await baja;

      const repetido = firstValueFrom(api.crearMunicipio({ codigo: '46902', nombre: 'Otro' }));
      const error: ProblemaConflicto = {
        title: 'Conflicto', status: 409, tipo: 'unicidad', campo: 'codigo', detail: 'Ya existe un municipio con ese código',
      };
      http.expectOne({ method: 'POST', url: LISTADO }).flush(error, { status: 409, statusText: 'Conflict' });
      await expect(repetido).rejects.toMatchObject({ status: 409, error });
    });
  });
});
