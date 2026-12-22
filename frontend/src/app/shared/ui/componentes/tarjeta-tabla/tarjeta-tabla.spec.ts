import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FiltroTabla, PaginacionTabla, TarjetaTabla } from './tarjeta-tabla';

@Component({
  imports: [TarjetaTabla],
  template: `
    <mf-tarjeta-tabla
      [cargando]="cargando()"
      [actualizando]="actualizando()"
      [errores]="errores()"
      [vacia]="vacia()"
      [mensajeVacio]="mensajeVacio()"
      [busqueda]="busqueda()"
      etiquetaBusqueda="Buscar municipio"
      [filtros]="filtros()"
      [paginacion]="paginacion()"
      (busquedaChange)="cambioBusqueda($event)"
      (quitarFiltro)="quitarFiltro($event)"
      (paginaChange)="cambioPagina($event)"
      (reintentar)="reintentar()"
    >
      <ng-template>
        <table class="c-tabla" aria-label="Territorios">
          <thead><tr><th scope="col">Nombre</th><th scope="col">Provincia</th></tr></thead>
          <tbody><tr><th scope="row"><button type="button">Yecla</button></th><td>Murcia</td></tr></tbody>
        </table>
      </ng-template>
    </mf-tarjeta-tabla>
  `,
})
class Listado {
  readonly cargando = signal(false);
  readonly actualizando = signal(false);
  readonly errores = signal<readonly string[]>([]);
  readonly vacia = signal(false);
  readonly mensajeVacio = signal('No hay resultados.');
  readonly busqueda = signal<string | undefined>(undefined);
  readonly filtros = signal<readonly FiltroTabla[]>([]);
  readonly paginacion = signal<PaginacionTabla | undefined>(undefined);
  readonly cambioBusqueda = vi.fn<(busqueda: string) => void>();
  readonly quitarFiltro = vi.fn<(id: string) => void>();
  readonly cambioPagina = vi.fn<(pagina: number) => void>();
  readonly reintentar = vi.fn<() => void>();
}

describe('TarjetaTabla', () => {
  let fixture: ComponentFixture<Listado>;
  let listado: Listado;
  let pagina: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Listado);
    listado = fixture.componentInstance;
    pagina = fixture.nativeElement;
    await repintar();
  });

  async function repintar() {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function boton(texto: string): HTMLButtonElement {
    const encontrado = Array.from(pagina.querySelectorAll('button')).find(b => b.textContent?.trim() === texto);
    if (!encontrado) {
      throw new Error(`No está el botón ${texto}`);
    }
    return encontrado;
  }

  it('presenta la tabla semántica y usa el panel común sin controles opcionales', () => {
    expect(pagina.querySelector('mf-tarjeta-tabla')?.classList.contains('c-panel')).toBe(true);
    expect(pagina.querySelector('table[aria-label="Territorios"]')).toBeTruthy();
    expect(pagina.querySelector('th[scope="col"]')?.textContent).toBe('Nombre');
    expect(pagina.querySelector('th[scope="row"]')?.textContent).toBe('Yecla');
    expect(pagina.querySelector('input[type="search"]')).toBeNull();
    expect(pagina.querySelector('nav')).toBeNull();
  });

  it('muestra la carga y luego el error con reintento, ocultando la tabla', async () => {
    listado.cargando.set(true);
    await repintar();
    expect(pagina.querySelector('[role="status"]')?.textContent).toContain('Cargando');
    expect(pagina.querySelector('table')).toBeNull();
    listado.errores.set(['No se ha podido conectar', 'Otro error']);
    listado.cargando.set(false);
    await repintar();
    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain('No se ha podido conectar');
    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain('Otro error');
    expect(pagina.querySelector('table')).toBeNull();
    boton('Reintentar').click();
    expect(listado.reintentar).toHaveBeenCalledOnce();
    listado.errores.set([]);
    await repintar();
    expect(pagina.querySelector('[role="alert"]')).toBeNull();
    expect(pagina.querySelector('table')).toBeTruthy();
  });

  it('anuncia un listado vacío y permite borrar la búsqueda sin borrar los filtros', async () => {
    listado.vacia.set(true);
    await repintar();
    expect(pagina.querySelector('[role="status"]')?.textContent?.trim()).toBe('No hay resultados.');
    expect(pagina.querySelector('table')).toBeNull();
    listado.busqueda.set('xyz');
    listado.mensajeVacio.set('Ningún municipio coincide con «xyz».');
    listado.filtros.set([{ id: 'provincia', etiqueta: 'Murcia' }]);
    await repintar();
    expect(pagina.querySelector('[role="status"]')?.textContent?.trim()).toBe('Ningún municipio coincide con «xyz».');
    boton('Borrar búsqueda').click();
    // El enlace desaparece con el estado vacío: el foco pasa al buscador.
    expect(document.activeElement).toBe(pagina.querySelector('input[type="search"]'));
    expect(listado.cambioBusqueda).toHaveBeenCalledWith('');
    expect(listado.quitarFiltro).not.toHaveBeenCalled();
  });

  it('envía los cambios de búsqueda y la retirada de un filtro concreto', async () => {
    listado.busqueda.set('Las Rozas');
    listado.filtros.set([
      { id: 'comunidad', etiqueta: 'Comunidad de Madrid' },
      { id: 'provincia', etiqueta: 'Madrid' },
    ]);
    await repintar();
    const buscador = pagina.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(buscador.value).toBe('Las Rozas');
    expect(pagina.querySelector('mat-form-field mf-lupa svg')?.getAttribute('aria-hidden')).toBe('true');
    buscador.value = 'València';
    buscador.dispatchEvent(new Event('input'));
    expect(listado.cambioBusqueda).toHaveBeenCalledWith('València');
    const quitar = pagina.querySelector<HTMLButtonElement>('[aria-label="Quitar filtro Madrid"]')!;
    quitar.click();
    expect(listado.quitarFiltro).toHaveBeenCalledWith('provincia');
  });

  it('muestra el intervalo español y emite las páginas adyacentes', async () => {
    listado.paginacion.set({ pagina: 1, tamano: 20, total: 8132, elementos: 20 });
    await repintar();
    expect(pagina.querySelector('nav [role="status"]')?.textContent).toBe('1–20 de 8.132');
    expect(boton('Anterior').disabled).toBe(true);
    expect(boton('Siguiente').disabled).toBe(false);
    boton('Siguiente').click();
    expect(listado.cambioPagina).toHaveBeenCalledWith(2);
    listado.paginacion.set({ pagina: 2, tamano: 20, total: 8132, elementos: 20 });
    await repintar();
    expect(pagina.querySelector('nav [role="status"]')?.textContent).toBe('21–40 de 8.132');
    boton('Anterior').click();
    expect(listado.cambioPagina).toHaveBeenCalledWith(1);
  });

  it('tiene en cuenta el tamaño real de la última página y el total vacío', async () => {
    listado.paginacion.set({ pagina: 407, tamano: 20, total: 8132, elementos: 12 });
    await repintar();
    expect(pagina.querySelector('nav [role="status"]')?.textContent).toBe('8.121–8.132 de 8.132');
    expect(boton('Anterior').disabled).toBe(false);
    expect(boton('Siguiente').disabled).toBe(true);
    listado.paginacion.set({ pagina: 1, tamano: 20, total: 0, elementos: 0 });
    await repintar();
    expect(pagina.querySelector('nav [role="status"]')?.textContent).toBe('0 de 0');
    expect(boton('Anterior').disabled).toBe(true);
    expect(boton('Siguiente').disabled).toBe(true);
  });

  it('mientras se actualiza conserva la tabla y el foco, y no cambia de página', async () => {
    listado.paginacion.set({ pagina: 1, tamano: 20, total: 8132, elementos: 20 });
    await repintar();
    boton('Siguiente').focus();
    boton('Siguiente').click();
    listado.actualizando.set(true);
    await repintar();
    expect(pagina.querySelector('table')).toBeTruthy();
    expect(pagina.querySelector('[role="region"]')?.getAttribute('aria-busy')).toBe('true');
    expect(boton('Siguiente').disabled).toBe(false);
    expect(boton('Siguiente').getAttribute('aria-disabled')).toBe('true');
    boton('Siguiente').click();
    expect(listado.cambioPagina).toHaveBeenCalledExactlyOnceWith(2);
    listado.actualizando.set(false);
    listado.paginacion.set({ pagina: 2, tamano: 20, total: 8132, elementos: 20 });
    await repintar();
    expect(pagina.querySelector('[role="region"]')?.getAttribute('aria-busy')).toBeNull();
    expect(boton('Siguiente').getAttribute('aria-disabled')).toBeNull();
    expect(document.activeElement).toBe(boton('Siguiente'));
  });

  it('si el botón pulsado se deshabilita en un extremo, el foco pasa al otro', async () => {
    listado.paginacion.set({ pagina: 1, tamano: 20, total: 40, elementos: 20 });
    await repintar();
    boton('Siguiente').focus();
    boton('Siguiente').click();
    listado.paginacion.set({ pagina: 2, tamano: 20, total: 40, elementos: 20 });
    await repintar();
    expect(document.activeElement).toBe(boton('Anterior'));
    boton('Anterior').click();
    listado.paginacion.set({ pagina: 1, tamano: 20, total: 40, elementos: 20 });
    await repintar();
    expect(document.activeElement).toBe(boton('Siguiente'));
  });

  it('si falla el cambio de página, el foco pasa a Reintentar', async () => {
    listado.paginacion.set({ pagina: 1, tamano: 20, total: 40, elementos: 20 });
    await repintar();
    boton('Siguiente').focus();
    boton('Siguiente').click();
    listado.paginacion.set(undefined);
    listado.errores.set(['Error']);
    await repintar();
    expect(document.activeElement).toBe(boton('Reintentar'));
  });

  it('deshabilita la paginación mientras carga o hay un error', async () => {
    listado.paginacion.set({ pagina: 2, tamano: 20, total: 8132, elementos: 20 });
    listado.cargando.set(true);
    await repintar();
    expect(boton('Anterior').disabled).toBe(true);
    expect(boton('Siguiente').disabled).toBe(true);
    listado.cargando.set(false);
    listado.errores.set(['Error']);
    await repintar();
    expect(boton('Anterior').disabled).toBe(true);
    expect(boton('Siguiente').disabled).toBe(true);
  });
});
