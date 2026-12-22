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
import { provideRouter, Router } from '@angular/router';

import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import type { ProvinciaDetalle } from '../../../../api/provincia/provincia.model';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { OPCIONES_DIALOGO_FORMULARIO } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';
import { FormularioProvincia, ResultadoFormularioProvincia } from './formulario-provincia';

@Component({ template: '<button type="button">Abrir</button>' })
class PaginaPrueba {}

const COMUNIDADES: Comunidad[] = [
  { codigo: '10', nombre: 'Comunitat Valenciana', provincias: 3, municipios: 542 },
  { codigo: '14', nombre: 'Región de Murcia', provincias: 1, municipios: 45 },
];
const PROVINCIA: ProvinciaDetalle = {
  codigo: '00', nombre: 'La Peña', comunidad: { codigo: '10', nombre: 'Comunitat Valenciana' }, municipios: 0,
};
const URL = '/api/provincias';
const URL_COMUNIDADES = '/api/comunidades';
const FALTA_CODIGO = 'El código es obligatorio.';
const FALTA_NOMBRE = 'El nombre es obligatorio.';
const FALTA_COMUNIDAD = 'Elige una comunidad autónoma de la lista.';
const DESCARTE = 'Tienes cambios sin guardar';

describe('FormularioProvincia', () => {
  let fixture: ComponentFixture<PaginaPrueba>;
  let ref: MatDialogRef<FormularioProvincia, ResultadoFormularioProvincia>;
  let dialogo: MatDialogHarness;
  let codigo: MatInputHarness;
  let nombre: MatInputHarness;
  let comunidad: MatAutocompleteHarness;
  let http: HttpTestingController;
  let resultados: (ResultadoFormularioProvincia | undefined)[];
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

  /** Abre el diálogo y deja pendiente la petición de las comunidades. */
  function lanzar(provincia: ProvinciaDetalle | null = null) {
    ref = TestBed.inject(MatDialog).open<FormularioProvincia, ProvinciaDetalle | null, ResultadoFormularioProvincia>(
      FormularioProvincia, { ...OPCIONES_DIALOGO_FORMULARIO, data: provincia, enterAnimationDuration: 0, exitAnimationDuration: 0 },
    );
    resultados = [];
    ref.afterClosed().subscribe(resultado => resultados.push(resultado));
    TestBed.tick();
    return http.expectOne({ method: 'GET', url: URL_COMUNIDADES });
  }

  async function buscarCampos() {
    await repintar();
    dialogo = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatDialogHarness);
    const entradas = await dialogo.getAllHarnesses(MatInputHarness);
    // La última entrada es la del autocompletado.
    nombre = entradas[entradas.length - 2];
    codigo = entradas[0];
    comunidad = await dialogo.getHarness(MatAutocompleteHarness);
  }

  async function abrir(provincia: ProvinciaDetalle | null = null, comunidades = COMUNIDADES) {
    lanzar(provincia).flush(comunidades);
    await buscarCampos();
  }

  async function repintar() {
    TestBed.tick();
    await fixture.whenStable();
  }

  const contenido = () => document.querySelector<HTMLElement>('mf-marco-dialogo')!;
  const enlace = () => contenido().querySelector<HTMLAnchorElement>('a');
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

  async function elegirComunidad(texto: string) {
    await comunidad.focus();
    await comunidad.selectOption({ text: texto });
    await comunidad.blur();
  }

  async function escribirComunidad(texto: string) {
    await comunidad.clear();
    if (texto) {
      await comunidad.enterText(texto);
    }
    // Material abre o cierra el panel en un setTimeout, y los harness no lo esperan.
    await repintar();
    await new Promise(seguir => setTimeout(seguir));
    await comunidad.blur();
    await repintar();
  }

  async function rellenarAlta() {
    await codigo.setValue('00');
    await nombre.setValue('La Peña');
    await elegirComunidad('Comunitat Valenciana');
  }

  async function comprobarCierre(resultado: ResultadoFormularioProvincia, mensaje: string) {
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

  it('muestra todos los errores al enviar y los retira al corregirlos', async () => {
    await abrir();
    expect(await dialogo.getTitleText()).toBe('Nueva provincia');
    expect(contenido().textContent).not.toContain('Borrar');
    expect(await errores()).toEqual([[], [], []]);
    await pulsar('Guardar');
    expect(await errores()).toEqual([[FALTA_CODIGO], [FALTA_NOMBRE], [FALTA_COMUNIDAD]]);
    expect(await codigo.isFocused()).toBe(true);
    await codigo.setValue('9x');
    expect(await errores()).toEqual([['El código de provincia son dos cifras.'], [FALTA_NOMBRE], [FALTA_COMUNIDAD]]);
    await codigo.setValue('00');
    await nombre.setValue('   ');
    expect(await errores()).toEqual([[], [FALTA_NOMBRE], [FALTA_COMUNIDAD]]);
    await nombre.setValue('La Peña');
    await pulsar('Guardar');
    expect(await comunidad.isFocused()).toBe(true);
    expect(await errores()).toEqual([[], [], [FALTA_COMUNIDAD]]);
    await elegirComunidad('Región de Murcia');
    expect(await errores()).toEqual([[], [], []]);
    http.expectNone(URL);
  });

  it('no enseña el error de un texto que no es de la lista hasta el envío', async () => {
    await abrir();
    await codigo.setValue('00');
    await nombre.setValue('La Peña');
    await escribirComunidad('zzz');
    expect(await errores()).toEqual([[], [], []]);
    await pulsar('Guardar');
    expect(await errores()).toEqual([[], [], [FALTA_COMUNIDAD]]);
    http.expectNone(URL);
  });

  it('valida la longitud del nombre antes de enviar', async () => {
    await abrir();
    await codigo.setValue('00');
    await elegirComunidad('Comunitat Valenciana');
    const entrada = contenido().querySelectorAll('input')[1];
    entrada.value = 'x'.repeat(101);
    entrada.dispatchEvent(new Event('input'));
    await repintar();
    await pulsar('Guardar');
    expect(await errores()).toEqual([[], ['El nombre no puede superar los 100 caracteres.'], []]);
    http.expectNone(URL);
  });

  it('ofrece las comunidades en el orden recibido y da de alta con el código de la elegida', async () => {
    await abrir();
    await comunidad.focus();
    const opciones = await comunidad.getOptions();
    expect(await Promise.all(opciones.map(opcion => opcion.getText()))).toEqual(['Comunitat Valenciana', 'Región de Murcia']);
    await rellenarAlta();
    pulsarSinEsperar('Guardar');
    const peticion = http.expectOne({ method: 'POST', url: URL });
    expect(peticion.request.body).toEqual({ codigo: '00', nombre: 'La Peña', comunidad: '10' });
    expect(boton('Guardar').disabled).toBe(true);
    expect(boton('Cancelar').disabled).toBe(true);
    pulsarSinEsperar('Guardar');
    http.expectNone(URL);
    peticion.flush(PROVINCIA, { status: 201, statusText: 'Created' });
    await comprobarCierre('guardado', 'Provincia guardada.');
  });

  it('edita el nombre y cambia la comunidad con el código de solo lectura', async () => {
    await abrir(PROVINCIA);
    expect(await dialogo.getTitleText()).toBe('Editar provincia');
    expect(contenido().querySelector('dd')?.textContent).toBe('00');
    expect(await dialogo.getAllHarnesses(MatInputHarness)).toHaveLength(2);
    expect(await nombre.getValue()).toBe('La Peña');
    expect(await comunidad.getValue()).toBe('Comunitat Valenciana');
    await nombre.setValue('La Pena');
    await elegirComunidad('Región de Murcia');
    pulsarSinEsperar('Guardar');
    const peticion = http.expectOne({ method: 'PUT', url: `${URL}/00` });
    expect(peticion.request.body).toEqual({ nombre: 'La Pena', comunidad: '14' });
    peticion.flush({ ...PROVINCIA, nombre: 'La Pena', comunidad: { codigo: '14', nombre: 'Región de Murcia' } });
    await comprobarCierre('guardado', 'Provincia guardada.');
  });

  it.each(['codigo', 'nombre'] as const)('asocia un 409 de unicidad al campo %s y lo retira al cambiarlo', async campo => {
    await abrir();
    await rellenarAlta();
    pulsarSinEsperar('Guardar');
    http.expectOne({ method: 'POST', url: URL }).flush({
      title: 'Conflicto', status: 409, tipo: 'unicidad', campo, detail: 'Valor ya existente.',
    }, { status: 409, statusText: 'Conflict' });
    const conError = campo === 'codigo' ? [['Valor ya existente.'], [], []] : [[], ['Valor ya existente.'], []];
    await vi.waitFor(async () => {
      await repintar();
      expect(await errores()).toEqual(conError);
    });
    expect(resultados).toEqual([]);
    // Cambiar otro campo no retira el conflicto.
    await elegirComunidad('Región de Murcia');
    expect(await errores()).toEqual(conError);
    await (campo === 'codigo' ? codigo.setValue('90') : nombre.setValue('Otra Peña'));
    expect(await errores()).toEqual([[], [], []]);
    pulsarSinEsperar('Guardar');
    http.expectOne({ method: 'POST', url: URL }).flush(PROVINCIA, { status: 201, statusText: 'Created' });
    await comprobarCierre('guardado', 'Provincia guardada.');
  });

  it('si la comunidad ya no existe muestra el error general y conserva los datos', async () => {
    await abrir();
    await rellenarAlta();
    pulsarSinEsperar('Guardar');
    http.expectOne({ method: 'POST', url: URL }).flush(
      { status: 404, detail: 'No existe la comunidad autónoma 10' }, { status: 404, statusText: 'Not Found' });
    await vi.waitFor(async () => {
      await repintar();
      expect(contenido().querySelector('[role="alert"]')?.textContent).toContain('No existe la comunidad autónoma 10.');
    });
    expect(await nombre.getValue()).toBe('La Peña');
    expect(await comunidad.getValue()).toBe('Comunitat Valenciana');
    expect(boton('Guardar').disabled).toBe(false);
  });

  describe('la carga de las comunidades', () => {
    it('si falla muestra el error y permite reintentar sin perder lo escrito', async () => {
      lanzar().error(new ProgressEvent('error'));
      await buscarCampos();
      await nombre.setValue('La Peña');
      expect(contenido().querySelector('[role="alert"]')?.textContent).toContain('No se ha podido conectar con el servidor.');

      pulsarSinEsperar('Reintentar');
      const peticion = http.expectOne({ method: 'GET', url: URL_COMUNIDADES });
      expect(contenido().querySelector('[role="alert"]')?.textContent?.trim()).toBe('');
      peticion.flush(COMUNIDADES);
      await repintar();
      expect(contenido().querySelector('[role="alert"]')).toBeNull();
      expect(contenido().textContent).not.toContain('Reintentar');
      expect(await nombre.getValue()).toBe('La Peña');
      await elegirComunidad('Región de Murcia');
      expect(await comunidad.getValue()).toBe('Región de Murcia');
    });

    it('al editar conserva la comunidad y no lo toma por un cambio', async () => {
      lanzar(PROVINCIA).error(new ProgressEvent('error'));
      await buscarCampos();
      pulsarSinEsperar('Reintentar');
      http.expectOne({ method: 'GET', url: URL_COMUNIDADES }).flush(COMUNIDADES);
      await repintar();
      expect(await comunidad.getValue()).toBe('Comunitat Valenciana');
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('permite cerrar sin confirmar mientras se carga', async () => {
      const peticion = lanzar(PROVINCIA);
      pulsarSinEsperar('Cancelar');
      await vi.waitFor(() => expect(resultados).toEqual([undefined]));
      expect(peticion.cancelled).toBe(true);
    });
  });

  describe('el cierre', () => {
    it.each([null, PROVINCIA])('sin cambios cierra directamente', async provincia => {
      await abrir(provincia);
      await comunidad.focus();
      await comunidad.blur();
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('con una única comunidad, elegirla sola no cuenta como un cambio', async () => {
      await abrir(null, [COMUNIDADES[0]]);
      expect(await comunidad.getValue()).toBe('Comunitat Valenciana');
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('un texto que no es de la lista cuenta como cambio y se conserva al seguir editando', async () => {
      await abrir();
      await escribirComunidad('zzz');
      await pulsar('Cancelar');
      expect(await dialogo.getTitleText()).toBe(DESCARTE);
      await pulsar('Seguir editando');
      expect(await comunidad.getValue()).toBe('zzz');
      await escribirComunidad('');
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('un cambio de comunidad pide confirmación, y volver a la original deja de ser un cambio', async () => {
      await abrir(PROVINCIA);
      await elegirComunidad('Región de Murcia');
      await pulsar('Cancelar');
      expect(await dialogo.getTitleText()).toBe(DESCARTE);
      await pulsar('Seguir editando');
      expect(await comunidad.getValue()).toBe('Región de Murcia');
      await elegirComunidad('Comunitat Valenciana');
      await pulsar('Cancelar');
      await comprobarCierreSinCambios();
    });

    it('descarta los cambios al confirmarlo', async () => {
      await abrir(PROVINCIA);
      await elegirComunidad('Región de Murcia');
      await pulsar('Cancelar');
      await pulsar('Descartar cambios');
      await comprobarCierreSinCambios();
    });
  });

  describe('el borrado', () => {
    it('se bloquea con los municipios del listado y conserva los valores al volver', async () => {
      await abrir({ ...PROVINCIA, municipios: 2 });
      await elegirComunidad('Región de Murcia');
      await pulsar('Borrar');
      expect(await dialogo.getTitleText()).toBe('No se puede borrar');
      expect(await dialogo.getContentText()).toContain('La Peña no se puede borrar porque tiene 2 municipios. Para borrarla, primero borra sus municipios o trasládalos a otra provincia.');
      expect(enlace()?.textContent?.trim()).toBe('Ver los municipios de La Peña');
      expect(enlace()?.getAttribute('href')).toBe('/territorios/municipios?provincia=00');
      http.expectNone(`${URL}/00`);
      await pulsar('Volver');
      expect(await comunidad.getValue()).toBe('Región de Murcia');
    });

    it('pide confirmación y permite cancelar antes de emitirlo', async () => {
      await abrir(PROVINCIA);
      await pulsar('Borrar');
      expect(await dialogo.getTitleText()).toBe('¿Borrar La Peña?');
      expect(await dialogo.getContentText()).toContain('La provincia se borrará definitivamente. Esta acción no se puede deshacer.');
      await pulsar('Cancelar');
      expect(await dialogo.getTitleText()).toBe('Editar provincia');
      http.expectNone(`${URL}/00`);
      await pulsar('Borrar');
      pulsarSinEsperar('Borrar');
      http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush(null, { status: 204, statusText: 'No Content' });
      await comprobarCierre('borrado', 'Provincia borrada.');
    });

    it('actualiza el bloqueo si el servidor encuentra municipios después del listado', async () => {
      await abrir(PROVINCIA);
      await elegirComunidad('Región de Murcia');
      await pulsar('Borrar');
      pulsarSinEsperar('Borrar');
      http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush({
        title: 'Conflicto', status: 409, tipo: 'dependencias', dependiente: 'municipios', cantidad: 1,
      }, { status: 409, statusText: 'Conflict' });
      await repintar();
      expect(await dialogo.getTitleText()).toBe('No se puede borrar');
      expect(await dialogo.getContentText()).toContain('La Peña no se puede borrar porque tiene 1 municipio. Para borrarla, primero borra su municipio o trasládalo a otra provincia.');
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      expect(enlace()?.textContent?.trim()).toBe('Ver el municipio de La Peña');
      enlace()!.click();
      await repintar();
      expect(await dialogo.getTitleText()).toBe(DESCARTE);
      await pulsar('Seguir editando');
      expect(await comunidad.getValue()).toBe('Región de Murcia');
      await pulsar('Borrar');
      expect(await dialogo.getTitleText()).toBe('No se puede borrar');
      http.expectNone(`${URL}/00`);
      expect(navegar).not.toHaveBeenCalled();
      enlace()!.click();
      await repintar();
      await pulsar('Descartar cambios');
      await comprobarCierreSinCambios();
      expect(navegar).toHaveBeenCalledExactlyOnceWith('/territorios/municipios?provincia=00');
    });

    it('conserva la confirmación y muestra un error general si falla', async () => {
      await abrir(PROVINCIA);
      await pulsar('Borrar');
      pulsarSinEsperar('Borrar');
      http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush(
        { status: 404, detail: 'No existe la provincia' }, { status: 404, statusText: 'Not Found' });
      await repintar();
      expect(await dialogo.getTitleText()).toBe('¿Borrar La Peña?');
      expect(contenido().querySelector('mat-dialog-content > .errores')?.textContent).toContain('No existe la provincia.');
      expect(boton('Borrar').disabled).toBe(false);
    });
  });
});
