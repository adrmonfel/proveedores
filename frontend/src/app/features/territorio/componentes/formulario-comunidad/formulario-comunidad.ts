import { afterNextRender, Component, computed, inject, Injector, signal, Signal, viewChild } from '@angular/core';
import { form, FormField, FormRoot, maxLength, pattern, readonly, required, submit, TreeValidationResult } from '@angular/forms/signals';
import { ErrorStateMatcher } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { firstValueFrom, take } from 'rxjs';

import { mensajesError, problemaConflicto } from '../../../../api/api';
import { ComunidadApi } from '../../../../api/comunidad/comunidad-api';
import type { Comunidad } from '../../../../api/comunidad/comunidad.model';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { BloqueoBorrado, MarcoDialogo } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';

export type ResultadoFormularioComunidad = 'guardado' | 'borrado';
type Campo = 'codigo' | 'nombre';

@Component({
  imports: [MarcoDialogo, FormField, FormRoot, MatFormField, MatLabel, MatInput, MatError],
  templateUrl: './formulario-comunidad.html',
  styleUrl: '../formulario-dialogo.scss',
})
export class FormularioComunidad {
  private readonly comunidad = inject<Comunidad | null>(MAT_DIALOG_DATA);
  private readonly dialogo = inject<MatDialogRef<FormularioComunidad, ResultadoFormularioComunidad>>(MatDialogRef);
  private readonly api = inject(ComunidadApi);
  private readonly avisos = inject(Avisos);
  private readonly injector = inject(Injector);
  private readonly marco = viewChild.required(MarcoDialogo);

  protected readonly edicion = !!this.comunidad;
  protected readonly datosIniciales = {
    codigo: this.comunidad?.codigo ?? '',
    nombre: this.comunidad?.nombre ?? '',
  };
  protected readonly datos = signal({ ...this.datosIniciales });
  private readonly provincias = signal(this.comunidad?.provincias ?? 0);
  protected readonly bloqueoBorrado = computed<BloqueoBorrado | undefined>(() => {
    const provincias = this.provincias();
    if (!provincias) {
      return undefined;
    }
    const recuento = provincias === 1 ? '1 provincia' : `${provincias} provincias`;
    const { codigo, nombre } = this.datosIniciales;
    return {
      mensaje: `${nombre} no se puede borrar porque tiene ${recuento}. Para borrarla, primero borra ${provincias === 1 ? 'su provincia o trasládala' : 'sus provincias o trasládalas'} a otra comunidad autónoma.`,
      destino: {
        texto: `Ver ${provincias === 1 ? 'la provincia' : 'las provincias'} de ${nombre}`,
        url: `/territorios/provincias?comunidad=${codigo}`,
      },
    };
  });

  protected readonly erroresGenerales = signal<readonly string[]>([]);
  private readonly camposConError = signal<readonly Campo[]>([]);

  protected readonly campos = form(this.datos, ruta => {
    required(ruta.codigo, { message: 'El código es obligatorio.' });
    pattern(ruta.codigo, /^[0-9]{2}$/, { message: 'El código de comunidad autónoma son dos cifras.' });
    readonly(ruta.codigo, { when: () => this.edicion });
    required(ruta.nombre, { message: 'El nombre es obligatorio.' });
    pattern(ruta.nombre, /\S/, { message: 'El nombre es obligatorio.' });
    maxLength(ruta.nombre, 100, { message: 'El nombre no puede superar los 100 caracteres.' });
  }, {
    submission: {
      action: () => this.guardar(),
      onInvalid: () => this.mostrarPrimerError(),
    },
  });

  protected readonly errorCodigo = computed(() => this.errorDe('codigo'));
  protected readonly errorNombre = computed(() => this.errorDe('nombre'));
  protected readonly matcherCodigo = this.matcher(this.errorCodigo);
  protected readonly matcherNombre = this.matcher(this.errorNombre);

  protected enviar(): Promise<boolean> {
    return submit(this.campos);
  }

  protected async borrar(): Promise<void> {
    await this.marco().ejecutar(async () => {
      this.erroresGenerales.set([]);
      try {
        await firstValueFrom(this.api.borrarComunidad(this.datosIniciales.codigo));
        this.terminar('borrado', 'Comunidad autónoma borrada.');
      } catch (error) {
        const conflicto = problemaConflicto(error);
        if (conflicto?.tipo === 'dependencias' && conflicto.dependiente === 'provincias') {
          this.provincias.set(conflicto.cantidad);
          const bloqueo = this.bloqueoBorrado();
          if (bloqueo) {
            this.marco().mostrarBloqueo(bloqueo);
          }
        } else {
          this.erroresGenerales.set(mensajesError(error));
        }
      }
    });
  }

  private async guardar(): Promise<TreeValidationResult> {
    return this.marco().ejecutar(async () => {
      this.erroresGenerales.set([]);
      const { codigo, nombre } = this.datos();
      try {
        const peticion = this.edicion
          ? this.api.editarComunidad(this.datosIniciales.codigo, { nombre })
          : this.api.crearComunidad({ codigo, nombre });
        await firstValueFrom(peticion);
        this.terminar('guardado', 'Comunidad autónoma guardada.');
        return undefined;
      } catch (error) {
        const conflicto = problemaConflicto(error);
        if (conflicto?.tipo === 'unicidad') {
          const campo = conflicto.campo;
          afterNextRender(() => this.campos[campo]().focusBoundControl(), { injector: this.injector });
          return { fieldTree: this.campos[campo], kind: 'unicidad', message: mensajesError(error)[0] };
        }
        this.erroresGenerales.set(mensajesError(error));
        return undefined;
      }
    });
  }

  private mostrarPrimerError(): void {
    this.erroresGenerales.set([]);
    const campos: readonly Campo[] = ['codigo', 'nombre'];
    const campo = campos.find(nombre => this.campos[nombre]().invalid());
    this.camposConError.set(campos.filter(nombre => this.campos[nombre]().invalid()));
    if (campo) {
      this.campos[campo]().focusBoundControl();
    }
  }

  private errorDe(campo: Campo): string | undefined {
    const errores = this.campos[campo]().errors();
    const servidor = errores.find(error => error.kind === 'unicidad');
    return servidor?.message ?? (this.camposConError().includes(campo) ? errores[0]?.message : undefined);
  }

  private matcher(error: Signal<string | undefined>): ErrorStateMatcher {
    return { isErrorState: () => !!error(), isSignalErrorState: () => !!error() };
  }

  private terminar(resultado: ResultadoFormularioComunidad, mensaje: string): void {
    this.dialogo.afterClosed().pipe(take(1)).subscribe(() => this.avisos.exito(mensaje));
    this.marco().cerrar(resultado);
  }
}
