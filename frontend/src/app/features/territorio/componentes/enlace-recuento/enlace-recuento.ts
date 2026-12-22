import { Component, computed, input } from '@angular/core';
import { MAT_TOOLTIP_DEFAULT_OPTIONS, MatTooltip, MatTooltipDefaultOptions } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';

/** Agrupa los miles igual que el pipe `number`. */
const formatoEntero = new Intl.NumberFormat('es-ES', { useGrouping: true });

const PALABRAS = {
  provincias: { singular: 'provincia', elSingular: 'la provincia', losPlural: 'las' },
  municipios: { singular: 'municipio', elSingular: 'el municipio', losPlural: 'los' },
};

const OPCIONES_AVISO: MatTooltipDefaultOptions = {
  position: 'above',
  showDelay: 300,
  hideDelay: 0,
  touchendHideDelay: 0,
  // Con el táctil activo, Material no dejaría desplazar la página arrastrando desde el enlace.
  touchGestures: 'off',
  // Si se pudiera entrar en el aviso, taparía el enlace de la fila de arriba.
  disableTooltipInteractivity: true,
};

/** El recuento de un listado, que lleva al listado de lo que cuenta filtrado por el territorio de su fila. */
@Component({
  selector: 'mf-enlace-recuento',
  imports: [MatTooltip, RouterLink],
  providers: [{ provide: MAT_TOOLTIP_DEFAULT_OPTIONS, useValue: OPCIONES_AVISO }],
  templateUrl: './enlace-recuento.html',
  styleUrl: './enlace-recuento.scss',
})
export class EnlaceRecuento {
  /** Qué se cuenta, que es también el listado al que lleva. */
  readonly de = input.required<'provincias' | 'municipios'>();
  readonly cantidad = input.required<number>();
  /** El parámetro del listado que filtra por el territorio. */
  readonly filtro = input.required<'comunidad' | 'provincia'>();
  readonly territorio = input.required<{ codigo: string; nombre: string }>();

  protected readonly cifra = computed(() => formatoEntero.format(this.cantidad()));
  protected readonly parametros = computed(() => ({ [this.filtro()]: this.territorio().codigo }));
  /** El nombre accesible. El número solo no dice adónde lleva si se lee fuera de la tabla. */
  protected readonly nombre = computed(() => {
    const cosa = this.cantidad() === 1 ? PALABRAS[this.de()].singular : this.de();
    return `${this.cifra()} ${cosa} de ${this.territorio().nombre}`;
  });
  protected readonly aviso = computed(() => {
    const { elSingular, losPlural } = PALABRAS[this.de()];
    // «Ver los 0 municipios» sonaría mal.
    const cifra = this.cantidad() === 0 ? '' : ` ${this.cifra()}`;
    const cuales = this.cantidad() === 1 ? elSingular : `${losPlural}${cifra} ${this.de()}`;
    return `Ver ${cuales} de ${this.territorio().nombre}`;
  });
}
