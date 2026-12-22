import { afterNextRender, Component, computed, inject, Injector, signal, Signal, viewChild } from '@angular/core';
import { form, FormField, FormRoot, maxLength, pattern, readonly, required, submit, TreeValidationResult } from '@angular/forms/signals';
import { ErrorStateMatcher } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { firstValueFrom, take } from 'rxjs';

import { mensajesError, problemaConflicto } from '../../../../api/api';
import { ComunidadApi } from '../../../../api/comunidad/comunidad-api';
import { ProvinciaApi } from '../../../../api/provincia/provincia-api';
import type { ProvinciaDetalle } from '../../../../api/provincia/provincia.model';
import { Autocompletado, Opcion } from '../../../../shared/ui/componentes/autocompletado/autocompletado';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { BloqueoBorrado, MarcoDialogo } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';

export type ResultadoFormularioProvincia = 'guardado' | 'borrado';
type Campo = 'codigo' | 'nombre' | 'comunidad';

@Component({
  imports: [Autocompletado, MarcoDialogo, FormField, FormRoot, MatFormField, MatLabel, MatInput, MatError],
  templateUrl: './formulario-provincia.html',
  styleUrl: '../formulario-dialogo.scss',
})
export class FormularioProvincia {
  private readonly provincia = inject<ProvinciaDetalle | null>(MAT_DIALOG_DATA);
  private readonly dialogo = inject<MatDialogRef<FormularioProvincia, ResultadoFormularioProvincia>>(MatDialogRef);
  private readonly api = inject(ProvinciaApi);
  private readonly avisos = inject(Avisos);
  private readonly injector = inject(Injector);
  private readonly marco = viewChild.required(MarcoDialogo);

  protected readonly edicion = !!this.provincia;
  protected readonly datosIniciales = {
    codigo: this.provincia?.codigo ?? '',
    nombre: this.provincia?.nombre ?? '',
    comunidad: this.provincia?.comunidad.codigo ?? '',
  };
  protected readonly datos = signal({ ...this.datosIniciales });
  private readonly municipios = signal(this.provincia?.municipios ?? 0);
  protected readonly bloqueoBorrado = computed<BloqueoBorrado | undefined>(() => {
    const municipios = this.municipios();
    if (!municipios) {
      return undefined;
    }
    const recuento = municipios === 1 ? '1 municipio' : `${municipios} municipios`;
    const { codigo, nombre } = this.datosIniciales;
    return {
      mensaje: `${nombre} no se puede borrar porque tiene ${recuento}. Para borrarla, primero borra ${municipios === 1 ? 'su municipio o trasládalo' : 'sus municipios o trasládalos'} a otra provincia.`,
      destino: {
        texto: `Ver ${municipios === 1 ? 'el municipio' : 'los municipios'} de ${nombre}`,
        url: `/territorios/municipios?provincia=${codigo}`,
      },
    };
  });

  protected readonly recursoComunidades = inject(ComunidadApi).getComunidades();
  protected readonly comunidades = computed<readonly Opcion[]>(() =>
    this.recursoComunidades.hasValue() ? this.recursoComunidades.value() : [],
  );
  protected readonly erroresDeCarga = computed(() =>
    this.recursoComunidades.isLoading() ? [] : mensajesError(this.recursoComunidades.error()),
  );

  protected readonly erroresGenerales = signal<readonly string[]>([]);
  private readonly camposConError = signal<readonly Campo[]>([]);

  protected readonly campos = form(this.datos, ruta => {
    required(ruta.codigo, { message: 'El código es obligatorio.' });
    pattern(ruta.codigo, /^[0-9]{2}$/, { message: 'El código de provincia son dos cifras.' });
    readonly(ruta.codigo, { when: () => this.edicion });
    required(ruta.nombre, { message: 'El nombre es obligatorio.' });
    pattern(ruta.nombre, /\S/, { message: 'El nombre es obligatorio.' });
    maxLength(ruta.nombre, 100, { message: 'El nombre no puede superar los 100 caracteres.' });
    required(ruta.comunidad, { message: 'Elige una comunidad autónoma de la lista.' });
  }, {
    submission: {
      action: () => this.guardar(),
      onInvalid: () => this.mostrarPrimerError(),
    },
  });

  /** Si solo hay una comunidad, el autocompletado la elige solo en el alta: no es un cambio del usuario. */
  protected readonly estadoInicial = computed(() => {
    const comunidades = this.comunidades();
    const unica = !this.edicion && comunidades.length === 1 ? comunidades[0].codigo : undefined;
    return { ...this.datosIniciales, comunidad: unica ?? this.datosIniciales.comunidad, comunidadSinReconocer: false };
  });

  /** Con un texto que no es de la lista, el código es `''`, igual que en un alta sin tocar: hay que distinguirlos. */
  protected readonly estadoActual = computed(() => ({
    ...this.datos(),
    comunidadSinReconocer: !this.datos().comunidad &&
      this.campos.comunidad().errors().some(error => error.kind === 'noEstaEnLaLista'),
  }));

  protected readonly errorCodigo = computed(() => this.errorDe('codigo'));
  protected readonly errorNombre = computed(() => this.errorDe('nombre'));
  protected readonly errorComunidad = computed(() => this.errorDe('comunidad'));
  protected readonly matcherCodigo = this.matcher(this.errorCodigo);
  protected readonly matcherNombre = this.matcher(this.errorNombre);

  protected enviar(): Promise<boolean> {
    return submit(this.campos);
  }

  protected async borrar(): Promise<void> {
    await this.marco().ejecutar(async () => {
      this.erroresGenerales.set([]);
      try {
        await firstValueFrom(this.api.borrarProvincia(this.datosIniciales.codigo));
        this.terminar('borrado', 'Provincia borrada.');
      } catch (error) {
        const conflicto = problemaConflicto(error);
        if (conflicto?.tipo === 'dependencias' && conflicto.dependiente === 'municipios') {
          this.municipios.set(conflicto.cantidad);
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
      const { codigo, nombre, comunidad } = this.datos();
      try {
        const peticion = this.edicion
          ? this.api.editarProvincia(this.datosIniciales.codigo, { nombre, comunidad })
          : this.api.crearProvincia({ codigo, nombre, comunidad });
        await firstValueFrom(peticion);
        this.terminar('guardado', 'Provincia guardada.');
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
    const campos: readonly Campo[] = ['codigo', 'nombre', 'comunidad'];
    const invalidos = campos.filter(nombre => this.campos[nombre]().invalid());
    this.camposConError.set(invalidos);
    if (invalidos.length) {
      this.campos[invalidos[0]]().focusBoundControl();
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

  private terminar(resultado: ResultadoFormularioProvincia, mensaje: string): void {
    this.dialogo.afterClosed().pipe(take(1)).subscribe(() => this.avisos.exito(mensaje));
    this.marco().cerrar(resultado);
  }
}
