import { Component, inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA } from '@angular/material/snack-bar';

@Component({
  selector: 'mf-aviso-exito',
  template: `<span class="icono" aria-hidden="true">✓</span><span>{{ mensaje }}</span>`,
  styleUrl: './aviso-exito.scss',
})
export class AvisoExito {
  protected readonly mensaje = inject<string>(MAT_SNACK_BAR_DATA);
}
