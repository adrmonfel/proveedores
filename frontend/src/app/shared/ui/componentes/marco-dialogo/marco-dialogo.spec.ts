import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, inject, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { provideRouter, Router } from '@angular/router';
import { Autocompletado } from '../autocompletado/autocompletado';
import { BloqueoBorrado, MarcoDialogo, OPCIONES_DIALOGO_FORMULARIO } from './marco-dialogo';

@Component({
  imports: [MarcoDialogo, Autocompletado, FormField],
  template: `
    <mf-marco-dialogo
      titulo="Editar territorio"
      [edicion]="edicion()"
      nombreEntidad="Yecla"
      [datosIniciales]="inicial"
      [datosActuales]="datos()"
      [bloqueoBorrado]="bloqueo()"
      (guardar)="guardar()"
      (borrar)="borrar()"
    >
      <label>Nombre <input [formField]="campos.nombre" /></label>
      <mf-autocompletado [formField]="campos.provincia" [opciones]="provincias"
        etiqueta="Provincia" mensajeNoEstaEnLaLista="Elige una provincia" />
    </mf-marco-dialogo>
  `,
})
class DialogoPrueba {
  readonly inicial = { nombre: 'Yecla', provincia: '' };
  readonly datos = signal({ ...this.inicial });
  readonly campos = form(this.datos);
  readonly provincias = [{ codigo: '30', nombre: 'Murcia' }, { codigo: '46', nombre: 'Valencia/València' }];
  readonly edicion = signal(true);
  readonly bloqueo = signal<BloqueoBorrado | undefined>(undefined);
  readonly marco = viewChild.required(MarcoDialogo);
  readonly guardar = vi.fn();
  readonly borrar = vi.fn();
}

@Component({ template: '<button type="button" (click)="abrir()">Abrir</button>' })
class PaginaPrueba {
  private readonly dialogo = inject(MatDialog);
  ref?: MatDialogRef<DialogoPrueba>;

  abrir() {
    this.ref = this.dialogo.open(DialogoPrueba, {
      ...OPCIONES_DIALOGO_FORMULARIO, enterAnimationDuration: 0, exitAnimationDuration: 0,
    });
  }
}

describe('MarcoDialogo', () => {
  let fixture: ComponentFixture<PaginaPrueba>;
  let ref: MatDialogRef<DialogoPrueba>;
  let formulario: DialogoPrueba;
  let dialogo: MatDialogHarness;
  let resultados: unknown[];
  let abrir: HTMLButtonElement;

  function contenido(): HTMLElement {
    return document.querySelector<HTMLElement>('mf-marco-dialogo')!;
  }

  function boton(texto: string): HTMLButtonElement {
    const encontrado = Array.from(contenido().querySelectorAll('button')).find(b => b.textContent?.trim() === texto);
    if (!encontrado) {
      throw new Error(`No está el botón ${texto}`);
    }
    return encontrado;
  }

  async function repintar() {
    TestBed.tick();
    await fixture.whenStable();
  }

  async function pulsar(texto: string) {
    boton(texto).click();
    await repintar();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(PaginaPrueba);
    fixture.detectChanges();
    abrir = fixture.nativeElement.querySelector('button');
    abrir.focus();
    abrir.click();
    ref = fixture.componentInstance.ref!;
    formulario = ref.componentInstance;
    resultados = [];
    ref.afterClosed().subscribe(resultado => resultados.push(resultado));
    await repintar();
    dialogo = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatDialogHarness);
  });

  afterEach(async () => {
    const servicio = TestBed.inject(MatDialog);
    servicio.closeAll();
    await vi.waitFor(() => expect(servicio.openDialogs).toHaveLength(0));
    await repintar();
  });

  it('tiene un título accesible y acciones de escritura; en alta se oculta Borrar', async () => {
    expect(await dialogo.getTitleText()).toBe('Editar territorio');
    expect(await dialogo.getRole()).toBe('dialog');
    expect(await dialogo.getAriaLabelledby()).toBeTruthy();
    expect(boton('Borrar').disabled).toBe(false);
    await pulsar('Guardar');
    expect(formulario.guardar).toHaveBeenCalledOnce();
    formulario.edicion.set(false);
    await repintar();
    expect(contenido().textContent).not.toContain('Borrar');
  });

  it.each(['Cancelar', 'Esc', 'fondo'])('cierra un formulario intacto con %s y restaura el foco', async accion => {
    if (accion === 'Cancelar') {
      await pulsar('Cancelar');
    } else if (accion === 'Esc') {
      await dialogo.close();
    } else {
      document.querySelector<HTMLElement>('.mf-dialogo-formulario-fondo')!.click();
    }
    await repintar();
    await vi.waitFor(() => expect(resultados).toEqual([undefined]));
    expect(document.activeElement).toBe(abrir);
  });

  it('confirma descartar por Cancelar, Esc o fondo si hay cambios y conserva los valores', async () => {
    formulario.datos.set({ ...formulario.inicial, nombre: 'Nueva Yecla' });
    await repintar();
    const nombre = contenido().querySelector<HTMLInputElement>('input')!;
    await pulsar('Cancelar');
    expect(await dialogo.getTitleText()).toBe('Tienes cambios sin guardar');
    expect(nombre.closest('[hidden]')).toBeTruthy();
    expect(await dialogo.getContentText()).toContain('Si sales ahora, se perderán los cambios que has hecho.');
    expect(document.activeElement?.textContent?.trim()).toBe('Tienes cambios sin guardar');
    await pulsar('Seguir editando');
    expect(contenido().querySelector('input')).toBe(nombre);
    expect(nombre.value).toBe('Nueva Yecla');
    await dialogo.close();
    expect(await dialogo.getTitleText()).toBe('Tienes cambios sin guardar');
    await pulsar('Seguir editando');
    document.querySelector<HTMLElement>('.mf-dialogo-formulario-fondo')!.click();
    await repintar();
    expect(await dialogo.getTitleText()).toBe('Tienes cambios sin guardar');
    await pulsar('Descartar cambios');
    await vi.waitFor(() => expect(resultados).toEqual([undefined]));
  });

  it('considera intacto un formulario cuyo valor vuelve al original', async () => {
    formulario.datos.set({ nombre: 'Otro', provincia: '' });
    await repintar();
    formulario.datos.set({ provincia: '', nombre: 'Yecla' });
    await repintar();
    await pulsar('Cancelar');
    await vi.waitFor(() => expect(resultados).toEqual([undefined]));
  });

  it('el primer Esc cierra el autocompletado y el siguiente cierra el diálogo', async () => {
    const autocompletado = await dialogo.getHarness(MatAutocompleteHarness);
    await autocompletado.focus();
    expect(await autocompletado.isOpen()).toBe(true);
    await (await autocompletado.host()).sendKeys(TestKey.ESCAPE);
    await repintar();
    expect(await autocompletado.isOpen()).toBe(false);
    expect(resultados).toEqual([]);
    await (await autocompletado.host()).sendKeys(TestKey.ESCAPE);
    await repintar();
    await vi.waitFor(() => expect(resultados).toEqual([undefined]));
  });

  it('pide confirmación para borrar en el mismo diálogo y Cancelar vuelve a la edición', async () => {
    await pulsar('Borrar');
    expect(await dialogo.getTitleText()).toBe('¿Borrar Yecla?');
    expect(await dialogo.getContentText()).toContain('Esta acción no se puede deshacer.');
    expect(formulario.borrar).not.toHaveBeenCalled();
    await pulsar('Cancelar');
    expect(await dialogo.getTitleText()).toBe('Editar territorio');
    await pulsar('Borrar');
    await pulsar('Borrar');
    expect(formulario.borrar).toHaveBeenCalledOnce();
    expect(TestBed.inject(MatDialog).openDialogs).toHaveLength(1);
  });

  it('muestra dependientes conocidos sin emitir la baja y mantiene los cambios al volver', async () => {
    formulario.bloqueo.set({ mensaje: 'Yecla no se puede borrar porque tiene 2 dependientes' });
    formulario.datos.set({ ...formulario.inicial, nombre: 'Otro nombre' });
    await repintar();
    await pulsar('Borrar');
    expect(await dialogo.getTitleText()).toBe('No se puede borrar');
    expect(await dialogo.getContentText()).toContain('2 dependientes');
    expect(contenido().querySelector('a')).toBeNull();
    expect(formulario.borrar).not.toHaveBeenCalled();
    await pulsar('Volver');
    expect(contenido().querySelector<HTMLInputElement>('input')?.value).toBe('Otro nombre');
  });

  it('el bloqueo comunicado por el servidor sustituye la confirmación de borrado', async () => {
    await pulsar('Borrar');
    await pulsar('Borrar');
    formulario.marco().mostrarBloqueo({ mensaje: 'Yecla no se puede borrar porque tiene 3 dependientes' });
    await repintar();
    expect(await dialogo.getTitleText()).toBe('No se puede borrar');
    expect(await dialogo.getContentText()).toContain('3 dependientes');
    await pulsar('Volver');
    expect(await dialogo.getTitleText()).toBe('Editar territorio');
  });

  it('confirma el descarte antes de ejecutar la navegación pendiente y recupera la edición si se cancela', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    formulario.bloqueo.set({ mensaje: 'Tiene dependientes', destino: { texto: 'Ver dependientes', url: '/dependientes' } });
    formulario.datos.set({ ...formulario.inicial, nombre: 'Otro nombre' });
    await repintar();
    await pulsar('Borrar');
    contenido().querySelector<HTMLAnchorElement>('a')!.click();
    await repintar();
    expect(await dialogo.getTitleText()).toBe('Tienes cambios sin guardar');
    expect(navegar).not.toHaveBeenCalled();
    await pulsar('Seguir editando');
    expect(contenido().querySelector<HTMLInputElement>('input')?.value).toBe('Otro nombre');
    await pulsar('Borrar');
    contenido().querySelector<HTMLAnchorElement>('a')!.click();
    await repintar();
    await pulsar('Descartar cambios');
    await vi.waitFor(() => expect(resultados).toEqual([undefined]));
    expect(navegar).toHaveBeenCalledWith('/dependientes');
  });

  it.each(['ctrlKey', 'metaKey', 'shiftKey'] as const)('con %s deja que el navegador abra el enlace sin tocar el diálogo', async tecla => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    formulario.bloqueo.set({ mensaje: 'Tiene dependientes', destino: { texto: 'Ver dependientes', url: '/dependientes' } });
    formulario.datos.set({ ...formulario.inicial, nombre: 'Otro nombre' });
    await repintar();
    await pulsar('Borrar');
    let impedido: boolean | undefined;
    // jsdom no sabe navegar: se mira lo que ha hecho el diálogo y después se cancela.
    document.addEventListener('click', evento => {
      impedido = evento.defaultPrevented;
      evento.preventDefault();
    }, { once: true });
    contenido().querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, [tecla]: true }));
    await repintar();
    expect(impedido).toBe(false);
    expect(await dialogo.getTitleText()).toBe('No se puede borrar');
    expect(navegar).not.toHaveBeenCalled();
    expect(resultados).toEqual([]);
  });

  it('protege las mutaciones pendientes, mantiene el diálogo ante el error y permite reintentar', async () => {
    let rechazar!: (error: Error) => void;
    const operacion = vi.fn(() => new Promise<void>((_, reject) => { rechazar = reject; }));
    const primera = formulario.marco().ejecutar(operacion);
    await repintar();
    expect(boton('Guardar').disabled).toBe(true);
    expect(boton('Cancelar').disabled).toBe(true);
    expect(boton('Borrar').disabled).toBe(true);
    await formulario.marco().ejecutar(operacion);
    await dialogo.close();
    expect(operacion).toHaveBeenCalledOnce();
    expect(resultados).toEqual([]);
    const error = new Error('conflicto');
    rechazar(error);
    await expect(primera).rejects.toBe(error);
    await repintar();
    expect(boton('Guardar').disabled).toBe(false);
    expect(resultados).toEqual([]);
    await formulario.marco().ejecutar(async () => formulario.marco().cerrar('guardado'));
    await repintar();
    await vi.waitFor(() => expect(resultados).toEqual(['guardado']));
  });
});
