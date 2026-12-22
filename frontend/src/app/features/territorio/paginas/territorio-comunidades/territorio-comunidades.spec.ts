import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { TerritorioMunicipios } from '../territorio-municipios/territorio-municipios';
import { TerritorioProvincias } from '../territorio-provincias/territorio-provincias';
import { TerritorioComunidades } from './territorio-comunidades';

const URL = '/api/comunidades';
const CEUTA: Comunidad = { codigo: '18', nombre: 'Ceuta', provincias: 1, municipios: 1 };
const VALENCIANA: Comunidad = { codigo: '10', nombre: 'Comunitat Valenciana', provincias: 3, municipios: 542 };
const VACIA: Comunidad = { codigo: '00', nombre: 'La Peña', provincias: 0, municipios: 0 };
const COMUNIDADES = [CEUTA, VALENCIANA, VACIA];

describe('TerritorioComunidades', () => {
  let fixture: ComponentFixture<TerritorioComunidades>;
  let pagina: HTMLElement;
  let http: HttpTestingController;
  let dialogos: MatDialog;
  const exito = vi.fn();

  beforeEach(() => {
    exito.mockClear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClientTesting(), provideRouter([]), { provide: Avisos, useValue: { exito } },
    ] });
    http = TestBed.inject(HttpTestingController);
    dialogos = TestBed.inject(MatDialog);
    fixture = TestBed.createComponent(TerritorioComunidades);
    pagina = fixture.nativeElement;
    TestBed.tick();
  });

  afterEach(async () => {
    http.verify();
    dialogos.closeAll();
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
  });

  async function responder(comunidades: Comunidad[] = COMUNIDADES) {
    TestBed.tick();
    http.expectOne({ method: 'GET', url: URL }).flush(comunidades);
    await fixture.whenStable();
  }

  function boton(texto: string, contenedor: ParentNode = pagina): HTMLButtonElement {
    const encontrado = Array.from(contenedor.querySelectorAll('button')).find(b => b.textContent?.trim() === texto);
    if (!encontrado) {
      throw new Error(`No está el botón ${texto}`);
    }
    return encontrado;
  }

  const filas = () => Array.from(pagina.querySelectorAll('tbody tr')).map(fila =>
    Array.from(fila.querySelectorAll('th, td')).map(celda => celda.textContent?.trim()));

  async function dialogo(): Promise<MatDialogHarness> {
    await fixture.whenStable();
    return TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatDialogHarness);
  }

  function pulsarDialogo(texto: string) {
    boton(texto, document.querySelector('mf-marco-dialogo')!).click();
    TestBed.tick();
  }

  async function esperarRecarga(datos: Comunidad[]) {
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
    await responder(datos);
  }

  it('carga el listado en el orden de la API con código oculto y los dos recuentos enlazados', async () => {
    expect(pagina.querySelector('h1')?.textContent).toBe('Comunidades autónomas');
    expect(pagina.querySelector('header p')?.textContent).toBe('Pulsa una comunidad para editarla, o sus números para ver sus provincias o municipios.');
    expect(boton('Nueva comunidad autónoma')).toBeTruthy();
    expect(pagina.querySelector('[role="status"]')?.textContent).toContain('Cargando');
    expect(pagina.querySelector('table')).toBeNull();
    await responder();
    expect(Array.from(pagina.querySelectorAll('thead th')).map(th => th.textContent?.trim())).toEqual(['Nombre', 'Provincias', 'Municipios']);
    expect(filas()).toEqual([['Ceuta', '1', '1'], ['Comunitat Valenciana', '3', '542'], ['La Peña', '0', '0']]);
    expect(Array.from(pagina.querySelectorAll('table a')).map(a => [a.getAttribute('aria-label'), a.getAttribute('href')])).toEqual([
      ['1 provincia de Ceuta', '/territorios/provincias?comunidad=18'],
      ['1 municipio de Ceuta', '/territorios/municipios?comunidad=18'],
      ['3 provincias de Comunitat Valenciana', '/territorios/provincias?comunidad=10'],
      ['542 municipios de Comunitat Valenciana', '/territorios/municipios?comunidad=10'],
      ['0 provincias de La Peña', '/territorios/provincias?comunidad=00'],
      ['0 municipios de La Peña', '/territorios/municipios?comunidad=00'],
    ]);
    expect(filas().flat()).not.toContain('00');
    expect(boton('La Peña').type).toBe('button');
    expect(pagina.querySelector('mf-tarjeta-tabla')?.classList.contains('c-panel')).toBe(true);
  });

  it('el nombre del enlace lleva el recuento con el separador de miles español', async () => {
    await responder([{ codigo: '07', nombre: 'Castilla y León', provincias: 9, municipios: 2248 }]);
    expect(pagina.querySelectorAll('table a')[1].getAttribute('aria-label')).toBe('2.248 municipios de Castilla y León');
  });

  it('muestra errores, permite reintentar una carga y trata un listado vacío', async () => {
    http.expectOne(URL).flush({ status: 500, detail: 'No se pudo consultar' }, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain('No se pudo consultar');
    boton('Reintentar').click();
    await responder([]);
    expect(pagina.querySelector('[role="status"]')?.textContent?.trim()).toBe('No hay comunidades autónomas.');
    expect(pagina.querySelector('table')).toBeNull();
  });

  it('abre la edición al pulsar una celda de la fila y restaura el foco al cancelar', async () => {
    await responder();
    pagina.querySelector<HTMLTableCellElement>('tbody tr td')!.click();
    const modal = await dialogo();
    expect(await modal.getTitleText()).toBe('Editar comunidad autónoma');
    const [nombre] = await modal.getAllHarnesses(MatInputHarness);
    expect(document.querySelector('mf-marco-dialogo dd')?.textContent).toBe('18');
    expect(await nombre.getValue()).toBe('Ceuta');
    pulsarDialogo('Cancelar');
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
    expect(document.activeElement).toBe(boton('Ceuta'));
    http.expectNone(URL);
  });

  it('el nombre de la fila es una acción nativa de teclado y abre una única edición', async () => {
    await responder();
    const accion = boton('La Peña');
    accion.focus();
    expect(document.activeElement).toBe(accion);
    accion.click();
    accion.click();
    const modal = await dialogo();
    expect(dialogos.openDialogs).toHaveLength(1);
    expect(await modal.getTitleText()).toBe('Editar comunidad autónoma');
    const [nombre] = await modal.getAllHarnesses(MatInputHarness);
    expect(await nombre.getValue()).toBe('La Peña');
    pulsarDialogo('Cancelar');
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
  });

  it('abre el alta y actualiza el listado tras guardar', async () => {
    await responder([CEUTA]);
    boton('Nueva comunidad autónoma').click();
    const modal = await dialogo();
    expect(await modal.getTitleText()).toBe('Nueva comunidad autónoma');
    const [codigo, nombre] = await modal.getAllHarnesses(MatInputHarness);
    expect(await codigo.getValue()).toBe('');
    await codigo.setValue('00');
    await nombre.setValue('La Peña');
    pulsarDialogo('Guardar');
    const alta = http.expectOne({ method: 'POST', url: URL });
    expect(alta.request.body).toEqual({ codigo: '00', nombre: 'La Peña' });
    alta.flush(VACIA, { status: 201, statusText: 'Created' });
    await esperarRecarga([CEUTA, VACIA]);
    expect(filas()).toEqual([['Ceuta', '1', '1'], ['La Peña', '0', '0']]);
    expect(exito).toHaveBeenCalledExactlyOnceWith('Comunidad autónoma guardada.');
  });

  it('actualiza la comunidad editada y conserva el código como clave de fila', async () => {
    await responder();
    const accionAntes = boton('La Peña');
    accionAntes.click();
    const modal = await dialogo();
    const [nombre] = await modal.getAllHarnesses(MatInputHarness);
    await nombre.setValue('La Pena');
    pulsarDialogo('Guardar');
    const cambio = http.expectOne({ method: 'PUT', url: `${URL}/00` });
    expect(cambio.request.body).toEqual({ nombre: 'La Pena' });
    const editada = { ...VACIA, nombre: 'La Pena' };
    cambio.flush(editada);
    await esperarRecarga([CEUTA, VALENCIANA, editada]);
    expect(boton('La Pena')).toBe(accionAntes);
    expect(filas()[2]).toEqual(['La Pena', '0', '0']);
  });

  it('retira una comunidad borrada al recargar y deja un foco estable en el alta', async () => {
    await responder();
    boton('La Peña').click();
    await dialogo();
    pulsarDialogo('Borrar');
    await fixture.whenStable();
    pulsarDialogo('Borrar');
    http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush(null, { status: 204, statusText: 'No Content' });
    await esperarRecarga([CEUTA, VALENCIANA]);
    expect(filas()).toEqual([['Ceuta', '1', '1'], ['Comunitat Valenciana', '3', '542']]);
    expect(document.activeElement).toBe(boton('Nueva comunidad autónoma'));
    expect(exito).toHaveBeenCalledExactlyOnceWith('Comunidad autónoma borrada.');
  });
});

describe('TerritorioComunidades: navegación a sus provincias y municipios', () => {
  const COMUNIDADES_URL = '/territorios/comunidades';
  const PROVINCIAS_URL = '/territorios/provincias?comunidad=10';
  const VALENCIA = {
    codigo: '46', nombre: 'Valencia/València', comunidad: { codigo: '10', nombre: 'Comunitat Valenciana' }, municipios: 266,
  };
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let dialogos: MatDialog;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClientTesting(),
      provideRouter([
        { path: 'territorios/comunidades', component: TerritorioComunidades },
        { path: 'territorios/provincias', component: TerritorioProvincias },
        { path: 'territorios/municipios', component: TerritorioMunicipios },
      ]),
    ] });
    http = TestBed.inject(HttpTestingController);
    dialogos = TestBed.inject(MatDialog);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create(COMUNIDADES_URL);
    TestBed.tick();
    http.expectOne(URL).flush(COMUNIDADES);
    await harness.fixture.whenStable();
  });

  afterEach(async () => {
    http.verify();
    dialogos.closeAll();
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
  });

  const pagina = () => harness.routeNativeElement!;
  const modal = () => document.querySelector<HTMLElement>('mf-marco-dialogo')!;
  const recuento = () => pagina().querySelector<HTMLAnchorElement>('a[aria-label="3 provincias de Comunitat Valenciana"]')!;
  const filtro = () => pagina().querySelector('[aria-label="Filtros activos"] li')?.firstChild?.textContent?.trim();

  async function pulsar(texto: string, contenedor: ParentNode) {
    Array.from(contenedor.querySelectorAll<HTMLElement>('button, a')).find(b => b.textContent?.trim() === texto)!.click();
    TestBed.tick();
    await harness.fixture.whenStable();
  }

  async function comprobarProvinciasFiltradas() {
    await vi.waitFor(() => expect(router.url).toBe(PROVINCIAS_URL));
    TestBed.tick();
    http.expectOne(URL).flush(COMUNIDADES);
    http.expectOne('/api/provincias?comunidad=10').flush([VALENCIA]);
    await harness.fixture.whenStable();
    expect(pagina().querySelector('h1')?.textContent).toBe('Provincias');
    expect(filtro()).toBe('Comunitat Valenciana');
    expect(pagina().querySelectorAll('tbody tr')).toHaveLength(1);
  }

  it('el recuento abre las provincias filtradas sin abrir la fila, y el filtro se puede retirar', async () => {
    recuento().click();
    expect(dialogos.openDialogs).toHaveLength(0);
    await comprobarProvinciasFiltradas();
    expect(dialogos.openDialogs).toHaveLength(0);
    pagina().querySelector<HTMLButtonElement>('button[aria-label="Quitar filtro Comunitat Valenciana"]')!.click();
    await vi.waitFor(() => expect(router.url).toBe('/territorios/provincias'));
    TestBed.tick();
    http.expectOne('/api/provincias').flush([VALENCIA]);
    await harness.fixture.whenStable();
    expect(filtro()).toBeUndefined();
  });

  it('el recuento de municipios los abre filtrados sin abrir la fila, y el filtro se puede retirar', async () => {
    const municipios = {
      elementos: [{
        codigo: '46250', nombre: 'València', comunidad: VALENCIA.comunidad,
        provincia: { codigo: '46', nombre: 'Valencia/València' },
      }], total: 1, pagina: 1, tamano: 20,
    };
    pagina().querySelector<HTMLAnchorElement>('a[aria-label="542 municipios de Comunitat Valenciana"]')!.click();
    await vi.waitFor(() => expect(router.url).toBe('/territorios/municipios?comunidad=10'));
    TestBed.tick();
    http.expectOne(URL).flush(COMUNIDADES);
    http.expectOne('/api/municipios?comunidad=10&pagina=1').flush(municipios);
    await harness.fixture.whenStable();
    expect(dialogos.openDialogs).toHaveLength(0);
    expect(pagina().querySelector('h1')?.textContent).toBe('Municipios');
    expect(filtro()).toBe('Comunitat Valenciana');
    pagina().querySelector<HTMLButtonElement>('button[aria-label="Quitar filtro Comunitat Valenciana"]')!.click();
    await vi.waitFor(() => expect(router.url).toBe('/territorios/municipios'));
    TestBed.tick();
    http.expectOne('/api/municipios?pagina=1').flush(municipios);
    await harness.fixture.whenStable();
    expect(filtro()).toBeUndefined();
  });

  it('desde el bloqueo sin cambios navega directamente', async () => {
    await pulsar('Comunitat Valenciana', pagina());
    await pulsar('Borrar', modal());
    modal().querySelector('a')!.click();
    await comprobarProvinciasFiltradas();
    expect(dialogos.openDialogs).toHaveLength(0);
  });

  it('desde el bloqueo con cambios espera a que se confirme el descarte', async () => {
    await pulsar('Comunitat Valenciana', pagina());
    const nombre = modal().querySelector<HTMLInputElement>('input[type="text"]')!;
    nombre.value = 'Otro nombre';
    nombre.dispatchEvent(new Event('input'));
    await pulsar('Borrar', modal());
    await pulsar('Ver las provincias de Comunitat Valenciana', modal());
    expect(modal().querySelector('h2')?.textContent).toBe('Tienes cambios sin guardar');
    await pulsar('Seguir editando', modal());
    expect(router.url).toBe(COMUNIDADES_URL);
    expect(modal().querySelector('h2')?.textContent).toBe('Editar comunidad autónoma');
    expect(nombre.isConnected).toBe(true);
    expect(nombre.value).toBe('Otro nombre');
    await pulsar('Borrar', modal());
    await pulsar('Ver las provincias de Comunitat Valenciana', modal());
    modal().querySelector<HTMLButtonElement>('.c-boton--funcion-peligrosa')!.click();
    await comprobarProvinciasFiltradas();
  });

  it('cancelar la navegación y descartar después con Cancelar se queda en el listado', async () => {
    await pulsar('Comunitat Valenciana', pagina());
    const nombre = modal().querySelector<HTMLInputElement>('input[type="text"]')!;
    nombre.value = 'Otro nombre';
    nombre.dispatchEvent(new Event('input'));
    await pulsar('Borrar', modal());
    await pulsar('Ver las provincias de Comunitat Valenciana', modal());
    await pulsar('Seguir editando', modal());
    await pulsar('Cancelar', modal());
    await pulsar('Descartar cambios', modal());
    await vi.waitFor(() => expect(dialogos.openDialogs).toHaveLength(0));
    await harness.fixture.whenStable();
    expect(router.url).toBe(COMUNIDADES_URL);
  });
});
