import { Component, computed, DestroyRef, inject, viewChild, ElementRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';

import { mensajesError } from '../../../../api/api';
import { ComunidadApi } from '../../../../api/comunidad/comunidad-api';
import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import { OPCIONES_DIALOGO_FORMULARIO } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';
import { TarjetaTabla } from '../../../../shared/ui/componentes/tarjeta-tabla/tarjeta-tabla';
import { EnlaceRecuento } from '../../componentes/enlace-recuento/enlace-recuento';
import { FormularioComunidad, ResultadoFormularioComunidad } from '../../componentes/formulario-comunidad/formulario-comunidad';

@Component({
  imports: [EnlaceRecuento, TarjetaTabla],
  templateUrl: './territorio-comunidades.html',
  styleUrl: '../territorio-listado.scss',
})
export class TerritorioComunidades {
  private readonly dialogo = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly botonNueva = viewChild.required<ElementRef<HTMLButtonElement>>('botonNueva');
  protected readonly recurso = inject(ComunidadApi).getComunidades();
  protected readonly comunidades = computed(() => this.recurso.hasValue() ? this.recurso.value() : []);
  protected readonly errores = computed(() => this.recurso.isLoading() ? [] : mensajesError(this.recurso.error()));
  // Durante la recarga se conserva la tabla anterior y el foco de sus acciones.
  protected readonly cargando = computed(() => this.recurso.isLoading() && !this.recurso.hasValue());

  protected abrir(comunidad: Comunidad | null, disparador: HTMLButtonElement): void {
    if (this.dialogo.getDialogById('formulario-comunidad')) {
      return;
    }
    disparador.focus();
    this.dialogo.open<FormularioComunidad, Comunidad | null, ResultadoFormularioComunidad>(FormularioComunidad, {
      ...OPCIONES_DIALOGO_FORMULARIO,
      id: 'formulario-comunidad',
      data: comunidad,
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(resultado => {
      if (resultado) {
        if (resultado === 'borrado') {
          this.botonNueva().nativeElement.focus();
        }
        this.recurso.reload();
      }
    });
  }
}
