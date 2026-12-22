import { afterNextRender, Component, computed, effect, inject, Injector, signal, Signal, untracked, viewChild } from '@angular/core';
import { disabled, form, FormField, FormRoot, maxLength, pattern, readonly, required, submit, TreeValidationResult, validate } from '@angular/forms/signals';
import { ErrorStateMatcher } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { firstValueFrom, take } from 'rxjs';

import { mensajesError, problemaConflicto } from '../../../../api/api';
import { MunicipioApi } from '../../../../api/municipio/municipio-api';
import type { MunicipioCompleto } from '../../../../api/municipio/municipio.model';
import { ProvinciaApi } from '../../../../api/provincia/provincia-api';
import { Autocompletado } from '../../../../shared/ui/componentes/autocompletado/autocompletado';
import { Avisos } from '../../../../shared/ui/componentes/aviso-exito/avisos';
import { MarcoDialogo } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';

export type ResultadoFormularioMunicipio = 'guardado' | 'borrado';
type Campo = 'nombre' | 'provincia' | 'sufijo';

/**
 * El código es el de la provincia seguido de un sufijo de tres cifras, que es lo único que se escribe. Al editar no
 * se puede cambiar, salvo que el municipio pase a otra provincia: entonces hay que escribir el de destino.
 */
@Component({
  imports: [Autocompletado, MarcoDialogo, FormField, FormRoot, MatFormField, MatHint, MatLabel, MatPrefix, MatInput, MatError],
  templateUrl: './formulario-municipio.html',
  styleUrl: '../formulario-dialogo.scss',
})
export class FormularioMunicipio {
  private readonly municipio = inject<MunicipioCompleto | null>(MAT_DIALOG_DATA);
  private readonly dialogo = inject<MatDialogRef<FormularioMunicipio, ResultadoFormularioMunicipio>>(MatDialogRef);
  private readonly api = inject(MunicipioApi);
  private readonly avisos = inject(Avisos);
  private readonly injector = inject(Injector);
  private readonly marco = viewChild.required(MarcoDialogo);

  protected readonly edicion = !!this.municipio;
  protected readonly datosIniciales = {
    nombre: this.municipio?.nombre ?? '',
    provincia: this.municipio?.provincia.codigo ?? '',
    sufijo: this.municipio?.codigo.slice(2) ?? '',
  };
  protected readonly datos = signal({ ...this.datosIniciales });
  protected readonly provincia = computed(() => this.datos().provincia);
  protected readonly conservaCodigo = computed(() => this.edicion && this.provincia() === this.datosIniciales.provincia);

  protected readonly recursoProvincias = inject(ProvinciaApi).getProvinciasConRecuento(signal(''));
  protected readonly provincias = computed(() => this.recursoProvincias.hasValue() ? this.recursoProvincias.value() : []);
  protected readonly erroresDeCarga = computed(() =>
    this.recursoProvincias.isLoading() ? [] : mensajesError(this.recursoProvincias.error()),
  );

  /** La de la provincia elegida: solo se enseña. Hasta que llega la lista se sabe la del municipio que se edita. */
  protected readonly comunidad = computed(() =>
    this.provincias().find(({ codigo }) => codigo === this.provincia())?.comunidad.nombre
      ?? (this.conservaCodigo() ? this.municipio?.comunidad.nombre : undefined),
  );

  protected readonly erroresGenerales = signal<readonly string[]>([]);
  private readonly camposConError = signal<readonly Campo[]>([]);
  /** El último nombre que el servidor ha rechazado por estar repetido, y la provincia en la que lo está. */
  private readonly nombreRepetido = signal<{ nombre: string; provincia: string; mensaje: string } | undefined>(undefined);

  protected readonly campos = form(this.datos, ruta => {
    required(ruta.nombre, { message: 'El nombre es obligatorio.' });
    pattern(ruta.nombre, /\S/, { message: 'El nombre es obligatorio.' });
    maxLength(ruta.nombre, 100, { message: 'El nombre no puede superar los 100 caracteres.' });
    // El nombre solo es único en su provincia. Como error del envío, seguiría puesto al elegir otra e impediría guardar.
    validate(ruta.nombre, ({ value, valueOf }) => {
      const repetido = this.nombreRepetido();
      return repetido && repetido.nombre === value() && repetido.provincia === valueOf(ruta.provincia)
        ? { kind: 'unicidad', message: repetido.mensaje }
        : undefined;
    });
    required(ruta.provincia, { message: 'Elige una provincia de la lista.' });
    disabled(ruta.sufijo, { when: ({ valueOf }) => !valueOf(ruta.provincia) });
    readonly(ruta.sufijo, { when: () => this.conservaCodigo() });
    required(ruta.sufijo, { message: 'Faltan las tres últimas cifras del código.' });
    pattern(ruta.sufijo, /^[0-9]{3}$/, { message: 'Escribe solo las tres últimas cifras.' });
  }, {
    submission: {
      action: () => this.guardar(),
      onInvalid: () => this.mostrarPrimerError(),
    },
  });

  /** Si solo hay una provincia, el autocompletado la elige solo en el alta: no es un cambio del usuario. */
  protected readonly estadoInicial = computed(() => {
    const provincias = this.provincias();
    const unica = !this.edicion && provincias.length === 1 ? provincias[0].codigo : undefined;
    return { ...this.datosIniciales, provincia: unica ?? this.datosIniciales.provincia, provinciaSinReconocer: false };
  });

  /** Con un texto que no es de la lista, el código es `''`, igual que en un alta sin tocar: hay que distinguirlos. */
  protected readonly estadoActual = computed(() => ({
    ...this.datos(),
    provinciaSinReconocer: !this.provincia() &&
      this.campos.provincia().errors().some(error => error.kind === 'noEstaEnLaLista'),
  }));

  protected readonly errorNombre = computed(() => this.errorDe('nombre'));
  protected readonly errorProvincia = computed(() => this.errorDe('provincia'));
  protected readonly errorSufijo = computed(() => this.errorDe('sufijo'));
  protected readonly matcherNombre = this.matcher(this.errorNombre);
  protected readonly matcherSufijo = this.matcher(this.errorSufijo);

  constructor() {
    // El sufijo es de una provincia: al cambiarla se vacía, y al volver a la original se repone el suyo.
    effect(() => {
      const { provincia, sufijo } = this.datosIniciales;
      const nuevo = this.provincia() === provincia ? sufijo : '';
      untracked(() => {
        this.campos.sufijo().value.set(nuevo);
        this.camposConError.update(campos => campos.filter(campo => campo !== 'sufijo'));
      });
    });
  }

  protected enviar(): Promise<boolean> {
    return submit(this.campos);
  }

  protected async borrar(): Promise<void> {
    const municipio = this.municipio;
    if (!municipio) {
      return;
    }
    await this.marco().ejecutar(async () => {
      this.erroresGenerales.set([]);
      try {
        await firstValueFrom(this.api.borrarMunicipio(municipio.codigo));
        this.terminar('borrado', 'Municipio borrado.');
      } catch (error) {
        this.erroresGenerales.set(mensajesError(error));
      }
    });
  }

  private async guardar(): Promise<TreeValidationResult> {
    return this.marco().ejecutar(async () => {
      this.erroresGenerales.set([]);
      const { nombre, provincia, sufijo } = this.datos();
      const codigo = provincia + sufijo;
      try {
        const peticion = this.municipio
          ? this.api.editarMunicipio(this.municipio.codigo, this.conservaCodigo() ? { nombre } : { codigo, nombre })
          : this.api.crearMunicipio({ codigo, nombre });
        await firstValueFrom(peticion);
        this.terminar('guardado', 'Municipio guardado.');
        return undefined;
      } catch (error) {
        const conflicto = problemaConflicto(error);
        const [mensaje] = mensajesError(error);
        if (conflicto?.tipo === 'unicidad' && conflicto.campo === 'nombre') {
          this.enfocarAlTerminar('nombre');
          this.nombreRepetido.set({ nombre, provincia, mensaje });
          return undefined;
        }
        if (conflicto?.tipo === 'unicidad') {
          this.enfocarAlTerminar('sufijo');
          return { fieldTree: this.campos.sufijo, kind: 'unicidad', message: mensaje };
        }
        this.erroresGenerales.set(mensajesError(error));
        return undefined;
      }
    });
  }

  /** Mientras se guarda los campos están deshabilitados. */
  private enfocarAlTerminar(campo: Campo): void {
    afterNextRender(() => this.campos[campo]().focusBoundControl(), { injector: this.injector });
  }

  private mostrarPrimerError(): void {
    this.erroresGenerales.set([]);
    const campos: readonly Campo[] = ['nombre', 'provincia', 'sufijo'];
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

  private terminar(resultado: ResultadoFormularioMunicipio, mensaje: string): void {
    this.dialogo.afterClosed().pipe(take(1)).subscribe(() => this.avisos.exito(mensaje));
    this.marco().cerrar(resultado);
  }
}
