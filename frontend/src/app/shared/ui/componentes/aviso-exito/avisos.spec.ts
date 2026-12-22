import { TestBed } from '@angular/core/testing';
import { MAT_SNACK_BAR_DATA, MatSnackBar } from '@angular/material/snack-bar';
import { AvisoExito } from './aviso-exito';
import { Avisos } from './avisos';

describe('Avisos', () => {
  it('abre un snackbar breve de éxito con anuncio accesible', () => {
    const openFromComponent = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: MatSnackBar, useValue: { openFromComponent } }] });
    TestBed.inject(Avisos).exito('Provincia guardada.');
    expect(openFromComponent).toHaveBeenCalledWith(AvisoExito, expect.objectContaining({
      data: 'Provincia guardada.', announcementMessage: 'Provincia guardada.', politeness: 'polite',
      panelClass: 'mf-aviso-exito', duration: 3000, horizontalPosition: 'center', verticalPosition: 'bottom',
    }));
  });

  it('presenta el texto y un icono decorativo', () => {
    TestBed.configureTestingModule({ providers: [{ provide: MAT_SNACK_BAR_DATA, useValue: 'Provincia guardada.' }] });
    const fixture = TestBed.createComponent(AvisoExito);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Provincia guardada.');
    expect(fixture.nativeElement.querySelector('[aria-hidden="true"]').textContent).toBe('✓');
  });
});
