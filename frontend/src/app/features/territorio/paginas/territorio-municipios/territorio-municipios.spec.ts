import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Location } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import type { MunicipioCompleto, PaginaMunicipios } from '../../../../api/municipio/municipio.model';
import type { ProvinciaDetalle } from '../../../../api/provincia/provincia.model';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { TerritorioMunicipios } from './territorio-municipios';

const RUTA = '/territorios/municipios';
const URL = '/api/municipios';
const URL_COMUNIDADES = '/api/comunidades';
const URL_PROVINCIAS = '/api/provincias';
const VALENCIANA = { codigo: '10', nombre: 'Comunitat Valenciana' };
const REGION = { codigo: '14', nombre: 'Región de Murcia' };
const COMUNIDADES: Comunidad[] = [{ ...VALENCIANA, provincias: 1, municipios: 2 }, { ...REGION, provincias: 1, municipios: 1 }];
const PROVINCIAS: ProvinciaDetalle[] = [
  { codigo: '30', nombre: 'Murcia', comunidad: REGION, municipios: 1 },
  { codigo: '46', nombre: 'Valencia/València', comunidad: VALENCIANA, municipios: 2 },
];
const municipio = (codigo: string, nombre: string): MunicipioCompleto => codigo.startsWith('30')
  ? { codigo, nombre, provincia: { codigo: '30', nombre: 'Murcia' }, comunidad: REGION }
  : { codigo, nombre, provincia: { codigo: '46', nombre: 'Valencia/València' }, comunidad: VALENCIANA };
const YECLA = municipio('30043', 'Yecla');
const VALENCIA = municipio('46250', 'València');
const PENA = municipio('46999', 'La Peña');

type Parametros = Record<string, string>;

describe('TerritorioMunicipios', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let dialogos: MatDialog;
  const exito = vi.fn();

  beforeEach(async () => {
    exito.mockClear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClientTesting(),
      provideRouter([{ path: 'territorios/municipios', component: TerritorioMunicipios }]),
      { provide: Avisos, useValue: { exito } },
    ] });
    http = TestBed.inject(HttpTestingController);
    dialogos = TestBed.inject(MatDialog);
    harness = await RouterTestingHarness.create();
  });

  afterEach(async () => {
    vi.useRealTimers();
    http.verify();
    dialogos.closeAll();
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
  });

  const router = () => TestBed.inject(Router);
  const pagina = () => harness.routeNativeElement!;
  const estable = () => harness.fixture.whenStable();
  const consultaDe = (url: string) => Object.fromEntries(router().parseUrl(url).queryParamMap.keys
    .map(clave => [clave, router().parseUrl(url).queryParamMap.get(clave)]));

  async function navegar(consulta = '') {
    await harness.navigateByUrl(RUTA + consulta);
    TestBed.tick();
  }

  /** Espera a que la URL tenga esos parámetros y ninguno más. */
  async function esperarUrl(parametros: Parametros) {
    await vi.waitFor(() => expect(consultaDe(router().url)).toEqual(parametros));
    TestBed.tick();
  }

  /** La única petición del listado que hay en curso, que tiene que llevar esos parámetros y ninguno más. */
  function peticion(parametros: Parametros = {}) {
    TestBed.tick();
    const llamada = http.expectOne(({ method, url }) => method === 'GET' && url === URL);
    const { params } = llamada.request;
    expect(Object.fromEntries(params.keys().map(clave => [clave, params.get(clave)]))).toEqual({ pagina: '1', ...parametros });
    return llamada;
  }

  function respuesta(elementos: MunicipioCompleto[], total = elementos.length, numero = 1): PaginaMunicipios {
    return { elementos, total, pagina: numero, tamano: 20 };
  }

  function responderListas({ comunidades = false, provincias = false }) {
    TestBed.tick();
    if (comunidades) {
      http.expectOne({ method: 'GET', url: URL_COMUNIDADES }).flush(COMUNIDADES);
    }
    if (provincias) {
      http.expectOne({ method: 'GET', url: URL_PROVINCIAS }).flush(PROVINCIAS);
    }
  }

  async function abrirPagina(datos: PaginaMunicipios, parametros: Parametros = {}) {
    await navegar(Object.keys(parametros).length ? `?${new URLSearchParams(parametros)}` : '');
    responderListas({ comunidades: 'comunidad' in parametros, provincias: 'provincia' in parametros });
    peticion(parametros).flush(datos);
    await estable();
  }

  function boton(texto: string, contenedor: ParentNode = pagina()): HTMLButtonElement {
    const encontrado = Array.from(contenedor.querySelectorAll('button')).find(b => b.textContent?.trim() === texto);
    if (!encontrado) {
      throw new Error(`No está el botón ${texto}`);
    }
    return encontrado;
  }

  const buscador = () => pagina().querySelector<HTMLInputElement>('input[type=search]')!;
  const nombres = () => Array.from(pagina().querySelectorAll('tbody th')).map(th => th.textContent?.trim());
  const filtros = () => Array.from(pagina().querySelectorAll('[aria-label="Filtros activos"] li'))
    .map(li => li.firstChild?.textContent?.trim());
  const quitar = (nombre: string) => pagina().querySelector<HTMLButtonElement>(`button[aria-label="Quitar filtro ${nombre}"]`)!;
  const estado = () => pagina().querySelector('.estado')?.textContent?.trim();
  const intervalo = () => pagina().querySelector('nav [role=status]')?.textContent;

  function escribir(texto: string) {
    buscador().focus();
    buscador().value = texto;
    buscador().dispatchEvent(new Event('input'));
    TestBed.tick();
  }

  async function atras(parametros: Parametros) {
    // La navegación inicial de la aplicación es la que hace al router escuchar el historial.
    router().setUpLocationChangeListener();
    TestBed.inject(Location).back();
    await esperarUrl(parametros);
  }

  /** Espera al formulario, que pide sus propias provincias. */
  async function dialogo(): Promise<MatDialogHarness> {
    responderListas({ provincias: true });
    await estable();
    return TestbedHarnessEnvironment.documentRootLoader(harness.fixture).getHarness(MatDialogHarness);
  }

  function pulsarDialogo(texto: string) {
    boton(texto, document.querySelector('mf-marco-dialogo')!).click();
    TestBed.tick();
  }

  const esperarCierre = () => vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));

  async function borrar(nombre: string, codigo: string) {
    boton(nombre).click();
    await dialogo();
    pulsarDialogo('Borrar');
    await estable();
    pulsarDialogo('Borrar');
    http.expectOne({ method: 'DELETE', url: `${URL}/${codigo}` }).flush(null, { status: 204, statusText: 'No Content' });
    await esperarCierre();
  }

  async function renombrar(nombre: string, codigo: string, nuevo: string) {
    boton(nombre).click();
    const modal = await dialogo();
    await (await modal.getHarness(MatInputHarness)).setValue(nuevo);
    pulsarDialogo('Guardar');
    http.expectOne({ method: 'PUT', url: `${URL}/${codigo}` }).flush(municipio(codigo, nuevo));
    await esperarCierre();
  }

  it('carga la primera página sin filtros, con el código oculto y sin pedir las listas', async () => {
    await navegar();
    expect(pagina().querySelector('h1')?.textContent).toBe('Municipios');
    expect(pagina().querySelector('header p')?.textContent).toBe('Pulsa un municipio para editarlo.');
    expect(estado()).toContain('Cargando');
    peticion().flush(respuesta([VALENCIA, YECLA], 8132));
    await estable();
    expect(Array.from(pagina().querySelectorAll('thead th')).map(th => th.textContent?.trim())).toEqual(['Nombre', 'Provincia', 'Comunidad']);
    expect(Array.from(pagina().querySelectorAll('tbody tr')).map(fila =>
      Array.from(fila.querySelectorAll('th, td')).map(celda => celda.textContent?.trim()))).toEqual([
      ['València', 'Valencia/València', 'Comunitat Valenciana'],
      ['Yecla', 'Murcia', 'Región de Murcia'],
    ]);
    expect(pagina().textContent).not.toContain('46250');
    expect(filtros()).toEqual([]);
    expect(buscador().value).toBe('');
    expect(boton('Anterior').disabled).toBe(true);
    expect(boton('Siguiente').disabled).toBe(false);
  });

  it('enseña el error de la carga y al reintentar repite también las listas que han fallado', async () => {
    const fallo = { status: 500, statusText: 'Error' };
    await navegar('?comunidad=14&provincia=30');
    expect(filtros()).toEqual(['Comunidad autónoma', 'Provincia']);
    http.expectOne(URL_COMUNIDADES).flush(null, fallo);
    http.expectOne(URL_PROVINCIAS).flush(null, fallo);
    peticion({ comunidad: '14', provincia: '30' }).flush(null, fallo);
    await estable();
    expect(pagina().querySelector('[role=alert]')?.textContent).toContain('No se ha podido conectar');
    expect(filtros()).toEqual(['Comunidad autónoma 14', 'Provincia 30']);
    boton('Reintentar').click();
    responderListas({ comunidades: true, provincias: true });
    peticion({ comunidad: '14', provincia: '30' }).flush(respuesta([]));
    await estable();
    expect(pagina().querySelector('[role=alert]')).toBeNull();
    expect(filtros()).toEqual(['Región de Murcia', 'Murcia']);
    expect(estado()).toBe('No hay municipios que cumplan los dos filtros.');
  });

  it('si fallan las listas, el nombre de los filtros sale de los municipios', async () => {
    const fallo = { status: 500, statusText: 'Error' };
    await navegar('?comunidad=14&provincia=30');
    http.expectOne(URL_COMUNIDADES).flush(null, fallo);
    http.expectOne(URL_PROVINCIAS).flush(null, fallo);
    peticion({ comunidad: '14', provincia: '30' }).flush(respuesta([YECLA]));
    await estable();
    expect(filtros()).toEqual(['Región de Murcia', 'Murcia']);
  });

  it.each([
    [{}, 'No hay municipios.'],
    [{ comunidad: '10' }, 'Esta comunidad autónoma no tiene municipios.'],
    [{ provincia: '46' }, 'Esta provincia no tiene municipios.'],
    [{ busqueda: 'zzz', provincia: '46' }, 'Ningún municipio coincide con «zzz».'],
  ] as [Parametros, string][])('sin resultados con %o dice por qué', async (parametros, mensaje) => {
    await abrirPagina(respuesta([]), parametros);
    expect(pagina().querySelector('.estado p')?.textContent).toBe(mensaje);
    expect(pagina().querySelector('nav')).toBeNull();
    expect(Array.from(pagina().querySelectorAll('button')).some(b => b.textContent?.trim() === 'Borrar búsqueda'))
      .toBe('busqueda' in parametros);
  });

  it('busca una sola vez al dejar de escribir, sin tocar el texto ni ocultar lo anterior mientras tanto', async () => {
    await abrirPagina(respuesta([VALENCIA, YECLA]));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    for (const texto of ['p', 'pe', 'peñ', 'peña']) {
      escribir(texto);
      await vi.advanceTimersByTimeAsync(299);
      http.expectNone(({ url }) => url === URL);
    }
    await vi.advanceTimersByTimeAsync(1);
    vi.useRealTimers();
    await esperarUrl({ busqueda: 'peña' });
    const busqueda = peticion({ busqueda: 'peña' });
    expect(nombres()).toEqual(['València', 'Yecla']);
    expect(pagina().querySelector('[role=region]')?.getAttribute('aria-busy')).toBe('true');
    expect(document.activeElement).toBe(buscador());
    busqueda.flush(respuesta([PENA]));
    await estable();
    expect(nombres()).toEqual(['La Peña']);
    expect(pagina().querySelector('[role=region]')?.getAttribute('aria-busy')).toBeNull();
    expect(buscador().value).toBe('peña');
    expect(document.activeElement).toBe(buscador());
  });

  it('envía el texto tal cual, sin tildes o con ñ, y lo que decide el servidor es lo que se ve', async () => {
    await abrirPagina(respuesta([YECLA]));
    escribir('valencia');
    await esperarUrl({ busqueda: 'valencia' });
    peticion({ busqueda: 'valencia' }).flush(respuesta([VALENCIA]));
    await estable();
    expect(nombres()).toEqual(['València']);
    escribir('pena');
    await esperarUrl({ busqueda: 'pena' });
    peticion({ busqueda: 'pena' }).flush(respuesta([]));
    await estable();
    expect(estado()).toContain('Ningún municipio coincide con «pena».');
  });

  it('cancela una búsqueda que ya no es la última', async () => {
    await abrirPagina(respuesta([YECLA]));
    escribir('val');
    await esperarUrl({ busqueda: 'val' });
    const vieja = peticion({ busqueda: 'val' });
    escribir('valenc');
    await esperarUrl({ busqueda: 'valenc' });
    expect(vieja.cancelled).toBe(true);
    peticion({ busqueda: 'valenc' }).flush(respuesta([VALENCIA]));
    await estable();
    expect(nombres()).toEqual(['València']);
    expect(buscador().value).toBe('valenc');
  });

  it('no pierde lo que se escribe mientras se aplica la búsqueda anterior', async () => {
    await abrirPagina(respuesta([YECLA]));
    escribir('val');
    // Justo cuando empieza la navegación llega otra letra.
    const escucha = router().events.subscribe(() => {
      escucha.unsubscribe();
      escribir('vale');
    });
    await esperarUrl({ busqueda: 'val' });
    expect(buscador().value).toBe('vale');
    const vieja = peticion({ busqueda: 'val' });
    await esperarUrl({ busqueda: 'vale' });
    expect(vieja.cancelled).toBe(true);
    peticion({ busqueda: 'vale' }).flush(respuesta([VALENCIA]));
    await estable();
  });

  it('un texto en blanco, o volver a dejar el que había, no busca ni cambia de página', async () => {
    await abrirPagina(respuesta([YECLA], 50, 2), { pagina: '2' });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    escribir('   ');
    await vi.advanceTimersByTimeAsync(300);
    escribir('a');
    escribir('');
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();
    expect(consultaDe(router().url)).toEqual({ pagina: '2' });
    http.expectNone(({ url }) => url === URL);
  });

  it('al borrar la búsqueda desde el estado vacío conserva los filtros, vuelve a la primera página y enfoca el buscador', async () => {
    await abrirPagina(respuesta([]), { busqueda: 'zzz', comunidad: '10', provincia: '46' });
    const enlace = boton('Borrar búsqueda');
    enlace.focus();
    enlace.click();
    await esperarUrl({ comunidad: '10', provincia: '46' });
    peticion({ comunidad: '10', provincia: '46' }).flush(respuesta([VALENCIA]));
    await estable();
    expect(buscador().value).toBe('');
    expect(filtros()).toEqual(['Comunitat Valenciana', 'Valencia/València']);
    expect(nombres()).toEqual(['València']);
    expect(document.activeElement).toBe(buscador());
  });

  it('quita cada filtro por separado, conserva la búsqueda, reinicia la página y deja un foco estable', async () => {
    await abrirPagina(respuesta([VALENCIA], 21, 2), { busqueda: 'va', comunidad: '10', provincia: '46', pagina: '2' });
    expect(intervalo()).toBe('21–21 de 21');
    quitar('Comunitat Valenciana').focus();
    quitar('Comunitat Valenciana').click();
    await esperarUrl({ busqueda: 'va', provincia: '46' });
    // No se ven las filas del filtro anterior.
    expect(nombres()).toEqual([]);
    expect(estado()).toContain('Cargando');
    peticion({ busqueda: 'va', provincia: '46' }).flush(respuesta([VALENCIA]));
    await estable();
    expect(filtros()).toEqual(['Valencia/València']);
    expect(document.activeElement).toBe(boton('Nuevo municipio'));
    quitar('Valencia/València').click();
    await esperarUrl({ busqueda: 'va' });
    peticion({ busqueda: 'va' }).flush(respuesta([VALENCIA, YECLA]));
    await estable();
    expect(filtros()).toEqual([]);
    expect(buscador().value).toBe('va');
  });

  it('al quitar un filtro aplica también lo que se acaba de escribir', async () => {
    await abrirPagina(respuesta([VALENCIA]), { provincia: '46' });
    escribir('yec');
    quitar('Valencia/València').click();
    await esperarUrl({ busqueda: 'yec' });
    peticion({ busqueda: 'yec' }).flush(respuesta([YECLA]));
    await estable();
    expect(buscador().value).toBe('yec');
    await new Promise(seguir => setTimeout(seguir, 350));
    http.expectNone(({ url }) => url === URL);
  });

  it.each([
    [{ comunidad: '99' }, 404, 'No existe ninguna comunidad autónoma con el código 99', 'Comunidad autónoma 99'],
    [{ provincia: 'abc' }, 400, 'El código de provincia son dos cifras', 'Provincia abc'],
  ] as [Parametros, number, string, string][])('con el filtro no válido %o enseña el error y permite quitarlo', async (parametros, status, detail, etiqueta) => {
    await navegar(`?${new URLSearchParams(parametros)}`);
    responderListas({ comunidades: 'comunidad' in parametros, provincias: 'provincia' in parametros });
    peticion(parametros).flush({ status, detail }, { status, statusText: 'Error' });
    await estable();
    expect(pagina().querySelector('[role=alert]')?.textContent).toContain(detail);
    expect(filtros()).toEqual([etiqueta]);
    quitar(etiqueta).click();
    await esperarUrl({});
    peticion().flush(respuesta([YECLA]));
    await estable();
    expect(pagina().querySelector('[role=alert]')).toBeNull();
    expect(nombres()).toEqual(['Yecla']);
  });

  it('avanza hasta la última página, con su intervalo real, y vuelve con atrás', async () => {
    await abrirPagina(respuesta(Array.from({ length: 20 }, (_, i) => municipio(`460${10 + i}`, `Municipio ${i}`)), 22));
    expect(intervalo()).toBe('1–20 de 22');
    boton('Siguiente').focus();
    boton('Siguiente').click();
    await esperarUrl({ pagina: '2' });
    const segunda = peticion({ pagina: '2' });
    // Mientras llega se sigue viendo la primera, y el botón pulsado conserva el foco pero no hace nada.
    expect(intervalo()).toBe('1–20 de 22');
    expect(document.activeElement).toBe(boton('Siguiente'));
    boton('Siguiente').click();
    await Promise.resolve();
    expect(consultaDe(router().url)).toEqual({ pagina: '2' });
    segunda.flush(respuesta([VALENCIA, YECLA], 22, 2));
    await estable();
    expect(intervalo()).toBe('21–22 de 22');
    expect(boton('Siguiente').disabled).toBe(true);
    expect(document.activeElement).toBe(boton('Anterior'));
    await atras({});
    peticion().flush(respuesta([PENA], 22));
    await estable();
    expect(nombres()).toEqual(['La Peña']);
  });

  it('buscar no añade entradas al historial y atrás deja el buscador como dice la URL', async () => {
    await abrirPagina(respuesta([VALENCIA]), { busqueda: 'val', provincia: '46' });
    quitar('Valencia/València').click();
    await esperarUrl({ busqueda: 'val' });
    peticion({ busqueda: 'val' }).flush(respuesta([VALENCIA]));
    await estable();
    escribir('yec');
    await esperarUrl({ busqueda: 'yec' });
    peticion({ busqueda: 'yec' }).flush(respuesta([YECLA]));
    await estable();
    // Lo que se estaba escribiendo al ir atrás se olvida.
    escribir('yecl');
    await atras({ busqueda: 'val', provincia: '46' });
    responderListas({ provincias: true });
    peticion({ busqueda: 'val', provincia: '46' }).flush(respuesta([VALENCIA]));
    await estable();
    expect(buscador().value).toBe('val');
    expect(filtros()).toEqual(['Valencia/València']);
    await new Promise(seguir => setTimeout(seguir, 350));
    expect(consultaDe(router().url)).toEqual({ busqueda: 'val', provincia: '46' });
  });

  it.each(['abc', '0', '-3', '1.5', '', '01'])('corrige en la URL la página no válida «%s»', async valor => {
    await navegar(`?provincia=46&pagina=${valor}`);
    await esperarUrl({ provincia: '46' });
    responderListas({ provincias: true });
    peticion({ provincia: '46' }).flush(respuesta([VALENCIA]));
    await estable();
    expect(nombres()).toEqual(['València']);
  });

  it('una página detrás de la última lleva a la última, aunque no quepa en un entero', async () => {
    await navegar('?pagina=99999999999');
    await esperarUrl({ pagina: '2147483647' });
    peticion({ pagina: '2147483647' }).flush(respuesta([], 8132, 2147483647));
    await esperarUrl({ pagina: '407' });
    expect(estado()).toContain('Cargando');
    peticion({ pagina: '407' }).flush(respuesta([YECLA], 8132, 407));
    await estable();
    expect(nombres()).toEqual(['Yecla']);
  });

  it('abre una única edición desde la fila o desde su nombre y restaura el foco al cancelar', async () => {
    await abrirPagina(respuesta([VALENCIA, YECLA]));
    pagina().querySelector<HTMLTableCellElement>('tbody tr td')!.click();
    boton('València').click();
    const modal = await dialogo();
    expect(dialogos.openDialogs).toHaveLength(1);
    expect(await modal.getTitleText()).toBe('Editar municipio');
    expect(document.querySelector('mf-marco-dialogo')?.textContent).toContain('46250');
    pulsarDialogo('Cancelar');
    await esperarCierre();
    expect(document.activeElement).toBe(boton('València'));
    http.expectNone(({ url }) => url === URL);
    boton('Yecla').click();
    await dialogo();
    expect(document.querySelector('mf-marco-dialogo')?.textContent).toContain('30043');
    pulsarDialogo('Cancelar');
    await esperarCierre();
  });

  it('tras un alta repite la misma consulta', async () => {
    await abrirPagina(respuesta([VALENCIA]), { provincia: '46' });
    boton('Nuevo municipio').click();
    const modal = await dialogo();
    expect(await modal.getTitleText()).toBe('Nuevo municipio');
    const provincia = await modal.getHarness(MatAutocompleteHarness);
    await provincia.focus();
    await provincia.selectOption({ text: 'Valencia/València' });
    await provincia.blur();
    const campos = await modal.getAllHarnesses(MatInputHarness);
    await campos[0].setValue('La Peña');
    await campos.at(-1)!.setValue('999');
    pulsarDialogo('Guardar');
    const alta = http.expectOne({ method: 'POST', url: URL });
    expect(alta.request.body).toEqual({ codigo: '46999', nombre: 'La Peña' });
    alta.flush(PENA, { status: 201, statusText: 'Created' });
    await esperarCierre();
    peticion({ provincia: '46' }).flush(respuesta([PENA, VALENCIA]));
    await estable();
    expect(nombres()).toEqual(['La Peña', 'València']);
    expect(exito).toHaveBeenCalledOnce();
  });

  it('una edición que incorpora un resultado a la consulta conserva el foco en su fila', async () => {
    await abrirPagina(respuesta([VALENCIA]), { busqueda: 'val' });
    const accion = boton('València');
    await renombrar('València', '46250', 'Valencia');
    // Mientras se recarga la misma consulta se conservan las filas.
    expect(nombres()).toEqual(['València']);
    peticion({ busqueda: 'val' }).flush(respuesta([municipio('46250', 'Valencia'), PENA]));
    await estable();
    expect(nombres()).toEqual(['Valencia', 'La Peña']);
    expect(document.activeElement).toBe(accion);
  });

  it('una edición que saca el resultado de la búsqueda enseña que no hay y deja un foco estable', async () => {
    await abrirPagina(respuesta([VALENCIA]), { busqueda: 'val' });
    await renombrar('València', '46250', 'La Peña');
    peticion({ busqueda: 'val' }).flush(respuesta([]));
    await estable();
    expect(estado()).toContain('Ningún municipio coincide con «val».');
    expect(document.activeElement).toBe(boton('Nuevo municipio'));
  });

  it('al borrar la última fila de la última página pasa a la anterior sin enseñarla vacía', async () => {
    await abrirPagina(respuesta([YECLA], 21, 2), { pagina: '2' });
    expect(intervalo()).toBe('21–21 de 21');
    await borrar('Yecla', '30043');
    peticion({ pagina: '2' }).flush(respuesta([], 20, 2));
    await esperarUrl({});
    expect(estado()).toBeUndefined();
    peticion().flush(respuesta([VALENCIA], 20));
    await estable();
    expect(nombres()).toEqual(['València']);
    expect(document.activeElement).toBe(boton('Nuevo municipio'));
  });

  it('al borrar el último municipio de la consulta enseña el estado vacío', async () => {
    await abrirPagina(respuesta([YECLA]), { provincia: '30' });
    await borrar('Yecla', '30043');
    peticion({ provincia: '30' }).flush(respuesta([]));
    await estable();
    expect(estado()).toBe('Esta provincia no tiene municipios.');
    expect(filtros()).toEqual(['Murcia']);
  });
});
