import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, required, submit } from '@angular/forms/signals';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { By } from '@angular/platform-browser';
import { SelectorMunicipio } from './selector-municipio';

interface Opcion {
  codigo: string;
  nombre: string;
}

const COMUNIDADES: Comunidad[] = [
  { codigo: '18', nombre: 'Ceuta', provincias: 1, municipios: 1 },
  { codigo: '10', nombre: 'Comunitat Valenciana', provincias: 2, municipios: 4 },
  { codigo: '19', nombre: 'Melilla', provincias: 1, municipios: 1 },
  { codigo: '14', nombre: 'Región de Murcia', provincias: 1, municipios: 2 },
];
const PROVINCIAS: Record<string, Opcion[]> = {
  '10': [
    { codigo: '03', nombre: 'Alicante/Alacant' },
    { codigo: '46', nombre: 'Valencia/València' },
  ],
  '14': [{ codigo: '30', nombre: 'Murcia' }],
  '18': [{ codigo: '51', nombre: 'Ceuta' }],
  '19': [{ codigo: '52', nombre: 'Melilla' }],
};
const MUNICIPIOS: Record<string, Opcion[]> = {
  '03': [
    { codigo: '03014', nombre: 'Alacant/Alicante' },
    { codigo: '03005', nombre: 'Albatera' },
  ],
  '30': [
    { codigo: '30030', nombre: 'Murcia' },
    { codigo: '30043', nombre: 'Yecla' },
  ],
  '46': [
    { codigo: '46131', nombre: 'Gandia' },
    { codigo: '46250', nombre: 'València' },
  ],
  '51': [{ codigo: '51001', nombre: 'Ceuta' }],
  '52': [{ codigo: '52001', nombre: 'Melilla' }],
};
const VALENCIA = ['Comunitat Valenciana', 'Valencia/València', 'València'];
const FALTA_COMUNIDAD = 'Elige una comunidad autónoma de la lista.';
const FALTA_PROVINCIA = 'Elige una provincia de la lista.';
const FALTA_MUNICIPIO = 'Elige un municipio de la lista.';
const SIN_CONEXION = 'No se ha podido conectar con el servidor.';

@Component({
  imports: [FormField, SelectorMunicipio],
  template: `
    @if (descripcionId(); as id) {
      <p [id]="id">Descripción externa</p>
    }
    <mf-selector-municipio [formField]="campos.municipio" [descripcionId]="descripcionId()" />
  `,
})
class Formulario {
  readonly descripcionId = signal<string | undefined>(undefined);
  readonly desactivado = signal(false);
  readonly datos = signal({ municipio: '' });
  readonly campos = form(this.datos, (ruta) => {
    required(ruta.municipio);
    disabled(ruta.municipio, { when: () => this.desactivado() });
  });
}

describe('SelectorMunicipio', () => {
  let fixture: ComponentFixture<Formulario>;
  let formulario: Formulario;
  let http: HttpTestingController;
  let comunidad: MatAutocompleteHarness;
  let provincia: MatAutocompleteHarness;
  let municipio: MatAutocompleteHarness;
  let marcos: MatFormFieldHarness[];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  // Falla si ha salido alguna petición que el test no esperaba.
  afterEach(() => http.verify());

  // El recurso recoge la respuesta en una promesa.
  const cederElTurno = () => new Promise((seguir) => setTimeout(seguir));

  // Con una petición pendiente, whenStable() no termina, y los harness lo esperan: antes de usarlos
  // hay que responder. tick() solo lanza las peticiones. Primero se cede el turno, para que se
  // recoja la respuesta anterior.
  async function peticion(url: string) {
    await cederElTurno();
    TestBed.tick();
    return http.expectOne(url);
  }

  async function responder(url: string, datos: object) {
    (await peticion(url)).flush(datos);
  }

  async function fallar(url: string) {
    (await peticion(url)).error(new ProgressEvent('error'));
  }

  const responderComunidades = () => responder('/api/comunidades', COMUNIDADES);
  const responderProvincias = (codigo: string) =>
    responder(`/api/comunidades/${codigo}/provincias`, PROVINCIAS[codigo]);
  const responderMunicipios = (codigo: string) =>
    responder(`/api/provincias/${codigo}/municipios`, MUNICIPIOS[codigo]);

  /** La búsqueda de un municipio que existe. */
  function responderBusqueda(codigo: string, codigoComunidad: string) {
    const codigoProvincia = codigo.slice(0, 2);
    const opcion = MUNICIPIOS[codigoProvincia].find((uno) => uno.codigo === codigo);
    const detalle = { ...opcion, provincia: codigoProvincia, comunidad: codigoComunidad };
    return responder(`/api/municipios/${codigo}`, detalle);
  }

  function arrancar(inicial = '') {
    fixture = TestBed.createComponent(Formulario);
    formulario = fixture.componentInstance;
    formulario.datos.set({ municipio: inicial });
  }

  async function buscarCampos() {
    const loader = TestbedHarnessEnvironment.loader(fixture);
    [comunidad, provincia, municipio] = await loader.getAllHarnesses(MatAutocompleteHarness);
    marcos = await loader.getAllHarnesses(MatFormFieldHarness);
  }

  /** Con los tres campos vacíos. */
  async function crear() {
    arrancar();
    await responderComunidades();
    await buscarCampos();
  }

  /** Con València como valor inicial y todas las listas ya cargadas. */
  async function crearConValencia() {
    arrancar('46250');
    await responderComunidades();
    await responderBusqueda('46250', '10');
    await responderProvincias('10');
    await responderMunicipios('46');
    await buscarCampos();
  }

  // Como un usuario, pero sin los harness en el clic: al elegir sale la petición y se quedarían
  // esperando. No se vacía antes el campo: se pasa de una opción a otra directamente.
  async function elegir(campo: MatAutocompleteHarness, nombre: string) {
    await campo.blur();
    await campo.focus();
    await campo.getOptions();
    pulsarOpcion(nombre);
  }

  function pulsarOpcion(nombre: string) {
    const opcion = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
      (opcionDelPanel) => opcionDelPanel.textContent?.trim() === nombre,
    );
    if (!opcion) {
      throw new Error(`No está la opción ${nombre}`);
    }
    opcion.click();
  }

  async function elegirComunidad(nombre: string, codigo: string) {
    await elegir(comunidad, nombre);
    await responderProvincias(codigo);
  }

  async function elegirProvincia(nombre: string, codigo: string) {
    await elegir(provincia, nombre);
    await responderMunicipios(codigo);
  }

  /** Con el tabulador, que cierra el panel. Con un clic fuera no se puede probar en jsdom. */
  async function salir(campo: MatAutocompleteHarness) {
    await (await campo.host()).sendKeys(TestKey.TAB);
    await campo.blur();
    await fixture.whenStable();
  }

  async function opcionesDe(campo: MatAutocompleteHarness) {
    await campo.focus();
    return Promise.all((await campo.getOptions()).map((opcion) => opcion.getText()));
  }

  const valor = () => formulario.datos().municipio;
  const estado = () => formulario.campos.municipio();
  const textos = () =>
    Promise.all([comunidad, provincia, municipio].map((campo) => campo.getValue()));
  const desactivados = () =>
    Promise.all([comunidad, provincia, municipio].map((campo) => campo.isDisabled()));
  const errores = async () =>
    (await Promise.all(marcos.map((marco) => marco.getTextErrors()))).flat();
  const enviar = () =>
    submit(formulario.campos, {
      action: async () => undefined,
      onInvalid: () => selector().mostrarErrores(),
    });

  const pagina = () => fixture.nativeElement as HTMLElement;
  const entradas = () => [...pagina().querySelectorAll('input')];
  const alerta = () => pagina().querySelector('[role=alert]')?.textContent?.trim();
  const botonReintentar = () => pagina().querySelector('button');

  /** Lo que hay bajo cada campo: su error o, si no, su pista. Se lee del DOM, sin harness. */
  async function pistas() {
    await cederElTurno();
    TestBed.tick();
    return [...pagina().querySelectorAll('mat-form-field')].map((marco) =>
      marco.querySelector('mat-error, mat-hint')?.textContent?.trim(),
    );
  }

  const selector = () =>
    fixture.debugElement.query(By.directive(SelectorMunicipio))
      .componentInstance as SelectorMunicipio;

  /** Lo que se ve nada más repintar, sin dar tiempo a que llegue ninguna respuesta. */
  function textosAlMomento() {
    TestBed.tick();
    return entradas().map((entrada) => entrada.value);
  }

  it('muestra los nombres naturales en el orden INE recibido y encuentra los artículos', async () => {
    arrancar();
    await responder('/api/comunidades', [
      { codigo: '04', nombre: 'Illes Balears', provincias: 1, municipios: 67 },
      { codigo: '18', nombre: 'Ceuta', provincias: 1, municipios: 1 },
      { codigo: '14', nombre: 'Región de Murcia', provincias: 1, municipios: 45 },
    ]);
    await buscarCampos();
    expect(await opcionesDe(comunidad)).toEqual(['Illes Balears', 'Ceuta', 'Región de Murcia']);
    await comunidad.enterText('region de');
    await cederElTurno();
    expect(await opcionesDe(comunidad)).toEqual(['Región de Murcia']);
    pulsarOpcion('Región de Murcia');
    await responderProvincias('14');
    await responderMunicipios('30');
    expect(await textos()).toEqual(['Región de Murcia', 'Murcia', '']);
  });

  describe('cada campo depende del anterior', () => {
    it('al principio solo está activa la comunidad, y cada uno se activa al elegir el anterior', async () => {
      await crear();
      expect(await desactivados()).toEqual([false, true, true]);

      await elegirComunidad('Comunitat Valenciana', '10');
      expect(await desactivados()).toEqual([false, false, true]);
      expect(await opcionesDe(provincia)).toEqual(['Alicante/Alacant', 'Valencia/València']);

      await elegirProvincia('Valencia/València', '46');
      expect(await desactivados()).toEqual([false, false, false]);
      expect(await opcionesDe(municipio)).toEqual(['Gandia', 'València']);
    });

    it('al cambiar de provincia se vacía el municipio y se conserva la comunidad', async () => {
      await crearConValencia();

      await elegirProvincia('Alicante/Alacant', '03');

      expect(await textos()).toEqual(['Comunitat Valenciana', 'Alicante/Alacant', '']);
      expect(valor()).toBe('');
      expect(estado().valid()).toBe(false);
      expect(await errores()).toEqual([]);
    });

    it('al borrar la provincia se vacía y se desactiva el municipio', async () => {
      await crearConValencia();

      await provincia.clear();

      expect(await textos()).toEqual(['Comunitat Valenciana', '', '']);
      expect(await desactivados()).toEqual([false, false, true]);
      expect(valor()).toBe('');
    });

    it('al borrar la comunidad se vacían los tres, y no se vuelve a buscar', async () => {
      await crearConValencia();

      await comunidad.clear();

      http.expectNone(() => true);
      expect(await textos()).toEqual(['', '', '']);
      expect(await desactivados()).toEqual([false, true, true]);
      expect(valor()).toBe('');
      expect(estado().valid()).toBe(false);
      expect(await errores()).toEqual([]);
    });

    it('al cambiar de provincia se borra también un texto que no era de la lista', async () => {
      await crearConValencia();
      await municipio.clear();
      await municipio.enterText('zzz');
      await salir(municipio);
      await enviar();
      expect(await errores()).toEqual([FALTA_MUNICIPIO]);

      await provincia.clear();
      expect(await municipio.getValue()).toBe('');

      await elegirProvincia('Alicante/Alacant', '03');
      expect(await textos()).toEqual(['Comunitat Valenciana', 'Alicante/Alacant', '']);
      expect(await errores()).toEqual([]);
    });

    it('al cambiar de comunidad se borra también un texto que no era de la lista', async () => {
      await crearConValencia();
      await provincia.clear();
      await provincia.enterText('zzz');
      await salir(provincia);
      await enviar();
      expect(await errores()).toEqual([FALTA_PROVINCIA]);

      await comunidad.clear();
      expect(await textos()).toEqual(['', '', '']);

      await elegirComunidad('Comunitat Valenciana', '10');
      expect(await textos()).toEqual(['Comunitat Valenciana', '', '']);
      expect(await errores()).toEqual([]);
    });

    it('en una comunidad de una provincia, esta se elige sola, y al volver a una de varias queda vacía', async () => {
      await crearConValencia();

      await elegirComunidad('Región de Murcia', '14');
      await responderMunicipios('30');
      expect(await textos()).toEqual(['Región de Murcia', 'Murcia', '']);
      expect(await desactivados()).toEqual([false, false, false]);
      expect(valor()).toBe('');
      expect(await errores()).toEqual([]);

      await elegirComunidad('Comunitat Valenciana', '10');
      expect(await textos()).toEqual(['Comunitat Valenciana', '', '']);
      expect(await desactivados()).toEqual([false, false, true]);
      expect(valor()).toBe('');
    });

    it('en Ceuta se eligen solos la provincia y el municipio, y al pasar a Melilla, los suyos', async () => {
      await crear();

      await elegirComunidad('Ceuta', '18');
      await responderMunicipios('51');
      expect(await textos()).toEqual(['Ceuta', 'Ceuta', 'Ceuta']);
      expect(valor()).toBe('51001');
      expect(estado().valid()).toBe(true);

      await elegirComunidad('Melilla', '19');
      await responderMunicipios('52');
      expect(await textos()).toEqual(['Melilla', 'Melilla', 'Melilla']);
      expect(valor()).toBe('52001');
      expect(estado().valid()).toBe(true);
    });
  });

  describe('el valor', () => {
    it('es el código del municipio elegido, con una sola petición por lista', async () => {
      await crear();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Valencia/València', '46');
      expect(valor()).toBe('');

      await municipio.selectOption({ text: 'València' });
      expect(valor()).toBe('46250');
      await salir(municipio);
      await municipio.selectOption({ text: 'Gandia' });
      expect(valor()).toBe('46131');

      // afterEach comprueba que no ha salido ninguna petición más.
      expect(await textos()).toEqual(['Comunitat Valenciana', 'Valencia/València', 'Gandia']);
      expect(estado().valid()).toBe(true);
    });

    it('con uno inicial rellena los tres campos, sin error y sin marcarlo como modificado', async () => {
      await crearConValencia();

      expect(await textos()).toEqual(VALENCIA);
      expect(await desactivados()).toEqual([false, false, false]);
      expect(valor()).toBe('46250');
      expect(estado().valid()).toBe(true);
      expect(estado().dirty()).toBe(false);
      expect(await errores()).toEqual([]);
      expect(alerta()).toBeUndefined();
    });

    it('al cambiarlo desde fuera cambian los tres campos', async () => {
      await crearConValencia();

      formulario.datos.set({ municipio: '30043' });
      await responderBusqueda('30043', '14');
      await responderProvincias('14');
      await responderMunicipios('30');
      expect(await textos()).toEqual(['Región de Murcia', 'Murcia', 'Yecla']);
      expect(valor()).toBe('30043');

      formulario.datos.set({ municipio: '' });
      expect(await textos()).toEqual(['', '', '']);
    });

    it.each([
      ['46999', 404],
      ['99999', 404],
      ['abc', 400],
      ['46', 400],
    ])('si el municipio %s no existe, quedan vacíos y sin error', async (codigo, status) => {
      arrancar(codigo);
      await responderComunidades();
      const busqueda = await peticion(`/api/municipios/${codigo}`);
      busqueda.flush(
        { title: 'Error', status, detail: 'No vale' },
        { status, statusText: 'Error' },
      );
      await buscarCampos();

      expect(await textos()).toEqual(['', '', '']);
      expect(valor()).toBe('');
      expect(await desactivados()).toEqual([false, true, true]);
      expect(await errores()).toEqual([]);
      expect(alerta()).toBeUndefined();
      expect(botonReintentar()).toBeNull();
    });

    it('si el usuario elige una comunidad con la búsqueda sin responder, manda lo que ha elegido', async () => {
      arrancar('46250');
      await responderComunidades();
      const busqueda = await peticion('/api/municipios/46250');
      await cederElTurno();

      // Con la búsqueda pendiente no se pueden usar los harness.
      entradas()[0].dispatchEvent(new Event('focusin'));
      TestBed.tick();
      pulsarOpcion('Región de Murcia');
      await responderProvincias('14');
      await responderMunicipios('30');
      await buscarCampos();

      expect(busqueda.cancelled).toBe(true);
      expect(await textos()).toEqual(['Región de Murcia', 'Murcia', '']);
      expect(valor()).toBe('');
    });

    it('con el campo del formulario desactivado, lo están los tres', async () => {
      await crearConValencia();
      formulario.desactivado.set(true);

      expect(await desactivados()).toEqual([true, true, true]);
      expect(await textos()).toEqual(VALENCIA);
    });
  });

  describe('los errores', () => {
    it('no salen al salir de cada campo vacío, sin marcar el del formulario', async () => {
      await crear();
      await comunidad.focus();
      await salir(comunidad);
      expect(await errores()).toEqual([]);

      await elegirComunidad('Comunitat Valenciana', '10');
      expect(await errores()).toEqual([]);

      await provincia.focus();
      await salir(provincia);
      expect(await errores()).toEqual([]);

      await elegirProvincia('Alicante/Alacant', '03');
      expect(await errores()).toEqual([]);

      await municipio.focus();
      await salir(municipio);
      expect(await errores()).toEqual([]);
      expect(estado().touched()).toBe(false);
    });

    it('son los mismos con un texto que no está en la lista', async () => {
      await crearConValencia();
      await municipio.clear();
      await municipio.enterText('zzz');
      await salir(municipio);
      expect(await errores()).toEqual([]);
      await enviar();
      expect(await errores()).toEqual([FALTA_MUNICIPIO]);
      expect(estado().valid()).toBe(false);

      await provincia.clear();
      await provincia.enterText('zzz');
      await salir(provincia);
      expect(await errores()).toEqual([]);
      await enviar();
      expect(await errores()).toEqual([FALTA_PROVINCIA]);

      await comunidad.clear();
      await comunidad.enterText('zzz');
      await salir(comunidad);
      expect(await errores()).toEqual([]);
      await enviar();
      expect(await errores()).toEqual([FALTA_COMUNIDAD]);
    });

    it('en cada envío sale solo el primer error, y al corregirlo no aparece el siguiente', async () => {
      await crear();

      expect(await enviar()).toBe(false);
      expect(await errores()).toEqual([FALTA_COMUNIDAD]);

      await elegirComunidad('Comunitat Valenciana', '10');
      expect(await errores()).toEqual([]);
      expect(await enviar()).toBe(false);
      expect(await errores()).toEqual([FALTA_PROVINCIA]);

      await elegirProvincia('Alicante/Alacant', '03');
      expect(await errores()).toEqual([]);
      expect(await enviar()).toBe(false);
      expect(await errores()).toEqual([FALTA_MUNICIPIO]);

      await municipio.selectOption({ text: 'Albatera' });
      expect(await errores()).toEqual([]);
      expect(await enviar()).toBe(true);
    });

    it('al enviar con comunidad y corregir provincia no aparece el error de municipio', async () => {
      await crear();
      await elegirComunidad('Comunitat Valenciana', '10');
      expect(await enviar()).toBe(false);
      expect(await errores()).toEqual([FALTA_PROVINCIA]);

      await elegirProvincia('Alicante/Alacant', '03');
      expect(await errores()).toEqual([]);
      expect(await enviar()).toBe(false);
      expect(await errores()).toEqual([FALTA_MUNICIPIO]);
    });

    it('al entrar y salir de provincia vacía sin enviar no aparece su error', async () => {
      await crear();
      await elegirComunidad('Comunitat Valenciana', '10');
      await provincia.focus();
      await salir(provincia);
      expect(await errores()).toEqual([]);

      expect(await enviar()).toBe(false);
      expect(await errores()).toEqual([FALTA_PROVINCIA]);
    });

    it('al enviar sin municipio sale el suyo, también si ya se había pasado por los campos', async () => {
      await crearConValencia();
      await municipio.focus();
      await salir(municipio);
      await elegirProvincia('Alicante/Alacant', '03');
      expect(await errores()).toEqual([]);

      expect(await enviar()).toBe(false);
      expect(await errores()).toEqual([FALTA_MUNICIPIO]);
    });

    it('el foco va al primer campo que falta', async () => {
      await crear();
      estado().focusBoundControl();
      expect(await comunidad.isFocused()).toBe(true);

      await elegirComunidad('Comunitat Valenciana', '10');
      await fixture.whenStable();
      estado().focusBoundControl();
      expect(await provincia.isFocused()).toBe(true);

      await elegirProvincia('Alicante/Alacant', '03');
      await fixture.whenStable();
      estado().focusBoundControl();
      expect(await municipio.isFocused()).toBe(true);
    });
  });

  describe('reset() del formulario', () => {
    it("con '' vacía los tres campos aunque el valor ya fuera ''", async () => {
      await crear();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Alicante/Alacant', '03');
      await municipio.enterText('zzz');
      await salir(municipio);
      await enviar();
      expect(await errores()).toEqual([FALTA_MUNICIPIO]);

      estado().reset('');

      expect(await textos()).toEqual(['', '', '']);
      expect(await errores()).toEqual([]);
      expect(await desactivados()).toEqual([false, true, true]);
      expect(valor()).toBe('');
    });

    it('borra un texto a medio escribir en la comunidad', async () => {
      await crear();
      await comunidad.enterText('zzz');
      await salir(comunidad);
      await enviar();

      estado().reset('');

      expect(await textos()).toEqual(['', '', '']);
      expect(await errores()).toEqual([]);
    });

    it('borra un texto a medio escribir en la provincia', async () => {
      await crear();
      await elegirComunidad('Comunitat Valenciana', '10');
      await provincia.enterText('zzz');
      await salir(provincia);
      await enviar();

      estado().reset('');

      expect(await textos()).toEqual(['', '', '']);
      expect(await errores()).toEqual([]);
    });

    it('con un municipio vuelve a él, desde otra provincia o con un texto a medias', async () => {
      await crearConValencia();
      await elegirProvincia('Alicante/Alacant', '03');
      await enviar();

      estado().reset('46250');
      await responderMunicipios('46');
      expect(await textos()).toEqual(VALENCIA);
      expect(valor()).toBe('46250');
      expect(await errores()).toEqual([]);

      await municipio.clear();
      await municipio.enterText('zzz');
      await salir(municipio);
      estado().reset('46250');
      expect(await textos()).toEqual(VALENCIA);
      expect(valor()).toBe('46250');
      expect(await errores()).toEqual([]);
    });

    it('con un municipio ya visto vuelve a él desde otra comunidad, sin buscarlo', async () => {
      await crearConValencia();
      await elegirComunidad('Ceuta', '18');
      await responderMunicipios('51');
      expect(await textos()).toEqual(['Ceuta', 'Ceuta', 'Ceuta']);

      estado().reset('46250');
      await responderProvincias('10');
      await responderMunicipios('46');

      expect(await textos()).toEqual(VALENCIA);
      expect(valor()).toBe('46250');
    });

    it('sin valor, o con uno ya visto, no repite la búsqueda ni vacía los campos un momento', async () => {
      const GANDIA = ['Comunitat Valenciana', 'Valencia/València', 'Gandia'];
      await crearConValencia();

      estado().reset();
      expect(textosAlMomento()).toEqual(VALENCIA);
      http.expectNone(() => true);

      // Otro de la misma provincia, que no se ha buscado nunca.
      await municipio.selectOption({ text: 'Gandia' });
      estado().reset();
      expect(textosAlMomento()).toEqual(GANDIA);
      http.expectNone(() => true);

      // No basta con recordar el último.
      estado().reset('46250');
      expect(textosAlMomento()).toEqual(VALENCIA);
      http.expectNone(() => true);
      expect(valor()).toBe('46250');
    });
  });

  describe('si falla la carga', () => {
    it('de los municipios, «Reintentar» repite la petición sin perder lo elegido', async () => {
      await crear();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegir(provincia, 'Alicante/Alacant');
      await fallar('/api/provincias/03/municipios');
      await fixture.whenStable();
      expect(alerta()).toBe(SIN_CONEXION);
      expect(await textos()).toEqual(['Comunitat Valenciana', 'Alicante/Alacant', '']);

      // Mientras se repite, el mensaje se quita y el botón se queda, para no perder el foco.
      botonReintentar()?.click();
      TestBed.tick();
      expect(alerta()).toBe('');
      expect(botonReintentar()).not.toBeNull();
      await fallar('/api/provincias/03/municipios');
      await fixture.whenStable();
      expect(alerta()).toBe(SIN_CONEXION);

      botonReintentar()?.click();
      await responderMunicipios('03');
      await fixture.whenStable();
      expect(alerta()).toBeUndefined();
      expect(botonReintentar()).toBeNull();
      expect(await textos()).toEqual(['Comunitat Valenciana', 'Alicante/Alacant', '']);
      await municipio.selectOption({ text: 'Albatera' });
      expect(valor()).toBe('03005');
    });

    it('de las provincias, se conserva la comunidad, y al reintentar llegan', async () => {
      await crear();
      await elegir(comunidad, 'Comunitat Valenciana');
      await fallar('/api/comunidades/10/provincias');
      await fixture.whenStable();
      expect(alerta()).toBe(SIN_CONEXION);
      expect(await textos()).toEqual(['Comunitat Valenciana', '', '']);

      botonReintentar()?.click();
      await responderProvincias('10');
      await fixture.whenStable();

      expect(alerta()).toBeUndefined();
      expect(await textos()).toEqual(['Comunitat Valenciana', '', '']);
      expect(await opcionesDe(provincia)).toEqual(['Alicante/Alacant', 'Valencia/València']);
    });

    it('de las provincias, al reintentar se rellenan los campos con el valor que había', async () => {
      arrancar('46250');
      await responderComunidades();
      await responderBusqueda('46250', '10');
      await fallar('/api/comunidades/10/provincias');
      await buscarCampos();
      expect(alerta()).toBe(SIN_CONEXION);
      expect(valor()).toBe('46250');
      expect(await comunidad.getValue()).toBe('Comunitat Valenciana');

      botonReintentar()?.click();
      await responderProvincias('10');
      await responderMunicipios('46');

      expect(await textos()).toEqual(VALENCIA);
      expect(alerta()).toBeUndefined();
    });

    it('de la búsqueda, se conserva el valor, y al reintentar se rellenan los campos', async () => {
      arrancar('46250');
      await responderComunidades();
      await fallar('/api/municipios/46250');
      await buscarCampos();
      expect(alerta()).toBe(SIN_CONEXION);
      expect(valor()).toBe('46250');

      botonReintentar()?.click();
      await responderBusqueda('46250', '10');
      await responderProvincias('10');
      await responderMunicipios('46');

      expect(await textos()).toEqual(VALENCIA);
      expect(valor()).toBe('46250');
      expect(alerta()).toBeUndefined();
    });

    it('de las comunidades y de la búsqueda, el mensaje sale una vez y se repiten las dos', async () => {
      arrancar('46250');
      await fallar('/api/comunidades');
      await fallar('/api/municipios/46250');
      await buscarCampos();
      expect(alerta()).toBe(SIN_CONEXION);
      expect(valor()).toBe('46250');

      botonReintentar()?.click();
      await responderComunidades();
      await responderBusqueda('46250', '10');
      await responderProvincias('10');
      await responderMunicipios('46');

      expect(await textos()).toEqual(VALENCIA);
      expect(alerta()).toBeUndefined();
      expect(botonReintentar()).toBeNull();
    });

    it('el mensaje de los municipios se quita al cambiar de provincia', async () => {
      await crear();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegir(provincia, 'Alicante/Alacant');
      await fallar('/api/provincias/03/municipios');
      await fixture.whenStable();
      expect(alerta()).toBe(SIN_CONEXION);

      await elegirProvincia('Valencia/València', '46');
      await fixture.whenStable();

      expect(alerta()).toBeUndefined();
      await municipio.selectOption({ text: 'València' });
      expect(valor()).toBe('46250');
    });
  });

  describe('la descripción y «Cargando…»', () => {
    const SIN_PISTA = undefined;
    const CARGANDO = 'Cargando…';

    it('identifica el grupo y lo asocia al enunciado, con un identificador por instancia', async () => {
      await crear();
      const grupo = pagina().querySelector('[role="group"]');
      const id = grupo?.getAttribute('aria-describedby');
      expect(grupo?.getAttribute('aria-label')).toBe('Selección de municipio');
      expect(id).toBeTruthy();
      expect(
        pagina()
          .querySelector('#' + id)
          ?.textContent?.trim(),
      ).toBe(
        'Selecciona un municipio. Puedes escribir en cada campo para buscar.',
      );
      expect(grupo?.querySelectorAll('input')).toHaveLength(3);
      expect(entradas().map((entrada) => entrada.placeholder)).toEqual([
        'Ej. Comunitat Valenciana',
        'Ej. Valencia/València',
        'Ej. València',
      ]);
      expect(await pistas()).toEqual([SIN_PISTA, SIN_PISTA, SIN_PISTA]);

      const otra = TestBed.createComponent(Formulario);
      TestBed.tick();
      http.expectOne('/api/comunidades').flush(COMUNIDADES);
      await otra.whenStable();
      const otroGrupo = (otra.nativeElement as HTMLElement).querySelector('[role="group"]');
      expect(otroGrupo?.getAttribute('aria-describedby')).toBeTruthy();
      expect(otroGrupo?.getAttribute('aria-describedby')).not.toBe(id);
      otra.destroy();
    });

    it('asocia el grupo a una descripción externa sin repetirla dentro del selector', async () => {
      await crear();
      formulario.descripcionId.set('descripcion-externa');
      await fixture.whenStable();

      const grupo = pagina().querySelector('[role="group"]');
      expect(grupo?.getAttribute('aria-describedby')).toBe('descripcion-externa');
      expect(pagina().querySelector('#descripcion-externa')?.textContent?.trim()).toBe(
        'Descripción externa',
      );
      expect(pagina().querySelector('mf-selector-municipio > p')).toBeNull();
    });

    it('con un valor inicial, «Cargando…» pasa de un campo al siguiente según llegan las listas', async () => {
      arrancar('46250');
      expect(await pistas()).toEqual([CARGANDO, SIN_PISTA, SIN_PISTA]);

      await responderComunidades();
      await responderBusqueda('46250', '10');
      expect(await pistas()).toEqual([SIN_PISTA, CARGANDO, SIN_PISTA]);

      await responderProvincias('10');
      expect(await pistas()).toEqual([SIN_PISTA, SIN_PISTA, CARGANDO]);

      await responderMunicipios('46');
      expect(await pistas()).toEqual([SIN_PISTA, SIN_PISTA, SIN_PISTA]);
      await buscarCampos();
      expect(await textos()).toEqual(VALENCIA);
    });

    it('tras enviar sin nada, al elegir la comunidad sale «Cargando…» bajo la provincia y se quita al llegar la lista', async () => {
      await crear();
      await enviar();
      expect(await pistas()).toEqual([FALTA_COMUNIDAD, SIN_PISTA, SIN_PISTA]);

      await elegir(comunidad, 'Comunitat Valenciana');
      expect(await pistas()).toEqual([SIN_PISTA, CARGANDO, SIN_PISTA]);

      await responderProvincias('10');
      expect(await pistas()).toEqual([SIN_PISTA, SIN_PISTA, SIN_PISTA]);
    });

    it('si falla una lista deja de salir «Cargando…», y vuelve a salir al pulsar «Reintentar»', async () => {
      await crear();
      await elegir(comunidad, 'Comunitat Valenciana');
      expect(await pistas()).toEqual([SIN_PISTA, CARGANDO, SIN_PISTA]);

      await fallar('/api/comunidades/10/provincias');
      await fixture.whenStable();
      expect(await pistas()).toEqual([SIN_PISTA, SIN_PISTA, SIN_PISTA]);

      botonReintentar()?.click();
      expect(await pistas()).toEqual([SIN_PISTA, CARGANDO, SIN_PISTA]);

      await responderProvincias('10');
      expect(await pistas()).toEqual([SIN_PISTA, SIN_PISTA, SIN_PISTA]);
    });
  });

  describe('elegido()', () => {
    it('da el municipio con los nombres de su provincia y de su comunidad', async () => {
      await crearConValencia();

      expect(selector().elegido()).toEqual({
        codigo: '46250',
        nombre: 'València',
        provincia: 'Valencia/València',
        comunidad: 'Comunitat Valenciana',
      });
    });

    it('sin la lista de comunidades da los otros dos, y al repetirla, también la comunidad', async () => {
      arrancar('46250');
      await fallar('/api/comunidades');
      await responderBusqueda('46250', '10');
      await responderProvincias('10');
      await responderMunicipios('46');
      await fixture.whenStable();

      expect(selector().elegido()).toEqual({
        codigo: '46250',
        nombre: 'València',
        provincia: 'Valencia/València',
        comunidad: undefined,
      });

      botonReintentar()?.click();
      await responderComunidades();
      expect(selector().elegido()?.comunidad).toBe('Comunitat Valenciana');
    });

    it('no existe mientras falta el municipio o la provincia', async () => {
      await crear();
      expect(selector().elegido()).toBeUndefined();

      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Valencia/València', '46');
      expect(selector().elegido()).toBeUndefined();
    });
  });
});
