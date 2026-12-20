import { Component, computed, effect, inject, input, model, untracked } from '@angular/core';
import {
  disabled,
  form,
  FormField,
  FormValueControl,
  required,
  transformedValue,
} from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { mensajesError } from '../../../../api/api';
import { ComunidadApi } from '../../../../api/comunidad/comunidad-api';
import { MunicipioApi } from '../../../../api/municipio/municipio-api';
import { ProvinciaApi } from '../../../../api/provincia/provincia-api';
import {
  Autocompletado,
  Opcion,
} from '../../../../shared/ui/componentes/autocompletado/autocompletado';

const NINGUNO = {
  comunidad: '',
  provincia: '',
  municipio: '',
  /** El municipio puesto desde fuera del que aún no se sabe la comunidad. */
  buscado: '',
  /** La comunidad de la que es la provincia. Si no es la elegida, hay que vaciar lo demás. */
  comunidadDeLaProvincia: '',
};

/** Un municipio con los nombres de su provincia y de su comunidad, tal como los da el INE. */
export interface MunicipioElegido extends Opcion {
  provincia: string;
  /** No se sabe si ha fallado la lista de comunidades. */
  comunidad: string | undefined;
}

/**
 * Los tres campos para elegir un municipio: primero la comunidad autónoma, después la provincia y
 * después el municipio. Se usa con `[formField]` y su valor es solo el código del municipio, o `''`
 * si falta algo por elegir.
 *
 * - El formulario que lo use tiene que poner `required` en su campo: así sabe que falta.
 * - Al enviar ese formulario sale el error del primer campo que falta, porque los siguientes están
 *   desactivados.
 * - Para volver a un valor anterior hay que usar `reset(valor)`. Con la provincia ya elegida y sin
 *   municipio el valor sigue siendo `''`, y poner otra vez `''` no cambiaría nada.
 * - Si le ponen un código que no existe, lo quita y deja los tres campos vacíos.
 */
@Component({
  imports: [Autocompletado, FormField, MatButton],
  selector: 'mlt-selector-municipio',
  styleUrl: './selector-municipio.scss',
  templateUrl: './selector-municipio.html',
})
export class SelectorMunicipio implements FormValueControl<string> {
  readonly value = model('');

  // Las pone Signal Forms. No hay `touch`: si salir de un campo marcara el del formulario, al
  // enviarlo no cambiaría nada y aquí no se sabría que hay que enseñar los errores.
  readonly disabled = input(false);
  readonly touched = input(false);

  /**
   * La comunidad de cada municipio que ya se ha visto elegido. Con ella, `reset()` no tiene que
   * volver a buscarlo, que vaciaría los campos un momento.
   */
  private readonly comunidadesVistas = new Map<string, string>();

  /** Los códigos de los tres campos. Al cambiarlos, cambia el valor, y al revés. */
  private readonly codigos = transformedValue(this.value, {
    parse: ({ municipio }: typeof NINGUNO) => ({ value: municipio }),
    format: (municipio) => this.codigosDe(municipio),
  });

  protected readonly campos = form(this.codigos, (ruta) => {
    disabled(ruta, { when: () => this.disabled() });
    disabled(ruta.provincia, { when: ({ valueOf }) => !valueOf(ruta.comunidad) });
    disabled(ruta.municipio, {
      when: ({ valueOf }) => !valueOf(ruta.comunidad) || !valueOf(ruta.provincia),
    });
    required(ruta.comunidad, { message: 'Elige una comunidad autónoma de la lista' });
    required(ruta.provincia, { message: 'Elige una provincia de la lista' });
    required(ruta.municipio, { message: 'Elige un municipio de la lista' });
  });

  private readonly comunidad = computed(() => this.codigos().comunidad);
  private readonly provincia = computed(() => this.codigos().provincia);
  private readonly municipio = computed(() => this.codigos().municipio);

  private readonly municipioApi = inject(MunicipioApi);

  protected readonly recursoComunidades = inject(ComunidadApi).getComunidades();
  protected readonly comunidades = computed<readonly Opcion[]>(() =>
    this.recursoComunidades.hasValue() ? this.recursoComunidades.value() : [],
  );

  /** El código del municipio dice su provincia, pero no su comunidad: hay que preguntarla. */
  private readonly recursoBuscado = this.municipioApi.getMunicipio(
    computed(() => this.codigos().buscado),
  );

  protected readonly recursoProvincias = inject(ProvinciaApi).getProvincias(this.comunidad);
  protected readonly provincias = computed<readonly Opcion[]>(() =>
    this.recursoProvincias.hasValue() ? this.recursoProvincias.value() : [],
  );

  // Solo se piden los municipios de una provincia de la lista, que es la de la comunidad elegida.
  protected readonly recursoMunicipios = this.municipioApi.getMunicipios(
    computed(() => (esta(this.provincia(), this.provincias()) ? this.provincia() : '')),
  );
  protected readonly municipios = computed<readonly Opcion[]>(() =>
    this.recursoMunicipios.hasValue() ? this.recursoMunicipios.value() : [],
  );

  /**
   * El municipio elegido, con los nombres de su provincia y de su comunidad, sacados de las listas
   * ya cargadas. No lo hay hasta que llegan las de municipios y provincias; la comunidad es
   * `undefined` si falta su lista.
   */
  readonly elegido = computed<MunicipioElegido | undefined>(() => {
    const opcion = this.municipios().find(({ codigo }) => codigo === this.municipio());
    const provincia = this.provincias().find(({ codigo }) => codigo === this.provincia());
    if (!opcion || !provincia) {
      return undefined;
    }
    const comunidad = this.comunidades().find(({ codigo }) => codigo === this.comunidad());
    return { ...opcion, provincia: provincia.nombre, comunidad: comunidad?.nombre };
  });

  /** Solo puede pasar con un código puesto desde fuera: en los campos se elige de la lista. */
  private readonly noExiste = computed(() =>
    [400, 404].includes(this.recursoBuscado.statusCode() ?? 0),
  );

  /** Las peticiones que han fallado. Lo siguen siendo mientras se repiten. */
  protected readonly cargasFallidas = computed(() =>
    [
      this.recursoComunidades,
      this.recursoBuscado,
      this.recursoProvincias,
      this.recursoMunicipios,
    ].filter((recurso) => recurso.error() && !(recurso === this.recursoBuscado && this.noExiste())),
  );
  // Sin repetidos: si el servidor está parado, fallan dos a la vez por lo mismo.
  protected readonly erroresDeCarga = computed(() => [
    ...new Set(
      this.cargasFallidas()
        .filter((recurso) => !recurso.isLoading())
        .flatMap((recurso) => mensajesError(recurso.error())),
    ),
  ]);

  constructor() {
    // Al cambiar de comunidad se vacían la provincia y el municipio. Mientras se busca la de un
    // municipio puesto desde fuera las dos están vacías, y no se toca nada. Va antes que el de la
    // búsqueda: si el usuario elige una sin esperarla, manda la suya.
    effect(() => {
      const { comunidad, comunidadDeLaProvincia } = this.codigos();
      if (comunidad === comunidadDeLaProvincia) {
        return;
      }
      untracked(() => {
        this.codigos.update((codigos) => ({
          ...codigos,
          buscado: '',
          comunidadDeLaProvincia: comunidad,
        }));
        this.campos.provincia().reset('');
        this.campos.municipio().reset('');
      });
    });

    // Al cambiar de provincia se vacía el municipio. Con reset() se borra también un texto que no
    // era de la lista, que ya tenía el código vacío.
    effect(() => {
      const provincia = this.provincia();
      untracked(() => {
        const municipio = this.municipio();
        if (!municipio || provinciaDe(municipio) !== provincia) {
          this.campos.municipio().reset('');
        }
      });
    });

    // Ha llegado la comunidad del municipio buscado.
    effect(() => {
      if (!this.recursoBuscado.hasValue()) {
        return;
      }
      const { comunidad } = this.recursoBuscado.value();
      untracked(() =>
        this.codigos.update((codigos) => ({
          ...codigos,
          comunidad,
          buscado: '',
          comunidadDeLaProvincia: comunidad,
        })),
      );
    });

    effect(() => {
      if (this.noExiste()) {
        untracked(() => this.campos().reset(NINGUNO));
      }
    });

    effect(() => {
      const elegido = this.elegido();
      if (elegido) {
        this.comunidadesVistas.set(elegido.codigo, this.codigos().comunidadDeLaProvincia);
      }
    });

    // Al enviar el formulario se enseñan los errores de los tres campos. La provincia y el
    // municipio se pueden activar o vaciar después, y entonces hay que volver a marcarlos.
    effect(() => {
      if (!this.touched()) {
        return;
      }
      const { comunidad, provincia, municipio } = this.campos;
      for (const campo of [comunidad(), provincia(), municipio()]) {
        if (!campo.disabled() && !campo.touched()) {
          campo.markAsTouched();
        }
      }
    });
  }

  /** La llama Signal Forms para llevar el foco al campo: va al primero que falta. */
  focus(opciones?: FocusOptions): void {
    const { comunidad, provincia, municipio } = this.campos;
    const campo = !this.comunidad() ? comunidad : !this.provincia() ? provincia : municipio;
    campo().focusBoundControl(opciones);
  }

  /** La llama Signal Forms en el `reset()` del campo. Los códigos los repone `transformedValue`. */
  reset(): void {
    this.campos().reset();
  }

  protected reintentar(): void {
    for (const recurso of this.cargasFallidas()) {
      recurso.reload();
    }
  }

  /** Los de un municipio puesto desde fuera. Si no se sabe su comunidad, queda por buscar. */
  private codigosDe(municipio: string): typeof NINGUNO {
    const comunidad = this.comunidadesVistas.get(municipio) ?? '';
    return {
      comunidad,
      provincia: provinciaDe(municipio),
      municipio,
      buscado: comunidad ? '' : municipio,
      comunidadDeLaProvincia: comunidad,
    };
  }
}

/** Las dos primeras cifras del código de un municipio son las de su provincia. */
function provinciaDe(municipio: string): string {
  return municipio.slice(0, 2);
}

function esta(codigo: string, opciones: readonly Opcion[]): boolean {
  return opciones.some((opcion) => opcion.codigo === codigo);
}
