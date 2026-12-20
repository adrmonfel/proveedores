import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MainLayout } from './main-layout';

@Component({ template: '<h1>Página de prueba</h1>' })
class PaginaDePrueba {}

describe('MainLayout', () => {
  it('enseña la cabecera y, dentro de main, la página de la ruta', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: MainLayout,
            children: [{ path: 'prueba', component: PaginaDePrueba }],
          },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create('/prueba');

    const marco = harness.routeNativeElement;
    expect(marco?.querySelector('header')?.textContent?.trim()).toBe('Mestral Fusta');
    expect(marco?.querySelector('main')?.textContent?.trim()).toBe('Página de prueba');
  });
});
