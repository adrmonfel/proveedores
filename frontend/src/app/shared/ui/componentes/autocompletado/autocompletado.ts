import {
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  FormValueControl,
  ParseResult,
  transformedValue,
  ValidationError,
} from '@angular/forms/signals';
import { MatAutocomplete, MatAutocompleteTrigger, MatOption } from '@angular/material/autocomplete';
import { MatError, MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

import { Lupa } from '../lupa/lupa';

export interface Opcion {
  codigo: string;
  nombre: string;
}

/**
 * Un campo para elegir una opción de una lista, buscándola por su nombre. Se usa con `[formField]`
 * y su valor es el código de la opción, o `''`. Si lo escrito no es el nombre de ninguna, el campo
 * no es válido: da el error `noEstaEnLaLista`.
 */
@Component({
  imports: [
    Lupa,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatPrefix,
  ],
  selector: 'mf-autocompletado',
  styleUrl: './autocompletado.scss',
  templateUrl: './autocompletado.html',
})
export class Autocompletado implements FormValueControl<string> {
  readonly value = model('');
  /** Vacía mientras se carga: entonces se guarda el código aunque no se sepa su nombre. */
  readonly opciones = input.required<readonly Opcion[]>();
  readonly etiqueta = input.required<string>();
  readonly placeholder = input('');
  readonly mensajeNoEstaEnLaLista = input.required<string>();
  /** Si la lista se está cargando: bajo el campo sale «Cargando…», antes que el error. */
  readonly cargando = input(false);
  /** Si se especifica, el formulario decide cuándo mostrar el error de este campo. */
  readonly mostrarError = input<boolean | undefined>();

  // Las pone Signal Forms.
  readonly disabled = input(false);
  readonly required = input(false);
  readonly touched = input(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touch = output<void>();

  private readonly entrada = viewChild.required(MatInput);
  private readonly desplegable = viewChild.required(MatAutocompleteTrigger);
  private readonly opcionesDelPanel = viewChildren(MatOption);

  /** Lo que se ve en el campo. Al cambiarlo, cambia el código, y al revés. */
  protected readonly texto = transformedValue(this.value, {
    parse: (texto: string) => this.leer(texto),
    // Sin untracked, al cambiar la lista se borraría lo que se está escribiendo.
    format: (codigo) => untracked(() => this.nombreDe(codigo)),
  });

  private readonly filtro = signal('');
  private readonly escribiendo = signal(false);

  protected readonly opcionesFiltradas = computed(() => {
    const filtro = normalizar(this.filtro());
    return this.opciones().filter(({ nombre }) => normalizar(nombre).includes(filtro));
  });

  protected readonly mensajeError = computed(() => {
    const [error] = this.errors();
    if (this.cargando() || !error || !(this.mostrarError() ?? this.touched()) || this.escribiendo()) {
      return null;
    }
    return error.message ?? this.mensajeNoEstaEnLaLista();
  });

  constructor() {
    effect(() => {
      const codigo = this.value();
      const opciones = this.opciones();
      const disabled = this.disabled();
      untracked(() => {
        const elegirUnica = opciones.length === 1 && !codigo && !disabled && !this.escribiendo();
        if (elegirUnica) {
          this.value.set(opciones[0].codigo);
        } else {
          // Con otra lista, el código puede tener ya nombre, y lo escrito, ser el de una opción.
          this.texto.set(codigo ? this.nombreDe(codigo) : this.texto());
        }
      });
    });

    // matInput no ve los errores del campo de este componente: hay que decírselos.
    effect(() => {
      const entrada = this.entrada();
      entrada.errorState = this.mensajeError() !== null;
      entrada.stateChanges.next();
    });

    // Material solo marca la opción en la que se ha pulsado, no la del código puesto desde fuera.
    effect(() => {
      const codigo = this.value();
      for (const opcion of this.opcionesDelPanel()) {
        if (opcion.value === codigo) {
          opcion.select(false);
        } else {
          opcion.deselect(false);
        }
      }
    });
  }

  /** La llama Signal Forms para llevar el foco al campo. */
  focus(opciones?: FocusOptions): void {
    this.entrada().focus(opciones);
  }

  /** La llama Signal Forms en el `reset()` del campo. El texto ya lo repone `transformedValue`. */
  reset(): void {
    this.filtro.set('');
    this.escribiendo.set(false);
  }

  protected readonly nombreDe = (codigo: string): string =>
    this.opciones().find((opcion) => opcion.codigo === codigo)?.nombre ?? '';

  protected escribir(texto: string): void {
    this.escribiendo.set(true);
    this.filtro.set(texto);
    this.texto.set(texto);
  }

  /** Intro puede enviar el formulario sin salir del campo: entonces sí tiene que verse el error. */
  protected terminarDeEscribir(): void {
    this.escribiendo.set(false);
  }

  /** Material también lo cierra con Tab, pero no si se pulsa justo después de una letra. */
  protected cerrarPanel(): void {
    this.desplegable().closePanel();
  }

  protected alCerrar(enElCampo: boolean): void {
    // Si ninguna opción encaja, Material cierra el panel aunque se siga escribiendo. Quitar
    // entonces el filtro lo volvería a abrir con la lista entera.
    if (enElCampo && this.opcionesFiltradas().length === 0) {
      return;
    }
    this.filtro.set('');
    if (!enElCampo) {
      this.salir();
    }
  }

  protected alPerderElFoco(): void {
    // Al pulsar una opción se pierde el foco antes del clic. Con el panel abierto, se sale del
    // campo cuando se cierra.
    if (this.desplegable().panelOpen) {
      return;
    }
    // Sin opciones que encajen, el panel no se ve pero sigue ahí, y saldría al quitar el filtro.
    this.desplegable().closePanel();
    this.filtro.set('');
    this.salir();
  }

  private salir(): void {
    this.escribiendo.set(false);
    this.touch.emit();
  }

  private leer(texto: string): ParseResult<string> {
    const noEstaEnLaLista = { kind: 'noEstaEnLaLista', message: this.mensajeNoEstaEnLaLista() };
    const opciones = this.opciones();
    const codigo = this.value();

    if (codigo && texto === this.nombreDe(codigo)) {
      // Es el código que ya había. Hasta que llega la lista no se sabe si existe.
      const existe = opciones.length === 0 || opciones.some((opcion) => opcion.codigo === codigo);
      return existe ? {} : { error: noEstaEnLaLista };
    }
    if (texto === '') {
      return { value: '' };
    }
    const elegida = opciones.find((opcion) => opcion.nombre === texto);
    return elegida ? { value: elegida.codigo } : { value: '', error: noEstaEnLaLista };
  }
}

/**
 * Quita las mayúsculas y las tildes: «València» y «valencia» se buscan igual. La ñ se conserva como
 * letra propia: «Peña» y «Pena» son nombres distintos. Por eso se vuelve a juntar con su virgulilla: separada, un texto
 * acabado en «n» encontraría también la ñ.
 */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/(?<![nN])\p{M}|(?<=[nN])(?!\u0303)\p{M}/gu, '')
    .normalize('NFC')
    .toLowerCase();
}
