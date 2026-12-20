import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Elegir un municipio - Mestral Fusta',
    loadComponent: () =>
      import('./territorio-elegir/territorio-elegir').then((m) => m.TerritorioElegir),
  },
];
