import { afterRenderEffect, Component, computed, DestroyRef, effect, ElementRef, inject, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';

import { mensajesError } from '../../../../api/api';
import { ComunidadApi } from '../../../../api/comunidad/comunidad-api';
import { MunicipioApi } from '../../../../api/municipio/municipio-api';
import type { MunicipioCompleto, PaginaMunicipios } from '../../../../api/municipio/municipio.model';
import { ProvinciaApi } from '../../../../api/provincia/provincia-api';
import { OPCIONES_DIALOGO_FORMULARIO } from '../../../../shared/ui/componentes/marco-dialogo/marco-dialogo';
import { FiltroTabla, PaginacionTabla, TarjetaTabla } from '../../../../shared/ui/componentes/tarjeta-tabla/tarjeta-tabla';
import { FormularioMunicipio, ResultadoFormularioMunicipio } from '../../componentes/formulario-municipio/formulario-municipio';
import { variantes } from '../variantes';

/** Lo que se espera sin que se escriba nada antes de buscar. */
const ESPERA_BUSQUEDA_MS = 300;
/** La última página que admite la API, que es un entero de 32 bits. */
const PAGINA_MAXIMA = 2 ** 31 - 1;
/** Distingue las navegaciones que hace esta página de las del navegador y los enlaces. */
const NAVEGACION_PROPIA = Symbol('navegación del listado de municipios');

interface Consulta {
  busqueda: string;
  comunidad: string;
  provincia: string;
  pagina: number;
}

/**
 * La búsqueda, los filtros y la página están en la URL: `/territorios/municipios?busqueda=peña&provincia=46&pagina=2`.
 * Quitar un filtro o cambiar de página añade una entrada al historial. Buscar cambia la que hay, para que escribir no
 * lo llene.
 */
@Component({
  imports: [TarjetaTabla],
  templateUrl: './territorio-municipios.html',
  styleUrl: '../territorio-listado.scss',
})
export class TerritorioMunicipios {
  private readonly dialogo = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly botonNuevo = viewChild.required<ElementRef<HTMLButtonElement>>('botonNuevo');
  protected readonly variantes = variantes;

  private readonly parametros = toSignal(this.ruta.queryParamMap, { requireSync: true });
  private readonly busqueda = computed(() => sinBlancos(this.parametros().get('busqueda') ?? ''));
  private readonly comunidad = computed(() => this.parametros().get('comunidad') ?? '');
  private readonly provincia = computed(() => this.parametros().get('provincia') ?? '');
  private readonly pagina = computed(() => {
    const pagina = this.parametros().get('pagina') ?? '';
    return /^\d+$/.test(pagina) ? Math.min(Math.max(Number(pagina), 1), PAGINA_MAXIMA) : 1;
  });

  /** Lo escrito en el buscador que aún no está en la URL. */
  private readonly sinAplicar = signal<string | undefined>(undefined);
  protected readonly texto = computed(() => this.sinAplicar() ?? this.busqueda());
  private espera?: ReturnType<typeof setTimeout>;

  private readonly recurso = inject(MunicipioApi)
    .getMunicipiosPaginados(this.busqueda, this.comunidad, this.provincia, this.pagina);
  private readonly respuesta = computed(() => this.recurso.hasValue() ? this.recurso.value() : undefined);
  /** La página de la URL o, si queda detrás de la última, la última. */
  private readonly paginaExistente = computed(() => {
    const respuesta = this.respuesta();
    return respuesta ? Math.min(this.pagina(), ultimaPagina(respuesta)) : this.pagina();
  });
  private readonly pendiente = computed(() => this.recurso.isLoading() || this.paginaExistente() !== this.pagina());

  /**
   * Al buscar o cambiar de página se conserva lo anterior hasta que llega lo nuevo, para no parpadear. Al cambiar de
   * filtro o tras un error, no.
   */
  private readonly visible = linkedSignal<
    { respuesta?: PaginaMunicipios; filtros: string; fallo: boolean }, PaginaMunicipios | undefined
  >({
    source: () => ({
      respuesta: this.paginaExistente() === this.pagina() ? this.respuesta() : undefined,
      filtros: JSON.stringify([this.comunidad(), this.provincia()]),
      fallo: !!this.recurso.error(),
    }),
    computation: ({ respuesta, filtros, fallo }, previo) =>
      respuesta ?? (fallo || filtros !== previo?.source.filtros ? undefined : previo.value),
  });
  protected readonly municipios = computed(() => this.visible()?.elementos ?? []);
  protected readonly errores = computed(() => this.recurso.isLoading() ? [] : mensajesError(this.recurso.error()));
  protected readonly cargando = computed(() => this.pendiente() && !this.visible());
  /** Se ve lo de la consulta anterior. Al recargar la misma no, porque el recurso conserva su valor. */
  protected readonly actualizando = computed(() => !!this.visible() && this.visible() !== this.respuesta());
  protected readonly paginacion = computed<PaginacionTabla | undefined>(() => {
    const visible = this.visible();
    return visible?.total ? { ...visible, elementos: visible.elementos.length } : undefined;
  });
  protected readonly mensajeVacio = computed(() => {
    if (this.busqueda()) {
      return `Ningún municipio coincide con «${this.busqueda()}».`;
    }
    if (this.comunidad() && this.provincia()) {
      return 'No hay municipios que cumplan los dos filtros.';
    }
    if (this.provincia()) {
      return 'Esta provincia no tiene municipios.';
    }
    return this.comunidad() ? 'Esta comunidad autónoma no tiene municipios.' : 'No hay municipios.';
  });

  // Las listas dan el nombre de los filtros también cuando no hay ningún municipio.
  private readonly recursoComunidades = inject(ComunidadApi).getComunidades(computed(() => !!this.comunidad()));
  private readonly recursoProvincias = inject(ProvinciaApi)
    .getProvinciasConRecuento(signal(''), computed(() => !!this.provincia()));
  protected readonly filtros = computed<readonly FiltroTabla[]>(() => [
    ...(this.comunidad() ? [{ id: 'comunidad', etiqueta: this.nombreComunidad() }] : []),
    ...(this.provincia() ? [{ id: 'provincia', etiqueta: this.nombreProvincia() }] : []),
  ]);
  private readonly nombreComunidad = computed(() => nombreFiltro(
    this.comunidad(), 'Comunidad autónoma', this.recursoComunidades, this.municipios().map(m => m.comunidad),
  ));
  private readonly nombreProvincia = computed(() => nombreFiltro(
    this.provincia(), 'Provincia', this.recursoProvincias, this.municipios().map(m => m.provincia),
  ));

  /** El botón que abrió el último diálogo cerrado, hasta comprobar que sigue en la página. */
  private readonly disparadorPendiente = signal<HTMLButtonElement | null>(null);

  constructor() {
    // Corrige en la URL una página que no existe, por estar mal escrita o porque ya no hay tantas.
    effect(() => {
      const pagina = this.paginaExistente();
      if ((this.parametros().get('pagina') ?? '1') !== String(pagina)) {
        untracked(() => void this.navegar({ pagina }, true));
      }
    });
    // Al ir atrás o pulsar un enlace manda la URL: se olvida lo que se estaba escribiendo.
    this.router.events.pipe(takeUntilDestroyed()).subscribe(evento => {
      if (evento instanceof NavigationStart && this.router.currentNavigation()?.extras.info !== NAVEGACION_PROPIA) {
        clearTimeout(this.espera);
        this.sinAplicar.set(undefined);
      }
    });
    this.destroyRef.onDestroy(() => clearTimeout(this.espera));
    // Un municipio que ya no sale en la página se lleva el foco con su fila: pasa a un botón estable.
    afterRenderEffect(() => {
      const disparador = this.disparadorPendiente();
      if (!disparador || this.pendiente()) {
        return;
      }
      this.disparadorPendiente.set(null);
      if (!disparador.isConnected && document.activeElement === document.body) {
        this.botonNuevo().nativeElement.focus();
      }
    });
  }

  protected escribir(texto: string): void {
    clearTimeout(this.espera);
    this.sinAplicar.set(texto);
    if (texto) {
      this.espera = setTimeout(() => this.buscar(), ESPERA_BUSQUEDA_MS);
    } else {
      this.buscar();
    }
  }

  protected irAPagina(pagina: number): void {
    if (this.sinAplicar() === undefined) {
      void this.navegar({ pagina });
    } else {
      // La página pedida era de la búsqueda anterior.
      this.buscar();
    }
  }

  protected quitarFiltro(id: string): void {
    // La ✕ desaparece con el filtro: el foco pasa a un botón estable.
    this.botonNuevo().nativeElement.focus();
    void this.consultar({ [id]: '' });
  }

  protected reintentar(): void {
    this.recurso.reload();
    for (const lista of [this.recursoComunidades, this.recursoProvincias]) {
      if (lista.error()) {
        lista.reload();
      }
    }
  }

  protected abrir(municipio: MunicipioCompleto | null, disparador: HTMLButtonElement): void {
    if (this.dialogo.getDialogById('formulario-municipio')) {
      return;
    }
    disparador.focus();
    this.dialogo.open<FormularioMunicipio, MunicipioCompleto | null, ResultadoFormularioMunicipio>(FormularioMunicipio, {
      ...OPCIONES_DIALOGO_FORMULARIO,
      id: 'formulario-municipio',
      data: municipio,
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(resultado => {
      this.disparadorPendiente.set(disparador);
      if (resultado) {
        this.recurso.reload();
      }
    });
  }

  private buscar(): void {
    if (sinBlancos(this.texto()) === this.busqueda()) {
      this.sinAplicar.set(undefined);
    } else {
      void this.consultar({}, true);
    }
  }

  /** Cambia la búsqueda o los filtros, y por eso vuelve a la primera página. Aplica también lo que se haya escrito. */
  private async consultar(cambios: Partial<Consulta>, sustituir = false): Promise<void> {
    clearTimeout(this.espera);
    const texto = this.texto();
    await this.navegar({ busqueda: sinBlancos(texto), ...cambios, pagina: 1 }, sustituir);
    // Mientras tanto se ha podido seguir escribiendo.
    this.sinAplicar.update(actual => actual === texto ? undefined : actual);
  }

  private navegar(cambios: Partial<Consulta>, sustituir = false): Promise<boolean> {
    const consulta: Consulta = {
      busqueda: this.busqueda(),
      comunidad: this.comunidad(),
      provincia: this.provincia(),
      pagina: this.pagina(),
      ...cambios,
    };
    return this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams: {
        busqueda: consulta.busqueda || null,
        comunidad: consulta.comunidad || null,
        provincia: consulta.provincia || null,
        pagina: consulta.pagina > 1 ? consulta.pagina : null,
      },
      replaceUrl: sustituir,
      info: NAVEGACION_PROPIA,
    });
  }
}

/** Un texto en blanco es como no buscar. Los demás conservan sus espacios, que también se buscan. */
function sinBlancos(texto: string): string {
  return texto.trim() ? texto : '';
}

function ultimaPagina({ total, tamano }: PaginaMunicipios): number {
  return Math.max(1, Math.ceil(total / tamano));
}

interface Territorio {
  codigo: string;
  nombre: string;
}

/** El código solo se enseña si no se puede saber el nombre: no existe o ha fallado la lista. */
function nombreFiltro(
  codigo: string,
  tipo: string,
  lista: { hasValue(): boolean; value(): readonly Territorio[] | undefined; isLoading(): boolean },
  vistos: readonly Territorio[],
): string {
  const conocidos = [...(lista.hasValue() ? lista.value() ?? [] : []), ...vistos];
  return conocidos.find(territorio => territorio.codigo === codigo)?.nombre
    ?? (lista.isLoading() ? tipo : `${tipo} ${codigo}`);
}
