import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  MatDialogActions,
  MatDialogConfig,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { Router } from '@angular/router';
import { filter, take } from 'rxjs';

/** Opciones para abrir un componente de formulario que contenga mf-marco-dialogo. */
export const OPCIONES_DIALOGO_FORMULARIO: MatDialogConfig = {
  disableClose: true,
  closeOnNavigation: false,
  restoreFocus: true,
  autoFocus: 'first-tabbable',
  panelClass: 'mf-dialogo-formulario',
  backdropClass: 'mf-dialogo-formulario-fondo',
  // Al abrirse, el diálogo crece desde el 80 %. Material mide entonces la lupa de los campos y, como la ve más pequeña,
  // pone la etiqueta encima. Con '0ms' se conserva la animación de cierre; con 0 se quitarían las dos.
  enterAnimationDuration: '0ms',
  width: 'var(--mf-dialogo-ancho)',
  maxWidth: '100vw',
  height: 'var(--mf-dialogo-alto)',
  maxHeight: 'var(--mf-dialogo-alto-maximo)',
};

export interface BloqueoBorrado {
  mensaje: string;
  destino?: { texto: string; url: string };
}

type Vista = 'edicion' | 'borrado' | 'bloqueo' | 'descarte';

/** Marco de un formulario pequeño. Las confirmaciones sustituyen su contenido visible. */
@Component({
  selector: 'mf-marco-dialogo',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions],
  templateUrl: './marco-dialogo.html',
  styleUrl: './marco-dialogo.scss',
})
export class MarcoDialogo {
  private readonly dialogo = inject(MatDialogRef);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly encabezado = viewChild.required<ElementRef<HTMLElement>>('encabezado');

  readonly titulo = input.required<string>();
  readonly edicion = input(false);
  readonly nombreEntidad = input('');
  readonly mensajeBorrado = input('Esta acción no se puede deshacer.');
  /** Valores de los campos del formulario, que deben ser escalares. */
  readonly datosIniciales = input.required<object>();
  readonly datosActuales = input.required<object>();
  readonly bloqueoBorrado = input<BloqueoBorrado | undefined>();
  readonly errores = input<readonly string[]>([]);

  readonly guardar = output<void>();
  readonly borrar = output<void>();

  readonly modificado = computed(() => {
    const inicial = Object.entries(this.datosIniciales());
    const actual = this.datosActuales() as Record<string, unknown>;
    return inicial.length !== Object.keys(actual).length || inicial.some(([campo, valor]) =>
      !Object.hasOwn(actual, campo) || !Object.is(valor, actual[campo]),
    );
  });

  private readonly operando = signal(false);
  readonly pendiente = this.operando.asReadonly();
  protected readonly vista = signal<Vista>('edicion');
  protected readonly tituloVista = computed(() => {
    switch (this.vista()) {
      case 'edicion': return this.titulo();
      case 'borrado': return `¿Borrar ${this.nombreEntidad()}?`;
      case 'bloqueo': return 'No se puede borrar';
      case 'descarte': return 'Tienes cambios sin guardar';
    }
  });
  protected readonly bloqueo = signal<BloqueoBorrado | undefined>(undefined);
  private salidaPendiente?: () => void;

  constructor() {
    this.dialogo.backdropClick().pipe(takeUntilDestroyed()).subscribe(() => this.solicitarCierre());
    // El CDK envía la tecla a la superposición superior: si está abierto un autocompletado,
    // Material cierra primero su lista. El siguiente Esc llega a este diálogo.
    this.dialogo.keydownEvents().pipe(
      filter(evento => (evento.key === 'Escape' || evento.keyCode === 27) &&
        !evento.altKey && !evento.ctrlKey && !evento.metaKey && !evento.shiftKey),
      takeUntilDestroyed(),
    ).subscribe(evento => {
      evento.preventDefault();
      this.solicitarCierre();
    });
  }

  /** Ejecuta una mutación una sola vez mientras está pendiente. La página trata el error. */
  async ejecutar<T>(operacion: () => Promise<T>): Promise<T | undefined> {
    if (this.pendiente()) {
      return;
    }
    this.operando.set(true);
    try {
      return await operacion();
    } finally {
      this.operando.set(false);
    }
  }

  /** Un 409 puede descubrir dependientes que el formulario desconocía. */
  mostrarBloqueo(bloqueo: BloqueoBorrado): void {
    this.bloqueo.set(bloqueo);
    this.cambiarVista('bloqueo');
  }

  /** Cierre tras una mutación correcta, con el resultado que recibe quien abrió el diálogo. */
  cerrar(resultado?: unknown): void {
    this.dialogo.close(resultado);
  }

  protected solicitarCierre(): void {
    if (this.pendiente()) {
      return;
    }
    if (this.vista() === 'descarte') {
      this.volver();
      return;
    }
    this.solicitarSalida(() => this.cerrar());
  }

  protected solicitarBorrado(): void {
    if (this.pendiente() || !this.edicion()) {
      return;
    }
    const bloqueo = this.bloqueoBorrado();
    if (bloqueo) {
      this.mostrarBloqueo(bloqueo);
    } else {
      this.cambiarVista('borrado');
    }
  }

  protected navegar(evento: MouseEvent, destino: string): void {
    // Con un modificador el navegador abre el enlace en otra pestaña y el diálogo se queda como está.
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }
    evento.preventDefault();
    this.solicitarSalida(() => {
      this.dialogo.afterClosed().pipe(take(1)).subscribe(() => void this.router.navigateByUrl(destino));
      this.cerrar();
    });
  }

  protected volver(): void {
    if (this.pendiente()) {
      return;
    }
    this.salidaPendiente = undefined;
    this.cambiarVista('edicion');
  }

  protected descartar(): void {
    if (this.pendiente()) {
      return;
    }
    const salida = this.salidaPendiente;
    this.salidaPendiente = undefined;
    salida?.();
  }

  private solicitarSalida(salida: () => void): void {
    if (this.pendiente()) {
      return;
    }
    if (this.modificado()) {
      this.salidaPendiente = salida;
      this.cambiarVista('descarte');
    } else {
      salida();
    }
  }

  private cambiarVista(vista: Vista): void {
    this.vista.set(vista);
    // El botón o campo que tenía el foco deja de verse. El título anuncia la vista nueva.
    afterNextRender(() => this.encabezado().nativeElement.focus(), { injector: this.injector });
  }
}
