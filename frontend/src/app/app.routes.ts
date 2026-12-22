import { Routes } from '@angular/router';

// Una ruta por funcionalidad, hija del marco, que carga con loadChildren su fichero de rutas.
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./shared/common/main-layout/main-layout').then((m) => m.MainLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'territorios/comunidades' },
      {
        path: 'territorios',
        loadChildren: () =>
          import('./features/territorio/paginas/territorio.routes').then((m) => m.routes),
      },
    ],
  },
];
