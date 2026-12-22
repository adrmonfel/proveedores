import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'comunidades',
    title: 'Comunidades autónomas - Mestral Fusta',
    loadComponent: () =>
      import('./territorio-comunidades/territorio-comunidades').then((m) => m.TerritorioComunidades),
  },
  {
    path: 'provincias',
    title: 'Provincias - Mestral Fusta',
    loadComponent: () =>
      import('./territorio-provincias/territorio-provincias').then((m) => m.TerritorioProvincias),
  },
  {
    path: 'municipios',
    title: 'Municipios - Mestral Fusta',
    loadComponent: () =>
      import('./territorio-municipios/territorio-municipios').then((m) => m.TerritorioMunicipios),
  },
  {
    path: '',
    pathMatch: 'full',
    title: 'Elegir un municipio - Mestral Fusta',
    loadComponent: () =>
      import('./territorio-elegir/territorio-elegir').then((m) => m.TerritorioElegir),
  },
];
