import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { isActive, IsActiveMatchOptions, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Cabecera } from '../cabecera/cabecera';

// El marco de todas las páginas. Lo crea el router, por eso no tiene selector.
@Component({
  imports: [Cabecera, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout {
  private readonly router = inject(Router);
  private readonly contenido = viewChild.required<ElementRef<HTMLElement>>('contenido');
  private primeraPagina = true;

  protected readonly coincidenciaRuta: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  private readonly selectorActivo = isActive('/territorios', this.router, this.coincidenciaRuta);
  protected readonly parametrosSelector = computed(() => {
    const municipio = this.selectorActivo()
      ? this.router.lastSuccessfulNavigation()?.finalUrl?.queryParamMap.get('municipio')
      : null;
    return municipio ? { municipio } : {};
  });

  /** Un enlace del contenido, o el botón que abrió un diálogo, se lleva el foco al cambiar de página. */
  protected recuperarFoco(): void {
    if (this.primeraPagina) {
      this.primeraPagina = false;
    } else if (document.activeElement === document.body) {
      this.contenido().nativeElement.focus();
    }
  }
}
