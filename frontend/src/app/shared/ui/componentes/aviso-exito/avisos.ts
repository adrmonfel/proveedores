import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AvisoExito } from './aviso-exito';

@Injectable({ providedIn: 'root' })
export class Avisos {
  private readonly snackbar = inject(MatSnackBar);

  exito(mensaje: string): void {
    this.snackbar.openFromComponent(AvisoExito, {
      data: mensaje,
      announcementMessage: mensaje,
      politeness: 'polite',
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: 'mf-aviso-exito',
    });
  }
}
