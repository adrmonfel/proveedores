import { InteractivityChecker } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { provideRouter, Router } from '@angular/router';

import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { OPCIONES_DIALOGO_FORMULARIO } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';
import { FormularioComunidad, ResultadoFormularioComunidad } from './formulario-comunidad';

@Component({ template: '<button type="button">Abrir</button>' })
class PaginaPrueba {}

const COMUNIDAD: Comunidad = { codigo: '00', nombre: 'La Peña', provincias: 0, municipios: 0 };
const URL = '/api/comunidades';

describe('FormularioComunidad', () => {
  let fixture: ComponentFixture<PaginaPrueba>;
  let ref: MatDialogRef<FormularioComunidad, ResultadoFormularioComunidad>;
  let dialogo: MatDialogHarness;
  let codigo: MatInputHarness;
  let nombre: MatInputHarness;
  let marcos: MatFormFieldHarness[];
  let http: HttpTestingController;
  let resultados: (ResultadoFormularioComunidad | undefined)[];
  const exito = vi.fn();

  beforeEach(() => {
    exito.mockClear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClientTesting(), provideRouter([]), { provide: Avisos, useValue: { exito } },
    ] });
    // jsdom no calcula la geometría que utiliza el CDK para detectar elementos visibles.
    // Conservamos la selección real del primer elemento enfocable del diálogo.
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

  async function abrir(comunidad: Comunidad | null = null) {
    ref = TestBed.inject(MatDialog).open<FormularioComunidad, Comunidad | null, ResultadoFormularioComunidad>(
      FormularioComunidad, { ...OPCIONES_DIALOGO_FORMULARIO, data: comunidad, enterAnimationDuration: 0, exitAnimationDuration: 0 },
    );
    resultados = [];
    ref.afterClosed().subscribe(resultado => resultados.push(resultado));
    await repintar();
    dialogo = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatDialogHarness);
    const entradas = await dialogo.getAllHarnesses(MatInputHarness);
    if (comunidad) {
      [nombre] = entradas;
    } else {
      [codigo, nombre] = entradas;
    }
    marcos = await dialogo.getAllHarnesses(MatFormFieldHarness);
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

  const enlace = () => contenido().querySelector('a');

  const errores = async () => Promise.all(marcos.map(marco => marco.getTextErrors()));

  async function rellenarAlta() {
    await codigo.setValue('00');
    await nombre.setValue('La Peña');
  }

  async function comprobarCierre(resultado: ResultadoFormularioComunidad, mensaje: string) {
    await vi.waitFor(() => expect(resultados).toEqual([resultado]));
    expect(exito).toHaveBeenCalledExactlyOnceWith(mensaje);
  }

  afterEach(async () => {
    http.verify();
    const servicio = TestBed.inject(MatDialog);
    servicio.closeAll();
    await vi.waitFor(() => expect(servicio.openDialogs).toHaveLength(0));
    await repintar();
  });

  it('muestra todos los errores y los retira al corregirlos', async () => {
    await abrir();
    expect(await dialogo.getTitleText()).toBe('Nueva comunidad autónoma');
    expect(contenido().textContent).not.toContain('Borrar');
    expect(await codigo.getValue()).toBe('');
    await vi.waitFor(async () => {
      await repintar();
      expect(await codigo.isFocused()).toBe(true);
    });
    await pulsar('Guardar');
    expect(await errores()).toEqual([['El código es obligatorio.'], ['El nombre es obligatorio.']]);
    await codigo.setValue('9x');
    await codigo.blur();
    expect(await errores()).toEqual([['El código de comunidad autónoma son dos cifras.'], ['El nombre es obligatorio.']]);
    await pulsar('Guardar');
    expect(await errores()).toEqual([['El código de comunidad autónoma son dos cifras.'], ['El nombre es obligatorio.']]);
    expect(await codigo.isFocused()).toBe(true);
    await codigo.setValue('00');
    expect(await errores()).toEqual([[], ['El nombre es obligatorio.']]);
    await pulsar('Guardar');
    expect(await errores()).toEqual([[], ['El nombre es obligatorio.']]);
    expect(await nombre.isFocused()).toBe(true);
    await nombre.setValue('   ');
    expect(await errores()).toEqual([[], ['El nombre es obligatorio.']]);
    await nombre.setValue('La Peña');
    expect(await errores()).toEqual([[], []]);
    http.expectNone(URL);
  });

  it('valida la longitud del nombre antes de enviar', async () => {
    await abrir();
    await codigo.setValue('00');
    const entrada = contenido().querySelectorAll('input')[1];
    entrada.value = 'x'.repeat(101);
    entrada.dispatchEvent(new Event('input'));
    await repintar();
    await pulsar('Guardar');
    expect(await errores()).toEqual([[], ['El nombre no puede superar los 100 caracteres.']]);
    http.expectNone(URL);
  });

  it('da de alta conservando los ceros iniciales y protege el envío pendiente', async () => {
    await abrir();
    await rellenarAlta();
    pulsarSinEsperar('Guardar');
    const peticion = http.expectOne({ method: 'POST', url: URL });
    expect(peticion.request.body).toEqual({ codigo: '00', nombre: 'La Peña' });
    expect(boton('Guardar').disabled).toBe(true);
    expect(boton('Cancelar').disabled).toBe(true);
    pulsarSinEsperar('Guardar');
    http.expectNone(URL);
    peticion.flush(COMUNIDAD, { status: 201, statusText: 'Created' });
    await comprobarCierre('guardado', 'Comunidad autónoma guardada.');
  });

  it('edita el nombre con código visible de solo lectura y solo envía el nombre', async () => {
    await abrir(COMUNIDAD);
    expect(await dialogo.getTitleText()).toBe('Editar comunidad autónoma');
    expect(contenido().querySelector('dd')?.textContent).toBe('00');
    expect(await dialogo.getAllHarnesses(MatInputHarness)).toHaveLength(1);
    await vi.waitFor(async () => {
      await repintar();
      expect(await nombre.isFocused()).toBe(true);
    });
    expect(await nombre.getValue()).toBe('La Peña');
    await nombre.setValue('La Pena');
    pulsarSinEsperar('Guardar');
    const peticion = http.expectOne({ method: 'PUT', url: `${URL}/00` });
    expect(peticion.request.body).toEqual({ nombre: 'La Pena' });
    peticion.flush({ ...COMUNIDAD, nombre: 'La Pena' });
    await comprobarCierre('guardado', 'Comunidad autónoma guardada.');
  });

  it.each(['codigo', 'nombre'] as const)('asocia un 409 de unicidad al campo %s y lo retira al cambiarlo', async campo => {
    await abrir();
    await rellenarAlta();
    pulsarSinEsperar('Guardar');
    http.expectOne({ method: 'POST', url: URL }).flush({
      title: 'Conflicto', status: 409, tipo: 'unicidad', campo, detail: 'Valor ya existente.',
    }, { status: 409, statusText: 'Conflict' });
    await repintar();
    await vi.waitFor(async () => {
      await repintar();
      expect(await errores()).toEqual(campo === 'codigo' ? [['Valor ya existente.'], []] : [[], ['Valor ya existente.']]);
    });
    expect(resultados).toEqual([]);
    // Cambiar el otro campo no retira el conflicto.
    if (campo === 'codigo') {
      await nombre.setValue('Otra Peña');
      expect(await errores()).toEqual([['Valor ya existente.'], []]);
      await codigo.setValue('90');
    } else {
      await codigo.setValue('90');
      expect(await errores()).toEqual([[], ['Valor ya existente.']]);
      await nombre.setValue('Otra Peña');
    }
    expect(await errores()).toEqual([[], []]);
    pulsarSinEsperar('Guardar');
    const peticion = http.expectOne({ method: 'POST', url: URL });
    peticion.flush({ ...COMUNIDAD, ...peticion.request.body }, { status: 201, statusText: 'Created' });
    await comprobarCierre('guardado', 'Comunidad autónoma guardada.');
  });

  it('muestra errores generales y permite reintentar el guardado con los datos conservados', async () => {
    await abrir();
    await rellenarAlta();
    pulsarSinEsperar('Guardar');
    http.expectOne({ method: 'POST', url: URL }).flush({ status: 422, detail: 'El nombre INE es demasiado largo' }, { status: 422, statusText: 'Unprocessable Content' });
    await repintar();
    await vi.waitFor(async () => {
      await repintar();
      expect(contenido().querySelector('[role="alert"]')?.textContent).toContain('El nombre INE es demasiado largo');
    });
    expect(await nombre.getValue()).toBe('La Peña');
    expect(boton('Guardar').disabled).toBe(false);
    pulsarSinEsperar('Guardar');
    http.expectOne({ method: 'POST', url: URL }).flush(COMUNIDAD, { status: 201, statusText: 'Created' });
    await comprobarCierre('guardado', 'Comunidad autónoma guardada.');
  });

  it('bloquea el borrado con las provincias del listado y conserva los valores al volver', async () => {
    await abrir({ ...COMUNIDAD, provincias: 2 });
    await nombre.setValue('Nombre modificado');
    await pulsar('Borrar');
    expect(await dialogo.getTitleText()).toBe('No se puede borrar');
    expect(await dialogo.getContentText()).toContain('La Peña no se puede borrar porque tiene 2 provincias. Para borrarla, primero borra sus provincias o trasládalas a otra comunidad autónoma.');
    expect(enlace()?.textContent?.trim()).toBe('Ver las provincias de La Peña');
    expect(enlace()?.getAttribute('href')).toBe('/territorios/provincias?comunidad=00');
    http.expectNone(`${URL}/00`);
    await pulsar('Volver');
    expect(await nombre.getValue()).toBe('Nombre modificado');
  });

  it('confirma una baja y permite cancelar antes de emitirla', async () => {
    await abrir(COMUNIDAD);
    await pulsar('Borrar');
    expect(await dialogo.getTitleText()).toBe('¿Borrar La Peña?');
    expect(await dialogo.getContentText()).toContain('La comunidad autónoma se borrará definitivamente. Esta acción no se puede deshacer.');
    http.expectNone(`${URL}/00`);
    await pulsar('Cancelar');
    expect(await dialogo.getTitleText()).toBe('Editar comunidad autónoma');
    await pulsar('Borrar');
    pulsarSinEsperar('Borrar');
    http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush(null, { status: 204, statusText: 'No Content' });
    await comprobarCierre('borrado', 'Comunidad autónoma borrada.');
  });

  it('actualiza el bloqueo si el servidor encuentra provincias después del listado', async () => {
    await abrir(COMUNIDAD);
    await nombre.setValue('Nombre modificado');
    await pulsar('Borrar');
    pulsarSinEsperar('Borrar');
    http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush({
      title: 'Conflicto', status: 409, tipo: 'dependencias', dependiente: 'provincias', cantidad: 1,
    }, { status: 409, statusText: 'Conflict' });
    await repintar();
    expect(await dialogo.getTitleText()).toBe('No se puede borrar');
    expect(await dialogo.getContentText()).toContain('La Peña no se puede borrar porque tiene 1 provincia. Para borrarla, primero borra su provincia o trasládala a otra comunidad autónoma.');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    expect(enlace()?.textContent?.trim()).toBe('Ver la provincia de La Peña');
    enlace()!.click();
    await repintar();
    expect(await dialogo.getTitleText()).toBe('Tienes cambios sin guardar');
    await pulsar('Seguir editando');
    expect(await nombre.getValue()).toBe('Nombre modificado');
    await pulsar('Borrar');
    expect(await dialogo.getTitleText()).toBe('No se puede borrar');
    http.expectNone(`${URL}/00`);
    expect(navegar).not.toHaveBeenCalled();
    enlace()!.click();
    await repintar();
    await pulsar('Descartar cambios');
    await vi.waitFor(() => expect(resultados).toEqual([undefined]));
    expect(navegar).toHaveBeenCalledExactlyOnceWith('/territorios/provincias?comunidad=00');
  });

  it('conserva la confirmación y muestra un error general al fallar la baja', async () => {
    await abrir(COMUNIDAD);
    await pulsar('Borrar');
    pulsarSinEsperar('Borrar');
    http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush({ status: 404, detail: 'No existe la comunidad' }, { status: 404, statusText: 'Not Found' });
    await repintar();
    expect(await dialogo.getTitleText()).toBe('¿Borrar La Peña?');
    expect(await dialogo.getContentText()).toContain('La comunidad autónoma se borrará definitivamente. Esta acción no se puede deshacer.');
    expect(contenido().querySelector('[role="alert"]')?.textContent).toContain('No existe la comunidad');
    expect(boton('Borrar').disabled).toBe(false);
    pulsarSinEsperar('Borrar');
    http.expectOne({ method: 'DELETE', url: `${URL}/00` }).flush(null, { status: 204, statusText: 'No Content' });
    await comprobarCierre('borrado', 'Comunidad autónoma borrada.');
  });
});
