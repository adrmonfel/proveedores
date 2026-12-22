import { InteractivityChecker } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { provideRouter } from '@angular/router';

import type { MunicipioCompleto } from '../../../../api/municipio/municipio.model';
import type { ProvinciaDetalle } from '../../../../api/provincia/provincia.model';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { OPCIONES_DIALOGO_FORMULARIO } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';
import { FormularioMunicipio, ResultadoFormularioMunicipio } from './formulario-municipio';

@Component({ template: '<button type="button">Abrir</button>' })
class PaginaPrueba {}

const COMUNITAT = { codigo: '10', nombre: 'Comunitat Valenciana' };
const CASTILLA = { codigo: '08', nombre: 'Castilla-La Mancha' };
const PROVINCIAS: ProvinciaDetalle[] = [
  { codigo: '02', nombre: 'Albacete', comunidad: CASTILLA, municipios: 87 },
  { codigo: '12', nombre: 'Castellón/Castelló', comunidad: COMUNITAT, municipios: 135 },
  { codigo: '46', nombre: 'Valencia/València', comunidad: COMUNITAT, municipios: 266 },
];
const MUNICIPIO: MunicipioCompleto = {
  codigo: '12007', nombre: 'La Peña', provincia: { codigo: '12', nombre: 'Castellón/Castelló' }, comunidad: COMUNITAT,
};
const URL = '/api/municipios';
const URL_PROVINCIAS = '/api/provincias';
const FALTA_NOMBRE = 'El nombre es obligatorio.';
const FALTA_PROVINCIA = 'Elige una provincia de la lista.';
const FALTA_SUFIJO = 'Faltan las tres últimas cifras del código.';
const FORMATO_SUFIJO = 'Escribe solo las tres últimas cifras.';
const DESCARTE = 'Tienes cambios sin guardar';

describe('FormularioMunicipio', () => {
  let fixture: ComponentFixture<PaginaPrueba>;
  let ref: MatDialogRef<FormularioMunicipio, ResultadoFormularioMunicipio>;
  let dialogo: MatDialogHarness;
  let nombre: MatInputHarness;
  let provincia: MatAutocompleteHarness;
  let http: HttpTestingController;
  let resultados: (ResultadoFormularioMunicipio | undefined)[];
  const exito = vi.fn();

  beforeEach(() => {
    exito.mockClear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClientTesting(), provideRouter([]), { provide: Avisos, useValue: { exito } },
    ] });
    // jsdom no calcula la geometría que utiliza el CDK para detectar elementos visibles.
    vi.spyOn(TestBed.inject(InteractivityChecker), 'isVisible').mockImplementation(elemento => {
      for (let actual: HTMLElement | null = elemento; actual; actual = actual.parentElement) {
        const estilo = getComputedStyle(actual);
        if (actual.hidden || estilo.display === 'none' || estilo.visibility === 'hidden') {
          return false;
        }
      }
      return true;
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PaginaPrueba);
    fixture.detectChanges();
  });

  /** Abre el diálogo y deja pendiente la petición de las provincias. */
  function lanzar(municipio: MunicipioCompleto | null = null) {
    ref = TestBed.inject(MatDialog).open<FormularioMunicipio, MunicipioCompleto | null, ResultadoFormularioMunicipio>(
      FormularioMunicipio, { ...OPCIONES_DIALOGO_FORMULARIO, data: municipio, enterAnimationDuration: 0, exitAnimationDuration: 0 },
    );
    resultados = [];
    ref.afterClosed().subscribe(resultado => resultados.push(resultado));
    TestBed.tick();
    return http.expectOne({ method: 'GET', url: URL_PROVINCIAS });
  }

  async function buscarCampos() {
    await repintar();
    dialogo = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatDialogHarness);
    nombre = await dialogo.getHarness(MatInputHarness);
    provincia = await dialogo.getHarness(MatAutocompleteHarness);
  }

  async function abrir(municipio: MunicipioCompleto | null = null, provincias = PROVINCIAS) {
    lanzar(municipio).flush(provincias);
    await buscarCampos();
  }

  async function repintar() {
    TestBed.tick();
    await fixture.whenStable();
  }

  const contenido = () => document.querySelector<HTMLElement>('mf-marco-dialogo')!;
  function boton(texto: string): HTMLButtonElement {
    const encontrado = Array.from(contenido().querySelectorAll('button')).find(b => b.textContent?.trim() === texto);
    if (!encontrado) {
      throw new Error(`No está el botón ${texto}`);
    }
    return encontrado;
  }

  function pulsarSinEsperar(texto: string) {
    boton(texto).click();
    TestBed.tick();
  }

  async function pulsar(texto: string) {
    pulsarSinEsperar(texto);
    await repintar();
  }

  async function errores() {
    const marcos = await dialogo.getAllHarnesses(MatFormFieldHarness);
    return Promise.all(marcos.map(marco => marco.getTextErrors()));
  }

  async function elegirProvincia(texto: string) {
    await provincia.focus();
    await provincia.selectOption({ text: texto });
    await provincia.blur();
  }

  async function escribirProvincia(texto: string) {
    await provincia.clear();
    if (texto) {
      await provincia.enterText(texto);
    }
    // Material abre o cierra el panel en un setTimeout, y los harness no lo esperan.
    await repintar();
    await new Promise(seguir => setTimeout(seguir));
    await provincia.blur();
    await repintar();
  }

  /** Los datos que no se escriben: la comunidad y, si no se puede cambiar, el código. */
  const datosFijos = () => Array.from(contenido().querySelectorAll('dl')).map(dato =>
    [dato.querySelector('dt')?.textContent, dato.querySelector('dd')?.textContent]);

  /** El último campo del formulario. Solo está si se puede escribir el código. */
  async function sufijo() {
    const entradas = await dialogo.getAllHarnesses(MatInputHarness);
    expect(entradas).toHaveLength(3);
    return entradas[2];
  }

  async function campoCodigo() {
    const entrada = await sufijo();
    const marco = (await dialogo.getAllHarnesses(MatFormFieldHarness))[2];
    return {
      etiqueta: await (await entrada.host()).getAttribute('aria-label'),
      prefijo: await marco.getPrefixText(),
      sufijo: await entrada.getValue(),
      deshabilitado: await entrada.isDisabled(),
      ayuda: await marco.getTextHints(),
    };
  }

  const codigoDe = (cifras: string, sufijo = '') => ({
    etiqueta: `Código, empieza por ${cifras}`, prefijo: cifras, sufijo, deshabilitado: false,
    ayuda: ['Escribe las tres últimas cifras.'],
  });
  const CODIGO_SIN_PROVINCIA = {
    etiqueta: null, prefijo: '', sufijo: '', deshabilitado: true, ayuda: ['Elige antes la provincia.'],
  };

  async function rellenarAlta() {
    await nombre.setValue('La Peña');
    await elegirProvincia('Albacete');
    await (await sufijo()).setValue('007');
  }

  function responderConflicto(metodo: 'POST' | 'PUT', url: string, campo: 'codigo' | 'nombre') {
    http.expectOne({ method: metodo, url }).flush({
      title: 'Conflicto', status: 409, tipo: 'unicidad', campo, detail: 'Valor ya existente.',
    }, { status: 409, statusText: 'Conflict' });
  }

  async function esperarErrores(esperados: string[][]) {
    await vi.waitFor(async () => {
      await repintar();
      expect(await errores()).toEqual(esperados);
    });
  }

  async function comprobarCierre(resultado: ResultadoFormularioMunicipio, mensaje: string) {
    await vi.waitFor(() => expect(resultados).toEqual([resultado]));
    expect(exito).toHaveBeenCalledExactlyOnceWith(mensaje);
  }

  async function comprobarCierreSinCambios() {
    await vi.waitFor(() => expect(resultados).toEqual([undefined]));
    expect(exito).not.toHaveBeenCalled();
  }

  afterEach(async () => {
    http.verify();
    const servicio = TestBed.inject(MatDialog);
    servicio.closeAll();
    await vi.waitFor(() => expect(servicio.openDialogs).toHaveLength(0));
    await repintar();
  });

  describe('el alta', () => {
    it('muestra los errores al enviar, sin el del código hasta que hay provincia, y los retira al corregirlos', async () => {
      await abrir();
      expect(await dialogo.getTitleText()).toBe('Nuevo municipio');
      expect(contenido().textContent).not.toContain('Borrar');
      expect(await errores()).toEqual([[], [], []]);
      await pulsar('Guardar');
      expect(await errores()).toEqual([[FALTA_NOMBRE], [FALTA_PROVINCIA], []]);
      expect(await nombre.isFocused()).toBe(true);
      await nombre.setValue('   ');
      expect(await errores()).toEqual([[FALTA_NOMBRE], [FALTA_PROVINCIA], []]);
      await nombre.setValue('La Peña');
      await pulsar('Guardar');
      expect(await provincia.isFocused()).toBe(true);
      expect(await errores()).toEqual([[], [FALTA_PROVINCIA], []]);
      await elegirProvincia('Albacete');
      expect(await errores()).toEqual([[], [], []]);
      await pulsar('Guardar');
      expect(await errores()).toEqual([[], [], [FALTA_SUFIJO]]);
      const campo = await sufijo();
      expect(await campo.isFocused()).toBe(true);
      for (const valor of ['7', '00x', '02007']) {
        await campo.setValue(valor);
        expect(await errores()).toEqual([[], [], [FORMATO_SUFIJO]]);
      }
      await campo.setValue('007');
      expect(await errores()).toEqual([[], [], []]);
      http.expectNone(URL);
    });

    it('valida la longitud del nombre antes de enviar', async () => {
      await abrir();
      await rellenarAlta();
      const entrada = contenido().querySelectorAll('input')[0];
      entrada.value = 'x'.repeat(101);
      entrada.dispatchEvent(new Event('input'));
      await repintar();
      await pulsar('Guardar');
      expect(await errores()).toEqual([['El nombre no puede superar los 100 caracteres.'], [], []]);
      http.expectNone(URL);
    });

    it('enseña el prefijo y la comunidad de la provincia elegida', async () => {
      await abrir();
      expect(await campoCodigo()).toEqual(CODIGO_SIN_PROVINCIA);
      expect(datosFijos()).toEqual([['Comunidad autónoma', 'Es la de la provincia que elijas.']]);
      await provincia.focus();
      const opciones = await provincia.getOptions();
      expect(await Promise.all(opciones.map(opcion => opcion.getText()))).toEqual(PROVINCIAS.map(({ nombre }) => nombre));
      await elegirProvincia('Albacete');
      expect(await campoCodigo()).toEqual(codigoDe('02'));
      expect(datosFijos()).toEqual([['Comunidad autónoma', 'Castilla-La Mancha']]);
      await (await sufijo()).setValue('007');
      await elegirProvincia('Valencia/València');
      expect(await campoCodigo()).toEqual(codigoDe('46'));
      expect(datosFijos()).toEqual([['Comunidad autónoma', 'Comunitat Valenciana']]);
      await escribirProvincia('zzz');
      expect(await campoCodigo()).toEqual(CODIGO_SIN_PROVINCIA);
      expect(datosFijos()).toEqual([['Comunidad autónoma', 'Es la de la provincia que elijas.']]);
    });

    it('envía el código entero con sus ceros, sin provincia ni comunidad, y una sola vez', async () => {
      await abrir();
      await rellenarAlta();
      pulsarSinEsperar('Guardar');
      const peticion = http.expectOne({ method: 'POST', url: URL });
      expect(peticion.request.body).toEqual({ codigo: '02007', nombre: 'La Peña' });
      expect(boton('Guardar').disabled).toBe(true);
      expect(boton('Cancelar').disabled).toBe(true);
      pulsarSinEsperar('Guardar');
      http.expectNone(URL);
      peticion.flush({ ...MUNICIPIO, codigo: '02007' }, { status: 201, statusText: 'Created' });
      await comprobarCierre('guardado', 'Municipio guardado.');
    });
  });

  describe('la edición', () => {
    it('sin cambiar de provincia el código es de solo lectura y no se envía', async () => {
      await abrir(MUNICIPIO);
      expect(await dialogo.getTitleText()).toBe('Editar municipio');
      expect(datosFijos()).toEqual([['Comunidad autónoma', 'Comunitat Valenciana'], ['Código', '12007']]);
      expect(await dialogo.getAllHarnesses(MatInputHarness)).toHaveLength(2);
      expect(await nombre.getValue()).toBe('La Peña');
      expect(await provincia.getValue()).toBe('Castellón/Castelló');
      await nombre.setValue('La Pena');
      pulsarSinEsperar('Guardar');
      const peticion = http.expectOne({ method: 'PUT', url: `${URL}/12007` });
      expect(peticion.request.body).toEqual({ nombre: 'La Pena' });
      peticion.flush({ ...MUNICIPIO, nombre: 'La Pena' });
      await comprobarCierre('guardado', 'Municipio guardado.');
    });

    it('al cambiar de provincia exige el sufijo nuevo y envía el código de destino a la ruta del actual', async () => {
      await abrir(MUNICIPIO);
      await elegirProvincia('Albacete');
      expect(await campoCodigo()).toEqual(codigoDe('02'));
      expect(datosFijos()).toEqual([['Comunidad autónoma', 'Castilla-La Mancha']]);
      await pulsar('Guardar');
      expect(await errores()).toEqual([[], [], [FALTA_SUFIJO]]);
      http.expectNone(`${URL}/12007`);
      await (await sufijo()).setValue('009');
      pulsarSinEsperar('Guardar');
      const peticion = http.expectOne({ method: 'PUT', url: `${URL}/12007` });
      expect(peticion.request.body).toEqual({ codigo: '02009', nombre: 'La Peña' });
      peticion.flush({ ...MUNICIPIO, codigo: '02009' });
      await comprobarCierre('guardado', 'Municipio guardado.');
    });

    it('al volver a la provincia original repone el código y deja de ser un traslado', async () => {
      await abrir(MUNICIPIO);
      await elegirProvincia('Albacete');
      await (await sufijo()).setValue('009');
      await elegirProvincia('Castellón/Castelló');
      expect(datosFijos()).toEqual([['Comunidad autónoma', 'Comunitat Valenciana'], ['Código', '12007']]);
      expect(await dialogo.getAllHarnesses(MatInputHarness)).toHaveLength(2);
      // Lo escrito para la otra provincia no vuelve al elegirla de nuevo.
      await elegirProvincia('Albacete');
      expect(await campoCodigo()).toEqual(codigoDe('02'));
      await elegirProvincia('Castellón/Castelló');
      pulsarSinEsperar('Guardar');
      const peticion = http.expectOne({ method: 'PUT', url: `${URL}/12007` });
      expect(peticion.request.body).toEqual({ nombre: 'La Peña' });
      peticion.flush(MUNICIPIO);
      await comprobarCierre('guardado', 'Municipio guardado.');
    });

    it('sin una provincia de la lista no deja escribir el código ni guardar', async () => {
      await abrir(MUNICIPIO);
      await escribirProvincia('zzz');
      expect(await campoCodigo()).toEqual(CODIGO_SIN_PROVINCIA);
      expect(await errores()).toEqual([[], [], []]);
      await pulsar('Guardar');
      expect(await errores()).toEqual([[], [FALTA_PROVINCIA], []]);
      http.expectNone(`${URL}/12007`);
    });
  });

  describe('los errores del servidor', () => {
    it('asocia el 409 del código al sufijo y lo retira al cambiarlo', async () => {
      await abrir();
      await rellenarAlta();
      pulsarSinEsperar('Guardar');
      responderConflicto('POST', URL, 'codigo');
      await esperarErrores([[], [], ['Valor ya existente.']]);
      expect(await (await sufijo()).isFocused()).toBe(true);
      expect(resultados).toEqual([]);
      await nombre.setValue('Otra Peña');
      expect(await errores()).toEqual([[], [], ['Valor ya existente.']]);
      await (await sufijo()).setValue('008');
      expect(await errores()).toEqual([[], [], []]);
      pulsarSinEsperar('Guardar');
      const peticion = http.expectOne({ method: 'POST', url: URL });
      expect(peticion.request.body).toEqual({ codigo: '02008', nombre: 'Otra Peña' });
      peticion.flush(MUNICIPIO, { status: 201, statusText: 'Created' });
      await comprobarCierre('guardado', 'Municipio guardado.');
    });

    it('en un traslado, el 409 del código desaparece al elegir otra provincia', async () => {
      await abrir(MUNICIPIO);
      await elegirProvincia('Albacete');
      await (await sufijo()).setValue('009');
      pulsarSinEsperar('Guardar');
      responderConflicto('PUT', `${URL}/12007`, 'codigo');
      await esperarErrores([[], [], ['Valor ya existente.']]);
      await elegirProvincia('Valencia/València');
      expect(await errores()).toEqual([[], [], []]);
      expect(await campoCodigo()).toEqual(codigoDe('46'));
    });

    it('asocia el 409 del nombre al nombre y lo retira al cambiarlo', async () => {
      await abrir();
      await rellenarAlta();
      pulsarSinEsperar('Guardar');
      responderConflicto('POST', URL, 'nombre');
      await esperarErrores([['Valor ya existente.'], [], []]);
      expect(await nombre.isFocused()).toBe(true);
      await (await sufijo()).setValue('008');
      expect(await errores()).toEqual([['Valor ya existente.'], [], []]);
      await pulsar('Guardar');
      http.expectNone(URL);
      await nombre.setValue('Otra Peña');
      expect(await errores()).toEqual([[], [], []]);
      pulsarSinEsperar('Guardar');
      http.expectOne({ method: 'POST', url: URL }).flush(MUNICIPIO, { status: 201, statusText: 'Created' });
      await comprobarCierre('guardado', 'Municipio guardado.');
    });

    it('un nombre repetido en una provincia se puede guardar en otra', async () => {
      await abrir(MUNICIPIO);
      await elegirProvincia('Albacete');
      await (await sufijo()).setValue('009');
      pulsarSinEsperar('Guardar');
      responderConflicto('PUT', `${URL}/12007`, 'nombre');
      await esperarErrores([['Valor ya existente.'], [], []]);
      await elegirProvincia('Valencia/València');
      expect(await errores()).toEqual([[], [], []]);
      await (await sufijo()).setValue('902');
      pulsarSinEsperar('Guardar');
      const peticion = http.expectOne({ method: 'PUT', url: `${URL}/12007` });
      expect(peticion.request.body).toEqual({ codigo: '46902', nombre: 'La Peña' });
      peticion.flush(MUNICIPIO);
      await comprobarCierre('guardado', 'Municipio guardado.');
    });

    it('si la provincia ya no existe muestra el error general y conserva los datos', async () => {
      await abrir();
      await rellenarAlta();
      pulsarSinEsperar('Guardar');
      http.expectOne({ method: 'POST', url: URL }).flush(
        { status: 404, detail: 'No existe la provincia 02' }, { status: 404, statusText: 'Not Found' });
      await vi.waitFor(async () => {
        await repintar();
        expect(contenido().querySelector('[role="alert"]')?.textContent).toContain('No existe la provincia 02.');
      });
      expect(await nombre.getValue()).toBe('La Peña');
      expect(await provincia.getValue()).toBe('Albacete');
      expect(await campoCodigo()).toEqual(codigoDe('02', '007'));
      expect(boton('Guardar').disabled).toBe(false);
    });
  });

  describe('la carga de las provincias', () => {
    it('si falla muestra el error y permite reintentar sin perder lo escrito', async () => {
      lanzar().error(new ProgressEvent('error'));
      await buscarCampos();
      await nombre.setValue('La Peña');
      expect(contenido().querySelector('[role="alert"]')?.textContent).toContain('No se ha podido conectar con el servidor.');

      pulsarSinEsperar('Reintentar');
      const peticion = http.expectOne({ method: 'GET', url: URL_PROVINCIAS });
      expect(contenido().querySelector('[role="alert"]')?.textContent?.trim()).toBe('');
      peticion.flush(PROVINCIAS);
      await repintar();
      expect(contenido().querySelector('[role="alert"]')).toBeNull();
      expect(contenido().textContent).not.toContain('Reintentar');
      expect(await nombre.getValue()).toBe('La Peña');
      await elegirProvincia('Albacete');
      expect(await campoCodigo()).toEqual(codigoDe('02'));
    });

    it('al editar conserva la provincia, la comunidad y el código, y no lo toma por un cambio', async () => {
      const fijos = [['Comunidad autónoma', 'Comunitat Valenciana'], ['Código', '12007']];
      lanzar(MUNICIPIO).error(new ProgressEvent('error'));
      await buscarCampos();
      expect(datosFijos()).toEqual(fijos);
      pulsarSinEsperar('Reintentar');
      http.expectOne({ method: 'GET', url: URL_PROVINCIAS }).flush(PROVINCIAS);
      await repintar();
      expect(datosFijos()).toEqual(fijos);
      expect(await provincia.getValue()).toBe('Castellón/Castelló');
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('permite cerrar sin confirmar mientras se carga', async () => {
      const peticion = lanzar(MUNICIPIO);
      pulsarSinEsperar('Cancelar');
      await vi.waitFor(() => expect(resultados).toEqual([undefined]));
      expect(peticion.cancelled).toBe(true);
    });
  });

  describe('el cierre', () => {
    it.each([null, MUNICIPIO])('sin cambios cierra directamente', async municipio => {
      await abrir(municipio);
      await provincia.focus();
      await provincia.blur();
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('con una única provincia, elegirla sola no cuenta como un cambio', async () => {
      await abrir(null, [PROVINCIAS[0]]);
      expect(await provincia.getValue()).toBe('Albacete');
      expect(await campoCodigo()).toEqual(codigoDe('02'));
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('un texto que no es de la lista cuenta como cambio y se conserva al seguir editando', async () => {
      await abrir();
      await escribirProvincia('zzz');
      await pulsar('Cancelar');
      expect(await dialogo.getTitleText()).toBe(DESCARTE);
      await pulsar('Seguir editando');
      expect(await provincia.getValue()).toBe('zzz');
      await escribirProvincia('');
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('un traslado a medias pide confirmación y se conserva, y volver a la provincia original deja de ser un cambio', async () => {
      await abrir(MUNICIPIO);
      await elegirProvincia('Albacete');
      await (await sufijo()).setValue('00');
      await pulsar('Cancelar');
      expect(await dialogo.getTitleText()).toBe(DESCARTE);
      await pulsar('Seguir editando');
      expect(await provincia.getValue()).toBe('Albacete');
      expect(await campoCodigo()).toEqual(codigoDe('02', '00'));
      await elegirProvincia('Castellón/Castelló');
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it.each(['Esc', 'el fondo'])('con cambios, %s pide confirmación y permite descartarlos', async medio => {
      await abrir(MUNICIPIO);
      await nombre.setValue('Otra Peña');
      if (medio === 'Esc') {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
      } else {
        document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
      }
      await repintar();
      expect(await dialogo.getTitleText()).toBe(DESCARTE);
      await pulsar('Descartar cambios');
      await comprobarCierreSinCambios();
    });
  });

  describe('el borrado', () => {
    it('pide confirmación con el nombre original, conserva los cambios al cancelar y borra el código original', async () => {
      await abrir(MUNICIPIO);
      await nombre.setValue('Otra Peña');
      await elegirProvincia('Albacete');
      await (await sufijo()).setValue('009');
      await pulsar('Borrar');
      expect(await dialogo.getTitleText()).toBe('¿Borrar La Peña?');
      expect(await dialogo.getContentText()).toContain('El municipio se borrará definitivamente. Esta acción no se puede deshacer.');
      await pulsar('Cancelar');
      expect(await dialogo.getTitleText()).toBe('Editar municipio');
      expect(await nombre.getValue()).toBe('Otra Peña');
      expect(await campoCodigo()).toEqual(codigoDe('02', '009'));
      http.expectNone(`${URL}/12007`);
      await pulsar('Borrar');
      pulsarSinEsperar('Borrar');
      http.expectOne({ method: 'DELETE', url: `${URL}/12007` }).flush(null, { status: 204, statusText: 'No Content' });
      await comprobarCierre('borrado', 'Municipio borrado.');
    });

    it('conserva la confirmación y muestra un error general si falla', async () => {
      await abrir(MUNICIPIO);
      await pulsar('Borrar');
      pulsarSinEsperar('Borrar');
      http.expectOne({ method: 'DELETE', url: `${URL}/12007` }).flush(
        { status: 404, detail: 'No existe el municipio' }, { status: 404, statusText: 'Not Found' });
      await repintar();
      expect(await dialogo.getTitleText()).toBe('¿Borrar La Peña?');
      expect(contenido().querySelector('mat-dialog-content > .errores')?.textContent).toContain('No existe el municipio.');
      expect(boton('Borrar').disabled).toBe(false);
    });
  });
});
