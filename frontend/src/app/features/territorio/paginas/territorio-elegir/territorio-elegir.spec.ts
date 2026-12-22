import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import { Location } from '@angular/common';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TerritorioElegir } from './territorio-elegir';

interface Opcion {
  codigo: string;
  nombre: string;
}

const COMUNIDADES: Comunidad[] = [
  { codigo: '10', nombre: 'Comunitat Valenciana', provincias: 2, municipios: 4 },
  { codigo: '14', nombre: 'Región de Murcia', provincias: 1, municipios: 2 },
];
const PROVINCIAS: Record<string, Opcion[]> = {
  '10': [
    { codigo: '03', nombre: 'Alicante/Alacant' },
    { codigo: '46', nombre: 'Valencia/València' },
  ],
  '14': [{ codigo: '30', nombre: 'Murcia' }],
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
};
const VALENCIA = ['Comunitat Valenciana', 'Valencia/València', 'València'];
const TEXTO_VALENCIA = /^Municipio elegido\s*València\s*Valencia\/València · Comunitat Valenciana$/;
const TEXTO_VACIO = /^Aún no has elegido ningún municipio\s*Elige la comunidad, la provincia y el municipio, y pulsa Aceptar\.$/;

describe('TerritorioElegir', () => {
  let pagina: RouterTestingHarness;
  let http: HttpTestingController;
  let comunidad: MatAutocompleteHarness;
  let provincia: MatAutocompleteHarness;
  let municipio: MatAutocompleteHarness;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClientTesting(),
        provideRouter([{ path: 'territorios', component: TerritorioElegir }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  // Falla si ha salido alguna petición que el test no esperaba.
  afterEach(() => http.verify());

  // Con una petición pendiente, whenStable() no termina, y los harness lo esperan: antes de usarlos
  // hay que responder. Primero se cede el turno, para que acaben el router y la respuesta anterior.
  async function peticion(url: string) {
    await new Promise((seguir) => setTimeout(seguir));
    TestBed.tick();
    return http.expectOne(url);
  }

  async function responder(url: string, datos: object) {
    (await peticion(url)).flush(datos);
  }

  const responderProvincias = (codigo: string) =>
    responder(`/api/comunidades/${codigo}/provincias`, PROVINCIAS[codigo]);
  const responderMunicipios = (codigo: string) =>
    responder(`/api/provincias/${codigo}/municipios`, MUNICIPIOS[codigo]);

  /** Como al abrirla o recargarla. Si hay un municipio en la URL, falta responder a su búsqueda. */
  async function abrir(url: string) {
    pagina = await RouterTestingHarness.create(url);
    await responder('/api/comunidades', COMUNIDADES);
  }

  async function buscarCampos() {
    const loader = TestbedHarnessEnvironment.loader(pagina.fixture);
    [comunidad, provincia, municipio] = await loader.getAllHarnesses(MatAutocompleteHarness);
  }

  async function entrar() {
    await abrir('/territorios');
    await buscarCampos();
  }

  async function entrarConMunicipio(codigo: string, codigoComunidad: string) {
    const codigoProvincia = codigo.slice(0, 2);
    const opcion = MUNICIPIOS[codigoProvincia].find((uno) => uno.codigo === codigo);
    const detalle = { ...opcion, provincia: codigoProvincia, comunidad: codigoComunidad };
    await abrir(`/territorios?municipio=${codigo}`);
    await responder(`/api/municipios/${codigo}`, detalle);
    await responderProvincias(codigoComunidad);
    await responderMunicipios(codigoProvincia);
    await buscarCampos();
  }

  // Sin los harness en el clic: al elegir sale la petición y se quedarían esperando.
  async function elegir(campo: MatAutocompleteHarness, nombre: string) {
    await campo.blur();
    await campo.focus();
    await campo.getOptions();
    [...document.querySelectorAll<HTMLElement>('mat-option')]
      .find((opcion) => opcion.textContent?.trim() === nombre)
      ?.click();
  }

  async function elegirComunidad(nombre: string, codigo: string) {
    await elegir(comunidad, nombre);
    await responderProvincias(codigo);
  }

  async function elegirProvincia(nombre: string, codigo: string) {
    await elegir(provincia, nombre);
    await responderMunicipios(codigo);
  }

  // Al pulsar después un botón, el campo pierde el foco. El harness no lo hace.
  async function elegirMunicipio(text: string) {
    await municipio.selectOption({ text });
    await municipio.blur();
  }

  async function pulsar(text: string) {
    await pagina.fixture.whenStable();
    pulsarSinEsperar(text);
    await pagina.fixture.whenStable();
  }

  /** Para cuando al pulsar sale una petición, que whenStable() se quedaría esperando. */
  function pulsarSinEsperar(texto: string) {
    const botones = pagina.routeNativeElement?.querySelectorAll('button') ?? [];
    const boton = [...botones].find((uno) => uno.textContent?.trim() === texto);
    if (!boton) {
      throw new Error(`No está el botón ${texto}`);
    }
    boton.click();
  }

  const url = () => TestBed.inject(Router).url;
  const textos = () =>
    Promise.all([comunidad, provincia, municipio].map((campo) => campo.getValue()));
  const estado = () =>
    pagina.routeNativeElement?.querySelector('[role=status]')?.textContent?.replace(/\s+/g, ' ').trim();
  async function errores() {
    const loader = TestbedHarnessEnvironment.loader(pagina.fixture);
    const campos = await loader.getAllHarnesses(MatFormFieldHarness);
    return (await Promise.all(campos.map((campo) => campo.getTextErrors()))).flat();
  }

  describe('Aceptar', () => {
    it('con los tres elegidos, pone el municipio en la URL y lo enseña', async () => {
      await entrar();
      expect(estado()).toMatch(TEXTO_VACIO);
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Valencia/València', '46');
      await elegirMunicipio('València');
      expect(url()).toBe('/territorios');

      await pulsar('Aceptar');

      expect(url()).toBe('/territorios?municipio=46250');
      expect(estado()).toMatch(TEXTO_VALENCIA);
      const resultado = pagina.routeNativeElement?.querySelector('[role=status]');
      expect(resultado?.querySelector('.resultado__nombre')?.textContent?.trim()).toBe('València');
      expect(resultado?.querySelector('.resultado__localizacion')?.textContent?.trim()).toBe(
        'Valencia/València · Comunitat Valenciana',
      );
      expect(await textos()).toEqual(VALENCIA);
      expect(await errores()).toEqual([]);
    });

    it('no repite ninguna petición, ni con el de la URL ni con otro', async () => {
      await entrarConMunicipio('46250', '10');

      await pulsar('Aceptar');
      http.expectNone(() => true);
      expect(await textos()).toEqual(VALENCIA);

      await elegirMunicipio('Gandia');
      await pulsar('Aceptar');
      http.expectNone(() => true);
      expect(url()).toBe('/territorios?municipio=46131');
      expect(await textos()).toEqual(['Comunitat Valenciana', 'Valencia/València', 'Gandia']);
    });

    it('sin nada elegido, no cambia la URL y sale el error', async () => {
      await entrar();

      await pulsar('Aceptar');

      expect(url()).toBe('/territorios');
      expect(estado()).toMatch(TEXTO_VACIO);
      expect(await errores()).toEqual(['Elige una comunidad autónoma de la lista.']);
    });

    it('sin el municipio, no cambia la URL, sale el error y se conserva el aceptado', async () => {
      await entrarConMunicipio('46250', '10');
      await elegirProvincia('Alicante/Alacant', '03');

      await pulsar('Aceptar');

      expect(url()).toBe('/territorios?municipio=46250');
      expect(estado()).toMatch(TEXTO_VALENCIA);
      expect(await errores()).toEqual(['Elige un municipio de la lista.']);
    });

    it('al corregir la provincia tras aceptar no aparece el error de municipio hasta otro envío', async () => {
      await entrar();
      await elegirComunidad('Comunitat Valenciana', '10');
      await pulsar('Aceptar');
      expect(await errores()).toEqual(['Elige una provincia de la lista.']);

      await elegirProvincia('Valencia/València', '46');
      expect(await errores()).toEqual([]);

      await pulsar('Aceptar');
      expect(await errores()).toEqual(['Elige un municipio de la lista.']);
    });

    it('al cambiar de provincia o de comunidad después, no sale el error antes de tiempo', async () => {
      await entrarConMunicipio('46250', '10');
      await pulsar('Aceptar');

      await elegirProvincia('Alicante/Alacant', '03');
      expect(await errores()).toEqual([]);

      await elegirComunidad('Región de Murcia', '14');
      await responderMunicipios('30');
      expect(await errores()).toEqual([]);
    });
  });

  it('agrupa el formulario en un panel y distribuye las acciones por importancia', async () => {
    await entrar();
    const panel = pagina.routeNativeElement?.querySelector('form.c-panel');
    expect(panel?.classList.contains('g--max-width-500')).toBe(true);
    expect(panel?.querySelector('h1')).toBeNull();
    const titulo = pagina.routeNativeElement?.querySelector('h1');
    expect(titulo?.textContent).toBe('Elegir un municipio');
    expect(panel?.querySelector('[role=group]')?.querySelectorAll('input')).toHaveLength(3);
    expect(panel?.querySelector('[role=status]')).toBeNull();
    const resultado = pagina.routeNativeElement?.querySelector('.c-panel[role=status]');
    expect(resultado).not.toBeNull();
    expect(panel?.nextElementSibling).toBe(resultado);
    const grupo = panel?.querySelector('[role=group]');
    const descripcion = document.getElementById(grupo?.getAttribute('aria-describedby') ?? '');
    expect(descripcion?.textContent?.trim()).toBe('Selecciona un municipio. Puedes escribir en cada campo para buscar.');
    expect(panel?.contains(descripcion)).toBe(false);

    const acciones = panel?.querySelector('.l-extremo--acciones');
    const izquierda = acciones?.querySelectorAll<HTMLButtonElement>('.l-extremo__izquierda button');
    const derecha = acciones?.querySelectorAll<HTMLButtonElement>('.l-extremo__derecha button');
    expect([...(izquierda ?? [])].map((boton) => boton.textContent?.trim())).toEqual(['Limpiar']);
    expect([...(derecha ?? [])].map((boton) => boton.textContent?.trim())).toEqual([
      'Cancelar',
      'Aceptar',
    ]);
    expect(
      izquierda?.[0].matches('.c-boton--funcion-peligrosa.c-boton--importancia-terciaria'),
    ).toBe(true);
    expect(derecha?.[0].matches('.c-boton--funcion-normal.c-boton--importancia-terciaria')).toBe(
      true,
    );
    expect(derecha?.[1].matches('.c-boton--funcion-normal.c-boton--importancia-primaria')).toBe(
      true,
    );
    expect(izquierda?.[0].type).toBe('button');
    expect(derecha?.[0].type).toBe('button');
    expect(derecha?.[1].type).toBe('submit');
  });

  describe('Cancelar', () => {
    it('sin nada aceptado, vacía los campos y quita los errores', async () => {
      await entrar();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Alicante/Alacant', '03');
      await pulsar('Aceptar');
      expect(await errores()).toEqual(['Elige un municipio de la lista.']);

      await pulsar('Cancelar');

      expect(await textos()).toEqual(['', '', '']);
      expect(await errores()).toEqual([]);
      expect(url()).toBe('/territorios');
    });

    it('vuelve a lo último aceptado', async () => {
      await entrarConMunicipio('03005', '10');
      await elegirProvincia('Valencia/València', '46');
      await elegirMunicipio('València');
      await pulsar('Aceptar');
      await elegirMunicipio('Gandia');
      expect(estado()).toMatch(TEXTO_VALENCIA);

      await pulsar('Cancelar');

      expect(await textos()).toEqual(VALENCIA);
      expect(url()).toBe('/territorios?municipio=46250');
    });

    it('vuelve a lo último aceptado también desde otra comunidad, sin buscarlo otra vez', async () => {
      await entrarConMunicipio('46250', '10');
      await elegirComunidad('Región de Murcia', '14');
      await responderMunicipios('30');
      await elegirMunicipio('Yecla');
      expect(await textos()).toEqual(['Región de Murcia', 'Murcia', 'Yecla']);

      pulsarSinEsperar('Cancelar');
      await responderProvincias('10');
      await responderMunicipios('46');

      expect(await textos()).toEqual(VALENCIA);
      expect(estado()).toMatch(TEXTO_VALENCIA);
      expect(url()).toBe('/territorios?municipio=46250');
    });
  });

  describe('Limpiar', () => {
    /** Como recién abierta la página, y sin que haya salido ninguna petición. */
    async function esperarVacia() {
      http.expectNone(() => true);
      expect(await textos()).toEqual(['', '', '']);
      expect(await comunidad.isDisabled()).toBe(false);
      expect(await provincia.isDisabled()).toBe(true);
      expect(await municipio.isDisabled()).toBe(true);
      expect(await errores()).toEqual([]);
      expect(estado()).toMatch(TEXTO_VACIO);
      expect(url()).toBe('/territorios');
    }

    it('con un municipio aceptado, y después Cancelar no lo recupera', async () => {
      await entrarConMunicipio('46250', '10');
      await elegirComunidad('Región de Murcia', '14');
      await responderMunicipios('30');

      await pulsar('Limpiar');
      await esperarVacia();

      await elegirComunidad('Comunitat Valenciana', '10');
      await pulsar('Cancelar');
      await esperarVacia();
    });

    it('con un municipio aceptado y otro elegido sin aceptar', async () => {
      await entrarConMunicipio('46250', '10');
      await elegirMunicipio('Gandia');

      await pulsar('Limpiar');

      await esperarVacia();
    });

    it('a medias y con un error a la vista, sin nada en la URL', async () => {
      await entrar();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Alicante/Alacant', '03');
      await pulsar('Aceptar');
      expect(await errores()).toEqual(['Elige un municipio de la lista.']);

      await pulsar('Limpiar');

      await esperarVacia();
    });

    it('con un texto que no es de la lista en la comunidad', async () => {
      await entrar();
      await comunidad.enterText('zzz');
      await comunidad.blur();

      await pulsar('Limpiar');

      await esperarVacia();
    });

    it('en Murcia, donde la provincia se elige sola', async () => {
      await entrar();
      await elegirComunidad('Región de Murcia', '14');
      await responderMunicipios('30');
      await elegirMunicipio('Yecla');
      await pulsar('Aceptar');
      expect(url()).toBe('/territorios?municipio=30043');

      await pulsar('Limpiar');

      await esperarVacia();
    });

    it('con la búsqueda del municipio de la URL sin responder, que se cancela', async () => {
      await abrir('/territorios?municipio=46250');
      const busqueda = await peticion('/api/municipios/46250');

      pulsarSinEsperar('Limpiar');
      await vi.waitFor(() => expect(url()).toBe('/territorios'));
      TestBed.tick();

      expect(busqueda.cancelled).toBe(true);
      await buscarCampos();
      await esperarVacia();
    });

    it('con un municipio que no existe en la URL', async () => {
      await abrir('/territorios?municipio=99999');
      (await peticion('/api/municipios/99999')).flush(
        { title: 'Error', status: 404, detail: 'No existe' },
        { status: 404, statusText: 'Error' },
      );
      await buscarCampos();

      await pulsar('Limpiar');

      await esperarVacia();
    });

    it('sustituye la entrada del historial: Atrás lleva a lo anterior', async () => {
      TestBed.inject(Router).setUpLocationChangeListener();
      await entrar();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Valencia/València', '46');
      await elegirMunicipio('Gandia');
      await pulsar('Aceptar');
      await elegirMunicipio('València');
      await pulsar('Aceptar');
      expect(url()).toBe('/territorios?municipio=46250');

      await pulsar('Limpiar');
      await esperarVacia();
      TestBed.inject(Location).back();

      await vi.waitFor(() => expect(url()).toBe('/territorios?municipio=46131'));
      await responderProvincias('10');
      await responderMunicipios('46');
      expect(await textos()).toEqual(['Comunitat Valenciana', 'Valencia/València', 'Gandia']);
      expect(estado()).toMatch(/^Municipio elegido\s*Gandia\s*Valencia\/València · Comunitat Valenciana$/);
    });
  });

  describe('el texto del municipio elegido', () => {
    it('muestra el nombre natural recibido tanto en el campo como en el resultado', async () => {
      await entrarConMunicipio('30043', '14');

      expect(estado()).toMatch(/^Municipio elegido\s*Yecla\s*Murcia · Región de Murcia$/);
      expect(await comunidad.getValue()).toBe('Región de Murcia');
    });

    it('si falla la lista de comunidades, sale sin la comunidad y se completa al reintentar', async () => {
      pagina = await RouterTestingHarness.create('/territorios?municipio=46250');
      (await peticion('/api/comunidades')).flush(
        { title: 'Error', status: 500, detail: 'Fallo' },
        { status: 500, statusText: 'Error' },
      );
      await responder('/api/municipios/46250', {
        ...MUNICIPIOS['46'][1],
        provincia: '46',
        comunidad: '10',
      });
      await responderProvincias('10');
      await responderMunicipios('46');
      await buscarCampos();
      expect(estado()).toMatch(/^Municipio elegido\s*València\s*Valencia\/València$/);

      await elegirMunicipio('Gandia');
      await pulsar('Cancelar');
      expect(await municipio.getValue()).toBe('València');
      expect(url()).toBe('/territorios?municipio=46250');
      expect(estado()).toMatch(/^Municipio elegido\s*València\s*Valencia\/València$/);

      pulsarSinEsperar('Reintentar');
      await responder('/api/comunidades', COMUNIDADES);
      await pagina.fixture.whenStable();
      expect(estado()).toMatch(TEXTO_VALENCIA);
    });
  });

  describe('el municipio de la URL', () => {
    it('rellena los tres campos al entrar', async () => {
      await entrarConMunicipio('46250', '10');

      expect(await textos()).toEqual(VALENCIA);
      expect(estado()).toMatch(TEXTO_VALENCIA);
    });

    it.each([
      ['46999', 404],
      ['99999', 404],
      ['abc', 400],
    ])('si es %s, que no existe, quedan vacíos y sin error', async (codigo, status) => {
      await abrir(`/territorios?municipio=${codigo}`);
      const busqueda = await peticion(`/api/municipios/${codigo}`);
      busqueda.flush(
        { title: 'Error', status, detail: 'No vale' },
        { status, statusText: 'Error' },
      );
      await buscarCampos();
      expect(await textos()).toEqual(['', '', '']);
      expect(await errores()).toEqual([]);
      expect(estado()).toMatch(TEXTO_VACIO);

      // Tampoco es lo último aceptado.
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Alicante/Alacant', '03');
      await pulsar('Cancelar');
      expect(await textos()).toEqual(['', '', '']);
    });

    it('los campos lo siguen al ir atrás y adelante', async () => {
      // En la aplicación lo hace el router al arrancar.
      TestBed.inject(Router).setUpLocationChangeListener();
      await entrar();
      await elegirComunidad('Comunitat Valenciana', '10');
      await elegirProvincia('Valencia/València', '46');
      await elegirMunicipio('València');
      await pulsar('Aceptar');

      TestBed.inject(Location).back();
      await vi.waitFor(() => expect(url()).toBe('/territorios'));
      expect(await textos()).toEqual(['', '', '']);
      expect(estado()).toMatch(TEXTO_VACIO);

      TestBed.inject(Location).forward();
      await vi.waitFor(() => expect(url()).toBe('/territorios?municipio=46250'));
      await responderProvincias('10');
      await responderMunicipios('46');
      expect(await textos()).toEqual(VALENCIA);
      expect(estado()).toMatch(TEXTO_VALENCIA);
    });
  });
});
