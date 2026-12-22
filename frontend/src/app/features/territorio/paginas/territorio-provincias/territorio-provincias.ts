import { afterRenderEffect, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';

import { mensajesError } from '../../../../api/api';
import { ComunidadApi } from '../../../../api/comunidad/comunidad-api';
import { ProvinciaApi } from '../../../../api/provincia/provincia-api';
import type { ProvinciaDetalle } from '../../../../api/provincia/provincia.model';
import { OPCIONES_DIALOGO_FORMULARIO } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';
import { FiltroTabla, TarjetaTabla } from '../../../../shared/ui/componentes/tarjeta-tabla/tarjeta-tabla';
import { EnlaceRecuento } from '../../componentes/enlace-recuento/enlace-recuento';
import { FormularioProvincia, ResultadoFormularioProvincia } from '../../componentes/formulario-provincia/formulario-provincia';
import { variantes } from '../variantes';

/** El filtro por comunidad está en la URL: `/territorios/provincias?comunidad=10`. */
@Component({
  imports: [EnlaceRecuento, TarjetaTabla],
  templateUrl: './territorio-provincias.html',
  styleUrl: '../territorio-listado.scss',
})
export class TerritorioProvincias {
  private readonly dialogo = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly botonNueva = viewChild.required<ElementRef<HTMLButtonElement>>('botonNueva');
  protected readonly variantes = variantes;

  private readonly parametros = toSignal(this.ruta.queryParamMap, { requireSync: true });
  private readonly comunidad = computed(() => this.parametros().get('comunidad') ?? '');
  private readonly hayFiltro = computed(() => this.comunidad() !== '');

  protected readonly recurso = inject(ProvinciaApi).getProvinciasConRecuento(this.comunidad);
  protected readonly provincias = computed(() => this.recurso.hasValue() ? this.recurso.value() : []);
  protected readonly errores = computed(() => this.recurso.isLoading() ? [] : mensajesError(this.recurso.error()));
  // Al recargar se conservan la tabla y el foco. Al cambiar de filtro el recurso pierde su valor, y se ve la carga.
  protected readonly cargando = computed(() => this.recurso.isLoading() && !this.recurso.hasValue());
  protected readonly mensajeVacio = computed(() =>
    this.hayFiltro() ? 'Esta comunidad autónoma no tiene provincias.' : 'No hay provincias.',
  );

  // Dan el nombre del filtro también cuando la comunidad no tiene provincias.
  private readonly recursoComunidades = inject(ComunidadApi).getComunidades(this.hayFiltro);
  protected readonly filtros = computed<readonly FiltroTabla[]>(() =>
    this.hayFiltro() ? [{ id: 'comunidad', etiqueta: this.nombreFiltro() }] : [],
  );
  private readonly nombreFiltro = computed(() => {
    const codigo = this.comunidad();
    const comunidades = this.recursoComunidades.hasValue() ? this.recursoComunidades.value() : [];
    const comunidad = comunidades.find(c => c.codigo === codigo)
      ?? this.provincias().find(p => p.comunidad.codigo === codigo)?.comunidad;
    if (comunidad) {
      return comunidad.nombre;
    }
    // El código solo se enseña si no se puede saber el nombre: no existe o ha fallado la lista.
    return this.recursoComunidades.isLoading() ? 'Comunidad autónoma' : `Comunidad autónoma ${codigo}`;
  });

  /** El botón que abrió el último diálogo cerrado, hasta comprobar que sigue en la página. */
  private readonly disparadorPendiente = signal<HTMLButtonElement | null>(null);

  constructor() {
    // Una provincia borrada, o trasladada fuera del filtro, se lleva el foco con su fila: pasa a un botón estable.
    afterRenderEffect(() => {
      const disparador = this.disparadorPendiente();
      if (!disparador || this.recurso.isLoading()) {
        return;
      }
      this.disparadorPendiente.set(null);
      if (!disparador.isConnected && document.activeElement === document.body) {
        this.botonNueva().nativeElement.focus();
      }
    });
  }

  protected abrir(provincia: ProvinciaDetalle | null, disparador: HTMLButtonElement): void {
    if (this.dialogo.getDialogById('formulario-provincia')) {
      return;
    }
    disparador.focus();
    this.dialogo.open<FormularioProvincia, ProvinciaDetalle | null, ResultadoFormularioProvincia>(FormularioProvincia, {
      ...OPCIONES_DIALOGO_FORMULARIO,
      id: 'formulario-provincia',
      data: provincia,
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(resultado => {
      this.disparadorPendiente.set(disparador);
      if (resultado) {
        this.recurso.reload();
      }
    });
  }

  protected quitarFiltro(): void {
    // La ✕ desaparece con el filtro: el foco pasa a un botón estable.
    this.botonNueva().nativeElement.focus();
    void this.router.navigate([], { relativeTo: this.ruta, queryParams: {} });
  }

  protected reintentar(): void {
    this.recurso.reload();
    if (this.recursoComunidades.error()) {
      this.recursoComunidades.reload();
    }
  }
}
