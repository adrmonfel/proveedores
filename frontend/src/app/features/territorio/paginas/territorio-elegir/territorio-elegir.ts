import {
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

import { ActivatedRoute, Router } from '@angular/router';
import { nombreNatural } from '../../../../shared/common/nombre-natural/nombre-natural';
import {
  MunicipioElegido,
  SelectorMunicipio,
} from '../../componentes/selector-municipio/selector-municipio';

/**
 * Página de muestra, para ver y probar `mf-selector-municipio`. Se retira cuando llegue el
 * registro de clientes. El municipio aceptado se guarda en la URL: `/territorios?municipio=46250`.
 */
@Component({
  imports: [FormField, FormRoot, SelectorMunicipio],
  templateUrl: './territorio-elegir.html',
  styleUrl: './territorio-elegir.scss',
})
export class TerritorioElegir {
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly parametros = toSignal(this.ruta.queryParamMap, { requireSync: true });
  private readonly codigoDeLaUrl = computed(() => this.parametros().get('municipio') ?? '');

  private readonly datos = signal({ municipio: '' });
  protected readonly campos = form(this.datos, (ruta) => required(ruta.municipio), {
    submission: {
      action: () => this.aceptar(),
      onInvalid: () => this.selector()?.mostrarErrores(),
    },
  });

  private readonly selector = viewChild(SelectorMunicipio);

  /** El municipio de la URL. No lo hay hasta que el componente lo encuentra, ni si no existe. */
  protected readonly aceptado = linkedSignal<
    { codigo: string; elegido: MunicipioElegido | undefined },
    MunicipioElegido | undefined
  >({
    source: () => ({ codigo: this.codigoDeLaUrl(), elegido: this.selector()?.elegido() }),
    // Se conserva aunque después se elija otro en los campos, hasta que cambie la URL.
    computation: ({ codigo, elegido }, anterior) =>
      [elegido, anterior?.value].find((municipio) => municipio?.codigo === codigo),
  });

  /** Nombre del municipio y su localización: sin la comunidad si no se sabe. */
  protected readonly municipioAceptado = computed(() => {
    const municipio = this.aceptado();
    if (!municipio) {
      return undefined;
    }
    const { nombre, provincia, comunidad } = municipio;
    return {
      nombre: nombreNatural(nombre),
      localizacion: comunidad === undefined
        ? nombreNatural(provincia)
        : `${nombreNatural(provincia)} · ${nombreNatural(comunidad)}`,
    };
  });

  constructor() {
    // Al entrar, y también con los botones de atrás y adelante del navegador.
    effect(() => {
      const codigo = this.codigoDeLaUrl();
      untracked(() => this.campos.municipio().reset(codigo));
    });
  }

  protected cancelar(): void {
    // Si la lista aún no ha llegado no se sabe si el de la URL existe, y se deja como está.
    const sinComprobar = this.datos().municipio === this.codigoDeLaUrl();
    this.campos
      .municipio()
      .reset(sinComprobar ? this.codigoDeLaUrl() : (this.aceptado()?.codigo ?? ''));
  }

  protected async limpiar(): Promise<void> {
    // Sin el reset, si la URL ya estaba vacía no cambia nada y los campos no se vacían.
    await this.router.navigate([], { relativeTo: this.ruta, queryParams: {}, replaceUrl: true });
    this.campos.municipio().reset('');
  }

  private async aceptar(): Promise<void> {
    await this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams: { municipio: this.datos().municipio },
    });
    // El municipio aceptado vuelve a ser el valor de partida del formulario.
    this.campos.municipio().reset();
  }
}
