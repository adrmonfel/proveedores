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
import type { ProvinciaDetalle } from '../../../../api/provincia/provincia.model';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { TerritorioMunicipios } from '../territorio-municipios/territorio-municipios';
import { TerritorioProvincias } from './territorio-provincias';

const RUTA = '/territorios/provincias';
const URL = '/api/provincias';
const URL_COMUNIDADES = '/api/comunidades';
const COMUNIDADES: Comunidad[] = [
  { codigo: '10', nombre: 'Comunitat Valenciana', provincias: 2, municipios: 266 },
  { codigo: '00', nombre: 'La Peña', provincias: 0, municipios: 0 },
  { codigo: '14', nombre: 'Región de Murcia', provincias: 1, municipios: 45 },
];
const VALENCIANA = { codigo: '10', nombre: 'Comunitat Valenciana' };
const REGION = { codigo: '14', nombre: 'Región de Murcia' };
const MURCIA: ProvinciaDetalle = { codigo: '30', nombre: 'Murcia', comunidad: REGION, municipios: 45 };
const NUEVA: ProvinciaDetalle = { codigo: '00', nombre: 'A Nueva', comunidad: VALENCIANA, municipios: 0 };
const VALENCIA: ProvinciaDetalle = { codigo: '46', nombre: 'Valencia/València', comunidad: VALENCIANA, municipios: 266 };
const FILA_MURCIA = ['Murcia', 'Región de Murcia', '45'];
const FILA_NUEVA = ['A Nueva', 'Comunitat Valenciana', '0'];
const FILA_VALENCIA = ['Valencia/València', 'Comunitat Valenciana', '266'];

describe('TerritorioProvincias', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let dialogos: MatDialog;
  const exito = vi.fn();

  beforeEach(async () => {
    exito.mockClear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClientTesting(),
      provideRouter([{ path: 'territorios/provincias', component: TerritorioProvincias }]),
      { provide: Avisos, useValue: { exito } },
    ] });
    http = TestBed.inject(HttpTestingController);
    dialogos = TestBed.inject(MatDialog);
    harness = await RouterTestingHarness.create();
  });

  afterEach(async () => {
    http.verify();
    dialogos.closeAll();
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
  });

  const pagina = () => harness.routeNativeElement!;
  const estable = () => harness.fixture.whenStable();
  const urlProvincias = (comunidad = '') => comunidad ? `${URL}?comunidad=${comunidad}` : URL;

  async function navegar(comunidad = '') {
    await harness.navigateByUrl(comunidad ? `${RUTA}?comunidad=${comunidad}` : RUTA);
    TestBed.tick();
  }

  function peticion(comunidad = '') {
    TestBed.tick();
    return http.expectOne({ method: 'GET', url: urlProvincias(comunidad) });
  }

  function responderComunidades(comunidades = COMUNIDADES) {
    TestBed.tick();
    http.expectOne({ method: 'GET', url: URL_COMUNIDADES }).flush(comunidades);
  }

  async function abrirPagina(provincias = [NUEVA, MURCIA, VALENCIA], comunidad = '') {
    await navegar(comunidad);
    if (comunidad) {
      responderComunidades();
    }
    peticion(comunidad).flush(provincias);
    await estable();
  }

  function boton(texto: string, contenedor: ParentNode = pagina()): HTMLButtonElement {
    const encontrado = Array.from(contenedor.querySelectorAll('button')).find(b => b.textContent?.trim() === texto);
    if (!encontrado) {
      throw new Error(`No está el botón ${texto}`);
    }
    return encontrado;
  }

  const filas = () => Array.from(pagina().querySelectorAll('tbody tr')).map(fila =>
    Array.from(fila.querySelectorAll('th, td')).map(celda => celda.textContent?.trim()));
  const filtro = () => pagina().querySelector('[aria-label="Filtros activos"] li')?.firstChild?.textContent?.trim();
  const quitar = () => pagina().querySelector<HTMLButtonElement>('button[aria-label^="Quitar filtro"]')!;
  const estado = () => pagina().querySelector('[role="status"]')?.textContent?.trim();

  /** Espera al formulario, que pide sus propias comunidades. */
  async function dialogo(): Promise<MatDialogHarness> {
    responderComunidades();
    await estable();
    return TestbedHarnessEnvironment.documentRootLoader(harness.fixture).getHarness(MatDialogHarness);
  }

  function pulsarDialogo(texto: string) {
    boton(texto, document.querySelector('mf-marco-dialogo')!).click();
    TestBed.tick();
  }

  const esperarCierre = () => vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));

  async function elegirComunidad(modal: MatDialogHarness, texto: string) {
    const comunidad = await modal.getHarness(MatAutocompleteHarness);
    await comunidad.clear();
    await comunidad.focus();
    await comunidad.selectOption({ text: texto });
    await comunidad.blur();
  }

  it('un nombre con variantes puede cambiar de línea después de la barra, sin cambiar su texto', async () => {
    await abrirPagina();
    expect(boton('Valencia/València').textContent).toBe('Valencia/València');
    expect(boton('Valencia/València').querySelector('wbr')?.previousSibling?.textContent).toBe('Valencia/');
    expect(boton('Murcia').textContent).toBe('Murcia');
  });

  it('sin filtro carga todas las provincias, con el código oculto y sin pedir las comunidades', async () => {
    await navegar();
    expect(pagina().querySelector('h1')?.textContent).toBe('Provincias');
    expect(pagina().querySelector('header p')?.textContent).toBe('Pulsa una provincia para editarla, o su número para ver sus municipios.');
    expect(estado()).toContain('Cargando');
    peticion().flush([NUEVA, MURCIA, VALENCIA]);
    await estable();
    http.expectNone(URL_COMUNIDADES);
    expect(Array.from(pagina().querySelectorAll('thead th')).map(th => th.textContent?.trim())).toEqual(['Nombre', 'Comunidad', 'Municipios']);
    expect(filas()).toEqual([FILA_NUEVA, FILA_MURCIA, FILA_VALENCIA]);
    expect(Array.from(pagina().querySelectorAll('table a')).map(a => [a.getAttribute('aria-label'), a.getAttribute('href')])).toEqual([
      ['0 municipios de A Nueva', '/territorios/municipios?provincia=00'],
      ['45 municipios de Murcia', '/territorios/municipios?provincia=30'],
      ['266 municipios de Valencia/València', '/territorios/municipios?provincia=46'],
    ]);
    expect(filtro()).toBeUndefined();
  });

  it('distingue el listado vacío general del que produce el filtro', async () => {
    await abrirPagina([]);
    expect(estado()).toBe('No hay provincias.');
    await navegar('00');
    responderComunidades();
    peticion('00').flush([]);
    await estable();
    expect(estado()).toBe('Esta comunidad autónoma no tiene provincias.');
    expect(filtro()).toBe('La Peña');
  });

  it('aplica el filtro de la URL y al quitarlo carga todas y deja un foco estable', async () => {
    await abrirPagina([VALENCIA], '10');
    expect(filas()).toEqual([FILA_VALENCIA]);
    expect(filtro()).toBe('Comunitat Valenciana');
    expect(quitar().getAttribute('aria-label')).toBe('Quitar filtro Comunitat Valenciana');
    quitar().focus();
    quitar().click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe(RUTA));
    peticion().flush([MURCIA, VALENCIA]);
    await estable();
    expect(filtro()).toBeUndefined();
    expect(filas()).toEqual([FILA_MURCIA, FILA_VALENCIA]);
    expect(document.activeElement).toBe(boton('Nueva provincia'));
  });

  it('sigue el filtro con atrás del navegador y no enseña las filas del anterior', async () => {
    await abrirPagina([VALENCIA], '10');
    await navegar('14');
    expect(filas()).toEqual([]);
    expect(estado()).toContain('Cargando');
    // La lista de comunidades ya cargada vale para el filtro nuevo.
    http.expectNone(URL_COMUNIDADES);
    expect(filtro()).toBe('Región de Murcia');
    peticion('14').flush([MURCIA]);
    await estable();
    expect(filas()).toEqual([FILA_MURCIA]);
    // La navegación inicial de la aplicación es la que hace al router escuchar el historial.
    TestBed.inject(Router).setUpLocationChangeListener();
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe(`${RUTA}?comunidad=10`));
    peticion('10').flush([VALENCIA]);
    await estable();
    expect(filtro()).toBe('Comunitat Valenciana');
    expect(filas()).toEqual([FILA_VALENCIA]);
  });

  it.each([
    ['99', 404, 'No existe ninguna comunidad autónoma con el código 99'],
    ['abc', 400, 'El código de comunidad autónoma son dos cifras'],
  ])('con el filtro no válido %s enseña el error y permite quitarlo', async (codigo, status, detail) => {
    await navegar(codigo);
    expect(filtro()).toBe('Comunidad autónoma');
    responderComunidades();
    peticion(codigo).flush({ status, detail }, { status, statusText: 'Error' });
    await estable();
    expect(pagina().querySelector('[role="alert"]')?.textContent).toContain(detail);
    expect(filtro()).toBe(`Comunidad autónoma ${codigo}`);
    quitar().click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe(RUTA));
    peticion().flush([MURCIA]);
    await estable();
    expect(pagina().querySelector('[role="alert"]')).toBeNull();
    expect(filas()).toEqual([FILA_MURCIA]);
  });

  it('si falla la lista de comunidades, el nombre del filtro sale de las provincias', async () => {
    await navegar('14');
    http.expectOne(URL_COMUNIDADES).flush(null, { status: 500, statusText: 'Error' });
    peticion('14').flush([MURCIA]);
    await estable();
    expect(filtro()).toBe('Región de Murcia');
    expect(pagina().querySelector('[role="alert"]')).toBeNull();
  });

  it('reintenta también la lista de comunidades si las dos cargas han fallado', async () => {
    await navegar('14');
    const fallo = { status: 500, statusText: 'Error' };
    http.expectOne(URL_COMUNIDADES).flush(null, fallo);
    peticion('14').flush(null, fallo);
    await estable();
    expect(pagina().querySelector('[role="alert"]')?.textContent).toContain('No se ha podido conectar');
    boton('Reintentar').click();
    responderComunidades();
    peticion('14').flush([MURCIA]);
    await estable();
    expect(filtro()).toBe('Región de Murcia');
    expect(filas()).toEqual([FILA_MURCIA]);
  });

  it('abre una única edición desde la fila o desde su nombre y restaura el foco al cancelar', async () => {
    await abrirPagina();
    pagina().querySelector<HTMLTableCellElement>('tbody tr td')!.click();
    boton('A Nueva').click();
    const modal = await dialogo();
    expect(dialogos.openDialogs).toHaveLength(1);
    expect(await modal.getTitleText()).toBe('Editar provincia');
    expect(document.querySelector('mf-marco-dialogo dd')?.textContent).toBe('00');
    pulsarDialogo('Cancelar');
    await esperarCierre();
    expect(document.activeElement).toBe(boton('A Nueva'));
    http.expectNone(URL);
    boton('Murcia').click();
    await dialogo();
    expect(document.querySelector('mf-marco-dialogo dd')?.textContent).toBe('30');
    pulsarDialogo('Cancelar');
    await esperarCierre();
  });

  it('actualiza el listado tras un alta', async () => {
    await abrirPagina([MURCIA]);
    boton('Nueva provincia').click();
    const modal = await dialogo();
    expect(await modal.getTitleText()).toBe('Nueva provincia');
    const [codigo, nombre] = await modal.getAllHarnesses(MatInputHarness);
    await codigo.setValue('00');
    await nombre.setValue('A Nueva');
    await elegirComunidad(modal, 'Comunitat Valenciana');
    pulsarDialogo('Guardar');
    const alta = http.expectOne({ method: 'POST', url: URL });
    expect(alta.request.body).toEqual({ codigo: '00', nombre: 'A Nueva', comunidad: '10' });
    alta.flush(NUEVA, { status: 201, statusText: 'Created' });
    await esperarCierre();
    peticion().flush([NUEVA, MURCIA]);
    await estable();
    expect(filas()).toEqual([FILA_NUEVA, FILA_MURCIA]);
    expect(exito).toHaveBeenCalledExactlyOnceWith('Provincia guardada.');
  });

  it('tras editar recarga con el mismo filtro y conserva las filas y el foco', async () => {
    await abrirPagina([NUEVA, VALENCIA], '10');
    const accion = boton('A Nueva');
    accion.click();
    const modal = await dialogo();
    const [nombre] = await modal.getAllHarnesses(MatInputHarness);
    await nombre.setValue('A Novísima');
    pulsarDialogo('Guardar');
    const editada = { ...NUEVA, nombre: 'A Novísima' };
    http.expectOne({ method: 'PUT', url: `${URL}/00` }).flush(editada);
    await esperarCierre();
    const recarga = peticion('10');
    expect(filas()).toEqual([FILA_NUEVA, FILA_VALENCIA]);
    expect(filtro()).toBe('Comunitat Valenciana');
    recarga.flush([editada, VALENCIA]);
    await estable();
    expect(boton('A Novísima')).toBe(accion);
    expect(document.activeElement).toBe(accion);
    expect(TestBed.inject(Router).url).toBe(`${RUTA}?comunidad=10`);
  });

  it('retira del filtro la provincia trasladada, conserva su nombre y deja un foco estable', async () => {
    await abrirPagina([NUEVA], '10');
    boton('A Nueva').click();
    const modal = await dialogo();
    await elegirComunidad(modal, 'Región de Murcia');
    pulsarDialogo('Guardar');
    const cambio = http.expectOne({ method: 'PUT', url: `${URL}/00` });
    expect(cambio.request.body).toEqual({ nombre: 'A Nueva', comunidad: '14' });
    cambio.flush({ ...NUEVA, comunidad: REGION });
    await esperarCierre();
    peticion('10').flush([]);
    await estable();
    expect(filas()).toEqual([]);
    expect(estado()).toBe('Esta comunidad autónoma no tiene provincias.');
    expect(filtro()).toBe('Comunitat Valenciana');
    expect(document.activeElement).toBe(boton('Nueva provincia'));
  });

  it('retira una provincia borrada y deja un foco estable en el alta', async () => {
    await abrirPagina();
    boton('A Nueva').click();
    await dialogo();
    pulsarDialogo('Borrar');
    await estable();
    pulsarDialogo('Borrar');
    http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush(null, { status: 204, statusText: 'No Content' });
    await esperarCierre();
    peticion().flush([MURCIA, VALENCIA]);
    await estable();
    expect(filas()).toEqual([FILA_MURCIA, FILA_VALENCIA]);
    expect(document.activeElement).toBe(boton('Nueva provincia'));
    expect(exito).toHaveBeenCalledExactlyOnceWith('Provincia borrada.');
  });
});

describe('TerritorioProvincias: navegación a sus municipios', () => {
  const ORIGEN = `${RUTA}?comunidad=10`;
  const DESTINO = '/territorios/municipios?provincia=46';
  const MUNICIPIOS = {
    elementos: [{ codigo: '46250', nombre: 'València', provincia: { codigo: '46', nombre: 'Valencia/València' }, comunidad: VALENCIANA }],
    total: 1, pagina: 1, tamano: 20,
  };
  const ENLACE = 'Ver los municipios de Valencia/València';
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let dialogos: MatDialog;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClientTesting(),
      provideRouter([
        { path: 'territorios/provincias', component: TerritorioProvincias },
        { path: 'territorios/municipios', component: TerritorioMunicipios },
      ]),
    ] });
    http = TestBed.inject(HttpTestingController);
    dialogos = TestBed.inject(MatDialog);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create(ORIGEN);
    TestBed.tick();
    http.expectOne(URL_COMUNIDADES).flush(COMUNIDADES);
    http.expectOne(`${URL}?comunidad=10`).flush([VALENCIA]);
    await harness.fixture.whenStable();
  });

  afterEach(async () => {
    http.verify();
    dialogos.closeAll();
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
  });

  const pagina = () => harness.routeNativeElement!;
  const modal = () => document.querySelector<HTMLElement>('mf-marco-dialogo')!;
  const titulo = () => modal().querySelector('h2')?.textContent;
  const filtros = () => Array.from(pagina().querySelectorAll('[aria-label="Filtros activos"] li'))
    .map(li => li.firstChild?.textContent?.trim());

  async function pulsar(texto: string, contenedor: ParentNode = modal()) {
    Array.from(contenedor.querySelectorAll<HTMLElement>('button, a')).find(b => b.textContent?.trim() === texto)!.click();
    TestBed.tick();
    await harness.fixture.whenStable();
  }

  async function abrir() {
    pagina().querySelector<HTMLButtonElement>('tbody th button')!.click();
    TestBed.tick();
    http.expectOne(URL_COMUNIDADES).flush(COMUNIDADES);
    await harness.fixture.whenStable();
  }

  /** Solo llega el filtro de la provincia: el de la comunidad del listado de origen no se arrastra. */
  async function comprobarMunicipiosFiltrados() {
    await vi.waitFor(() => expect(router.url).toBe(DESTINO));
    TestBed.tick();
    http.expectOne(URL).flush([MURCIA, VALENCIA]);
    http.expectOne('/api/municipios?provincia=46&pagina=1').flush(MUNICIPIOS);
    await harness.fixture.whenStable();
    expect(dialogos.openDialogs).toHaveLength(0);
    expect(pagina().querySelector('h1')?.textContent).toBe('Municipios');
    expect(filtros()).toEqual(['Valencia/València']);
  }

  it('el recuento abre los municipios filtrados sin abrir la fila, y el filtro se puede retirar', async () => {
    pagina().querySelector<HTMLAnchorElement>('a[aria-label="266 municipios de Valencia/València"]')!.click();
    expect(dialogos.openDialogs).toHaveLength(0);
    await comprobarMunicipiosFiltrados();
    pagina().querySelector<HTMLButtonElement>('button[aria-label="Quitar filtro Valencia/València"]')!.click();
    await vi.waitFor(() => expect(router.url).toBe('/territorios/municipios'));
    TestBed.tick();
    http.expectOne('/api/municipios?pagina=1').flush(MUNICIPIOS);
    await harness.fixture.whenStable();
    expect(filtros()).toEqual([]);
  });

  it('desde el bloqueo sin cambios navega directamente', async () => {
    await abrir();
    await pulsar('Borrar');
    modal().querySelector('a')!.click();
    await comprobarMunicipiosFiltrados();
  });

  it('desde el bloqueo con cambios solo navega al confirmar el descarte', async () => {
    await abrir();
    const nombre = modal().querySelector<HTMLInputElement>('input[type="text"]')!;
    nombre.value = 'Otro nombre';
    nombre.dispatchEvent(new Event('input'));
    await pulsar('Borrar');
    await pulsar(ENLACE);
    expect(titulo()).toBe('Tienes cambios sin guardar');
    await pulsar('Seguir editando');
    expect(router.url).toBe(ORIGEN);
    expect(titulo()).toBe('Editar provincia');
    expect(nombre.value).toBe('Otro nombre');
    await pulsar('Borrar');
    await pulsar(ENLACE);
    modal().querySelector<HTMLButtonElement>('.c-boton--funcion-peligrosa')!.click();
    await comprobarMunicipiosFiltrados();
  });
});
