import { NgTemplateOutlet } from '@angular/common';
import { afterRenderEffect, Component, computed, contentChild, ElementRef, input, output, signal, TemplateRef, viewChild } from '@angular/core';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

import { Lupa } from '../lupa/lupa';

export interface FiltroTabla {
  id: string;
  etiqueta: string;
}

export interface PaginacionTabla {
  /** La primera página es la 1. */
  pagina: number;
  tamano: number;
  total: number;
  /** Cantidad real de elementos que se muestran en la página. */
  elementos: number;
}

const formatoEntero = new Intl.NumberFormat('es-ES', { useGrouping: true });

/** Tarjeta para listados. El contenido tabular se proporciona en un ng-template. */
@Component({
  selector: 'mf-tarjeta-tabla',
  imports: [NgTemplateOutlet, Lupa, MatFormField, MatLabel, MatPrefix, MatInput],
  templateUrl: './tarjeta-tabla.html',
  styleUrl: './tarjeta-tabla.scss',
  host: { class: 'c-panel' },
})
export class TarjetaTabla {
  /** Todavía no hay nada que enseñar. */
  readonly cargando = input(false);
  /** Se sigue viendo lo anterior mientras llega lo nuevo, como al buscar o cambiar de página. */
  readonly actualizando = input(false);
  readonly errores = input<readonly string[]>([]);
  readonly vacia = input(false);
  readonly mensajeVacio = input('No hay resultados.');
  /** Si no se proporciona, no se muestra el buscador. */
  readonly busqueda = input<string | undefined>();
  readonly etiquetaBusqueda = input('Buscar');
  readonly filtros = input<readonly FiltroTabla[]>([]);
  readonly paginacion = input<PaginacionTabla | undefined>();

  readonly reintentar = output<void>();
  readonly busquedaChange = output<string>();
  readonly quitarFiltro = output<string>();
  readonly paginaChange = output<number>();

  private readonly campoBusqueda = viewChild<ElementRef<HTMLInputElement>>('campoBusqueda');
  private readonly anterior = viewChild<ElementRef<HTMLButtonElement>>('anterior');
  private readonly siguiente = viewChild<ElementRef<HTMLButtonElement>>('siguiente');
  private readonly botonReintentar = viewChild<ElementRef<HTMLButtonElement>>('botonReintentar');
  /** El botón de la paginación pulsado, hasta que llega la página y se comprueba que conserva el foco. */
  private readonly pulsado = signal<HTMLButtonElement | null>(null);

  protected readonly contenido = contentChild.required(TemplateRef);
  protected readonly intervalo = computed(() => {
    const pagina = this.paginacion();
    if (!pagina) {
      return '';
    }
    const total = formatoEntero.format(pagina.total);
    if (pagina.elementos === 0) {
      return `0 de ${total}`;
    }
    const primero = (pagina.pagina - 1) * pagina.tamano + 1;
    const ultimo = primero + pagina.elementos - 1;
    return `${formatoEntero.format(primero)}–${formatoEntero.format(ultimo)} de ${total}`;
  });

  constructor() {
    // En la primera y en la última página, o si falla, el botón pulsado ya no puede tener el foco: pasa a otro.
    afterRenderEffect(() => {
      const pulsado = this.pulsado();
      this.paginacion();
      if (!pulsado || this.cargando() || this.actualizando()) {
        return;
      }
      const activo = document.activeElement;
      if (activo !== pulsado && activo !== document.body) {
        this.pulsado.set(null);
      } else if (!pulsado.isConnected || pulsado.disabled) {
        this.pulsado.set(null);
        const candidatos = [this.anterior(), this.siguiente(), this.botonReintentar()].map(boton => boton?.nativeElement);
        candidatos.find(boton => boton && !boton.disabled)?.focus();
      }
    });
  }

  protected cambiarPagina(pagina: number, boton: HTMLButtonElement): void {
    if (this.actualizando()) {
      return;
    }
    this.pulsado.set(boton);
    this.paginaChange.emit(pagina);
  }

  protected borrarBusqueda(): void {
    // Este enlace desaparece con el estado vacío.
    this.campoBusqueda()?.nativeElement.focus();
    this.busquedaChange.emit('');
  }
}
