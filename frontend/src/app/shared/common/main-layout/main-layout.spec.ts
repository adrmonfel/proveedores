import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MainLayout } from './main-layout';

@Component({ template: '<h1>Página de prueba</h1>' })
class PaginaDePrueba {}

describe('MainLayout', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: MainLayout,
            children: [
              { path: 'prueba', component: PaginaDePrueba },
              { path: 'territorios', component: PaginaDePrueba },
            ],
          },
        ]),
      ],
    });
  });

  it('enseña la cabecera, navegación, página de la ruta y pie', async () => {
    const harness = await RouterTestingHarness.create('/prueba');

    const marco = harness.routeNativeElement;
    expect(marco?.querySelector('header')?.textContent?.trim()).toBe('mestralfusta');
    expect(marco?.querySelector('main')?.textContent?.trim()).toBe('Página de prueba');
    expect(marco?.querySelector('main .l-contenido h1')?.textContent).toBe('Página de prueba');
    expect(marco?.querySelector('nav h2')?.textContent).toBe('Territorios');
    expect(marco?.querySelector('nav a')?.textContent?.trim()).toBe('Elegir municipio');
    expect(marco?.querySelector('nav a')?.hasAttribute('aria-current')).toBe(false);
    const pie = marco?.querySelector('footer');
    const cuerpo = marco?.querySelector('.l-pagina__area-cuerpo');
    expect(pie?.previousElementSibling).toBe(cuerpo);
    expect(pie?.querySelector('.l-extremo__izquierda')?.textContent?.trim()).toBe(
      'mestralfusta · Materiales para fábricas de muebles',
    );
    expect(pie?.querySelector('.l-extremo__derecha')?.textContent?.trim()).toBe('© 2026 Mestral Fusta');
  });

  it('marca el enlace de territorios como activo con o sin municipio en la URL', async () => {
    const harness = await RouterTestingHarness.create('/territorios');
    expect(harness.routeNativeElement?.querySelector('nav a')?.getAttribute('aria-current')).toBe('page');

    await harness.navigateByUrl('/territorios?municipio=46250');
    const enlace = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('nav a');
    expect(enlace?.getAttribute('aria-current')).toBe('page');
    expect(enlace?.getAttribute('href')).toBe('/territorios?municipio=46250');

    enlace?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/territorios?municipio=46250');
  });
});
