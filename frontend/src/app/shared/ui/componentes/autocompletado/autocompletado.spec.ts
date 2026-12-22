import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { Autocompletado, Opcion } from './autocompletado';

const COLORES: Opcion[] = [
  { codigo: '01', nombre: 'Añil' },
  { codigo: '02', nombre: 'Marrón' },
  { codigo: '03', nombre: 'Marrón claro' },
  { codigo: '04', nombre: 'Rojo' },
];
const SOLO_ROJO: Opcion[] = [{ codigo: '04', nombre: 'Rojo' }];
const NO_ESTA = 'Elige un color de la lista';

@Component({
  imports: [Autocompletado, FormField],
  template: `
    <mf-autocompletado
      [formField]="campos.color"
      [opciones]="opciones()"
      [cargando]="cargando()"
      etiqueta="Color"
      [placeholder]="ejemplo()"
      mensajeNoEstaEnLaLista="Elige un color de la lista"
    />
  `,
})
class Formulario {
  readonly opciones = signal<Opcion[]>(COLORES);
  readonly cargando = signal(false);
  readonly ejemplo = signal('Ej. Rojo');
  readonly obligatorio = signal(false);
  readonly desactivado = signal(false);
  readonly datos = signal({ color: '' });
  readonly campos = form(this.datos, (ruta) => {
    required(ruta.color, { message: 'Falta el color', when: () => this.obligatorio() });
    disabled(ruta.color, { when: () => this.desactivado() });
  });
}

describe('Autocompletado', () => {
  let fixture: ComponentFixture<Formulario>;
  let formulario: Formulario;
  let campo: MatAutocompleteHarness;
  let marco: MatFormFieldHarness;

  async function crear(
    inicio: { color?: string; opciones?: Opcion[]; desactivado?: boolean } = {},
  ) {
    fixture = TestBed.createComponent(Formulario);
    formulario = fixture.componentInstance;
    formulario.datos.set({ color: inicio.color ?? '' });
    formulario.opciones.set(inicio.opciones ?? COLORES);
    formulario.desactivado.set(inicio.desactivado ?? false);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    campo = await loader.getHarness(MatAutocompleteHarness);
    marco = await loader.getHarness(MatFormFieldHarness);
  }

  const codigo = () => formulario.datos().color;
  const estado = () => formulario.campos.color();
  const errores = () =>
    estado()
      .errors()
      .map((error) => error.kind);

  async function nombres() {
    const opciones = await campo.getOptions();
    return Promise.all(opciones.map((opcion) => opcion.getText()));
  }

  async function escribir(texto: string) {
    await campo.clear();
    await campo.enterText(texto);
    await panelAlDia();
  }

  // Cuando cambian sus opciones, Material abre o cierra el panel en un setTimeout, y los harness
  // no lo esperan.
  async function panelAlDia() {
    await fixture.whenStable();
    await new Promise((seguir) => setTimeout(seguir));
    await fixture.whenStable();
  }

  describe('la lista', () => {
    it('al entrar en el campo sale entera', async () => {
      await crear();
      await campo.focus();

      expect(await nombres()).toEqual(['Añil', 'Marrón', 'Marrón claro', 'Rojo']);
    });

    it('se filtra por una parte del nombre, sin mirar mayúsculas ni tildes', async () => {
      await crear();

      await escribir('RON');
      expect(await nombres()).toEqual(['Marrón', 'Marrón claro']);

      await escribir('AÑIL');
      expect(await nombres()).toEqual(['Añil']);

      await escribir('RRÓN C');
      expect(await nombres()).toEqual(['Marrón claro']);
    });

    it('encuentra artículos y variantes naturales y respeta el orden recibido', async () => {
      await crear({ opciones: [
        { codigo: '03', nombre: "l'Alfàs del Pi" },
        { codigo: '28', nombre: 'Las Rozas de Madrid' },
        { codigo: '46', nombre: 'Valencia/València' },
      ] });
      await campo.focus();
      expect(await nombres()).toEqual(["l'Alfàs del Pi", 'Las Rozas de Madrid', 'Valencia/València']);
      await escribir('las rozas');
      expect(await nombres()).toEqual(['Las Rozas de Madrid']);
      await escribir('valencia');
      expect(await nombres()).toEqual(['Valencia/València']);
      await escribir("l'alfas");
      expect(await nombres()).toEqual(["l'Alfàs del Pi"]);
    });

    it('ignora las tildes, pero no la ñ: es una letra propia', async () => {
      const lugares: Opcion[] = [
        { codigo: '01', nombre: 'Ávila' },
        { codigo: '02', nombre: 'Peña' },
        { codigo: '03', nombre: 'Pena' },
      ];

      await crear({ opciones: [lugares[0], lugares[1]] });
      await escribir('avila');
      expect(await nombres()).toEqual(['Ávila']);

      await escribir('peña');
      expect(await nombres()).toEqual(['Peña']);

      await crear({ opciones: [lugares[0], lugares[2]] });
      await escribir('peña');
      // Sin ninguna opción que encaje, el panel se cierra.
      expect(await campo.isOpen()).toBe(false);

      await crear({ opciones: [lugares[0], lugares[1]] });
      await escribir('pena');
      // Sin ninguna opción que encaje, el panel se cierra.
      expect(await campo.isOpen()).toBe(false);
    });

    it.each(['pen', 'PEN', 'Pén'])('un texto acabado en n no encuentra la ñ: %s', async (texto) => {
      await crear({ opciones: [
        { codigo: '01', nombre: 'Peña' },
        { codigo: '02', nombre: 'PEÑA' },
        { codigo: '03', nombre: 'Penàguila' },
      ] });
      await escribir(texto);
      expect(await nombres()).toEqual(['Penàguila']);
    });

    it('encuentra la ñ aunque la virgulilla llegue como un carácter aparte', async () => {
      await crear({ opciones: [{ codigo: '01', nombre: 'Peña' }, { codigo: '02', nombre: 'Pena' }] });
      await escribir('pen\u0303');
      expect(await nombres()).toEqual(['Peña']);
    });

    it('con algo elegido vuelve a salir entera, con su opción marcada', async () => {
      await crear();
      await escribir('roj');
      await campo.selectOption({ text: 'Rojo' });
      await campo.blur();

      await campo.focus();

      expect(await nombres()).toEqual(['Añil', 'Marrón', 'Marrón claro', 'Rojo']);
      const marcadas = await campo.getOptions({ isSelected: true });
      expect(await Promise.all(marcadas.map((opcion) => opcion.getText()))).toEqual(['Rojo']);
    });

    it('marca la opción del código que se pone desde fuera, no la que se pulsó antes', async () => {
      await crear();
      await campo.selectOption({ text: 'Rojo' });
      await campo.blur();
      formulario.datos.set({ color: '02' });

      await campo.focus();

      const marcadas = await campo.getOptions({ isSelected: true });
      expect(await Promise.all(marcadas.map((opcion) => opcion.getText()))).toEqual(['Marrón']);
    });
  });

  describe('el código', () => {
    it('guarda el código de la opción elegida y enseña su nombre', async () => {
      await crear();
      await campo.selectOption({ text: 'Marrón' });

      expect(codigo()).toBe('02');
      expect(await campo.getValue()).toBe('Marrón');
      expect(estado().touched()).toBe(false);
    });

    it('lo guarda también al escribir el nombre exacto', async () => {
      await crear();
      await escribir('Rojo');

      expect(codigo()).toBe('04');
      expect(estado().valid()).toBe(true);
    });

    it('lo quita en cuanto el texto deja de ser un nombre de la lista', async () => {
      await crear({ color: '04' });
      await escribir('Roj');

      expect(codigo()).toBe('');
      expect(await campo.getValue()).toBe('Roj');
    });

    it('con dos opciones del mismo nombre se queda la elegida', async () => {
      await crear({
        opciones: [
          { codigo: '07', nombre: 'Gris' },
          { codigo: '08', nombre: 'Gris' },
        ],
      });
      await campo.focus();
      await (await campo.getOptions())[1].click();
      await campo.blur();

      expect(codigo()).toBe('08');
      expect(errores()).toEqual([]);
    });
  });

  describe('la carga de la lista', () => {
    it('un código puesto antes de que llegue enseña su nombre al llegar', async () => {
      await crear({ color: '02', opciones: [] });
      await campo.focus();
      await campo.blur();

      expect(codigo()).toBe('02');
      expect(errores()).toEqual([]);
      expect(await marco.hasErrors()).toBe(false);

      formulario.opciones.set(COLORES);

      expect(await campo.getValue()).toBe('Marrón');
      expect(codigo()).toBe('02');
      expect(errores()).toEqual([]);
    });

    it('si se quita para volver a cargarla, no se pierde el código ni sale un error', async () => {
      await crear({ color: '02' });
      await campo.focus();
      await campo.blur();

      formulario.opciones.set([]);
      expect(await marco.hasErrors()).toBe(false);
      expect(codigo()).toBe('02');

      formulario.opciones.set([...COLORES]);
      expect(await campo.getValue()).toBe('Marrón');
      expect(codigo()).toBe('02');
      expect(errores()).toEqual([]);
    });

    it('si llega mientras se escribe, no borra el texto y lo busca en ella', async () => {
      await crear({ opciones: [] });
      await escribir('Roj');
      formulario.opciones.set(COLORES);
      await panelAlDia();

      expect(await campo.getValue()).toBe('Roj');
      expect(await nombres()).toEqual(['Rojo']);

      formulario.opciones.set([]);
      await escribir('Rojo');
      expect(codigo()).toBe('');
      formulario.opciones.set(COLORES);
      await fixture.whenStable();

      expect(codigo()).toBe('04');
      expect(errores()).toEqual([]);
    });

    it('un código que no está en ella no es válido, pero no se borra ni enseña el error solo', async () => {
      await crear({ color: '99' });

      expect(await campo.getValue()).toBe('');
      expect(codigo()).toBe('99');
      expect(errores()).toEqual(['noEstaEnLaLista']);
      expect(await marco.hasErrors()).toBe(false);

      estado().markAsTouched();
      expect(await marco.getTextErrors()).toEqual([NO_ESTA]);
    });
  });

  describe('la opción única', () => {
    it('se elige sola, sin marcar el campo como tocado', async () => {
      await crear({ opciones: [] });
      expect(codigo()).toBe('');

      formulario.opciones.set(SOLO_ROJO);

      expect(await campo.getValue()).toBe('Rojo');
      expect(codigo()).toBe('04');
      expect(estado().touched()).toBe(false);
      expect(await campo.isOpen()).toBe(false);
    });

    it('sustituye a un texto que no era de la lista anterior', async () => {
      await crear();
      await escribir('zzz');
      await campo.blur();

      formulario.opciones.set(SOLO_ROJO);

      expect(await campo.getValue()).toBe('Rojo');
      expect(codigo()).toBe('04');
      expect(await marco.hasErrors()).toBe(false);
    });

    it('con el campo desactivado no se elige hasta que se activa', async () => {
      await crear({ opciones: SOLO_ROJO, desactivado: true });

      expect(await campo.isDisabled()).toBe(true);
      expect(await campo.getValue()).toBe('');
      expect(codigo()).toBe('');

      formulario.desactivado.set(false);

      expect(await campo.getValue()).toBe('Rojo');
      expect(codigo()).toBe('04');
    });

    it('no cambia un código que ya estaba puesto', async () => {
      await crear({ color: '02', opciones: [] });
      formulario.opciones.set(SOLO_ROJO);
      await fixture.whenStable();

      expect(codigo()).toBe('02');
    });

    it('se puede borrar: no se vuelve a elegir mientras se escribe', async () => {
      await crear({ opciones: SOLO_ROJO });
      await campo.clear();

      expect(await campo.getValue()).toBe('');
      expect(codigo()).toBe('');
    });
  });

  describe('los errores', () => {
    it('un texto que no está en la lista da error al salir del campo', async () => {
      await crear();
      await escribir('zzz');
      await campo.blur();

      expect(errores()).toEqual(['noEstaEnLaLista']);
      expect(codigo()).toBe('');
      expect(estado().touched()).toBe(true);
      expect(await marco.getTextErrors()).toEqual([NO_ESTA]);
    });

    it('no salen mientras se escribe, aunque ninguna opción encaje', async () => {
      await crear();
      await escribir('zzz');

      expect(await campo.isOpen()).toBe(false);
      expect(await campo.isFocused()).toBe(true);
      expect(estado().valid()).toBe(false);
      expect(estado().touched()).toBe(false);
      expect(await marco.hasErrors()).toBe(false);
    });

    it('tampoco al volver a escribir en un campo del que ya se había salido', async () => {
      await crear();
      await escribir('zzz');
      await campo.blur();
      expect(await marco.hasErrors()).toBe(true);

      await escribir('zz');
      expect(await marco.hasErrors()).toBe(false);
    });

    it('con Intro sí salen, si el envío del formulario ha marcado el campo', async () => {
      await crear();
      await escribir('zzz');

      await (await campo.host()).dispatchEvent('keydown', { key: 'Enter' });
      estado().markAsTouched();

      expect(await campo.isFocused()).toBe(true);
      expect(await marco.getTextErrors()).toEqual([NO_ESTA]);
    });

    it('vacío y sin ser obligatorio, es válido', async () => {
      await crear({ color: '04' });
      await campo.clear();

      expect(codigo()).toBe('');
      expect(estado().valid()).toBe(true);
    });

    it('enseña los que pone el formulario, y con un texto, primero el suyo', async () => {
      await crear();
      formulario.obligatorio.set(true);
      expect(await marco.hasErrors()).toBe(false);

      estado().markAsTouched();
      expect(await marco.getTextErrors()).toEqual(['Falta el color']);

      await escribir('zzz');
      await campo.blur();
      expect(await marco.getTextErrors()).toEqual([NO_ESTA]);
    });

    it('el lector de pantalla sabe qué campo es, que es obligatorio y qué error tiene', async () => {
      await crear();
      formulario.obligatorio.set(true);
      await escribir('zzz');
      await campo.blur();

      expect(await marco.getLabel()).toContain('Color');
      const entrada = await campo.host();
      expect(await entrada.getAttribute('aria-required')).toBe('true');
      expect(await entrada.getAttribute('aria-invalid')).toBe('true');
      const error = (fixture.nativeElement as HTMLElement).querySelector('mat-error');
      expect(await entrada.getAttribute('aria-describedby')).toContain(error?.id);
    });
  });

  describe('el ejemplo y «Cargando…»', () => {
    const CARGANDO = 'Cargando…';
    const textoBajoElCampo = async () => {
      await fixture.whenStable();
      const hint = (fixture.nativeElement as HTMLElement).querySelector('mat-hint');
      return hint?.textContent?.trim() ?? null;
    };

    it('el ejemplo es opcional, el campo outline y la lupa decorativa', async () => {
      await crear();
      const pagina = fixture.nativeElement as HTMLElement;
      const entrada = pagina.querySelector('input');
      const lupa = pagina.querySelector('svg');
      expect(await marco.getAppearance()).toBe('outline');
      expect(entrada?.placeholder).toBe('Ej. Rojo');
      expect(await campo.getValue()).toBe('');
      expect(lupa?.getAttribute('aria-hidden')).toBe('true');
      expect(lupa?.getAttribute('focusable')).toBe('false');
      expect(lupa?.hasAttribute('tabindex')).toBe(false);

      formulario.ejemplo.set('');
      await fixture.whenStable();
      expect(entrada?.placeholder).toBe('');
      expect(codigo()).toBe('');
    });

    it('sin carga ni error no hay pista con el campo activo o desactivado', async () => {
      await crear();
      expect(await textoBajoElCampo()).toBeNull();

      formulario.desactivado.set(true);
      expect(await campo.isDisabled()).toBe(true);
      expect(await textoBajoElCampo()).toBeNull();
    });

    it('con un error muestra solo el error', async () => {
      await crear();
      await escribir('zzz');
      await campo.blur();

      expect(await marco.getTextErrors()).toEqual([NO_ESTA]);
      expect(await textoBajoElCampo()).toBeNull();
    });

    it('mientras carga sale «Cargando…» en lugar del error, y al acabar vuelve el que toque', async () => {
      await crear();
      await escribir('zzz');
      await campo.blur();
      formulario.cargando.set(true);

      expect(await marco.hasErrors()).toBe(false);
      expect(await textoBajoElCampo()).toBe(CARGANDO);

      formulario.cargando.set(false);
      expect(await marco.getTextErrors()).toEqual([NO_ESTA]);
      expect(await textoBajoElCampo()).toBeNull();

      await escribir('Roj');
      await campo.clear();
      await campo.blur();
      formulario.cargando.set(true);
      expect(await textoBajoElCampo()).toBe(CARGANDO);
      formulario.cargando.set(false);
      expect(await textoBajoElCampo()).toBeNull();
    });

    it('no es un status ni una opción', async () => {
      await crear();
      formulario.cargando.set(true);
      await campo.focus();

      expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')).toBeNull();
      expect(await nombres()).toEqual(['Añil', 'Marrón', 'Marrón claro', 'Rojo']);
    });

    it('el lector de pantalla lee la carga', async () => {
      await crear();
      formulario.cargando.set(true);
      await fixture.whenStable();
      const entrada = await campo.host();
      const hint = (fixture.nativeElement as HTMLElement).querySelector('mat-hint');

      expect(hint?.id).toBeTruthy();
      expect(await entrada.getAttribute('aria-describedby')).toContain(hint?.id);
    });
  });

  describe('lo que le pide el formulario', () => {
    it('con reset() vuelve al valor dado, sin el texto ni el error que tenía', async () => {
      await crear();
      await escribir('zzz');
      await campo.blur();

      estado().reset('');
      expect(await campo.getValue()).toBe('');
      expect(errores()).toEqual([]);
      expect(await marco.hasErrors()).toBe(false);

      estado().reset('02');
      expect(await campo.getValue()).toBe('Marrón');
    });

    it('lleva el foco al campo', async () => {
      await crear();
      estado().focusBoundControl();

      expect(await campo.isFocused()).toBe(true);
    });
  });
});
