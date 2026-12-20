import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Cabecera } from '../cabecera/cabecera';

// El marco de todas las páginas. Lo crea el router, por eso no tiene selector.
@Component({
  imports: [Cabecera, RouterOutlet],
  templateUrl: './main-layout.html',
})
export class MainLayout {}
