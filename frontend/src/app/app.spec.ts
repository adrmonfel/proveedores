import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';
// Carga los módulos de las rutas durante la preparación de la suite. El router sigue
// recorriendo las rutas reales de carga diferida en el test de navegación.
import './shared/common/main-layout/main-layout';
import './features/territorio/paginas/territorio.routes';
import './features/territorio/paginas/territorio-elegir/territorio-elegir';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
  });

  it('no pinta nada por su cuenta: el marco lo pone la ruta', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const pagina: HTMLElement = fixture.nativeElement;
    expect(pagina.textContent?.trim()).toBe('');
    expect(pagina.querySelector('router-outlet')).not.toBeNull();
  });

  it('al entrar lleva a /territorios, dentro del marco con el nombre de la empresa', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    // Con la petición pendiente, whenStable() no termina: tick() solo la lanza.
    TestBed.tick();
    TestBed.inject(HttpTestingController).expectOne('/api/comunidades').flush([]);
    await fixture.whenStable();

    const pagina: HTMLElement = fixture.nativeElement;
    expect(TestBed.inject(Router).url).toBe('/territorios');
    expect(TestBed.inject(Title).getTitle()).toBe('Elegir un municipio - Mestral Fusta');
    expect(pagina.querySelector('main h1')?.textContent).toBe('Elegir un municipio');
    expect(pagina.querySelector('header')?.textContent?.trim()).toBe('mestralfusta');
    expect(pagina.querySelector('main')).not.toBeNull();
    expect(pagina.querySelector('nav a')?.getAttribute('aria-current')).toBe('page');
    expect(pagina.querySelector('footer')?.textContent).toContain('© 2026 Mestral Fusta');
  });

  it('escribe las fechas en español y el dinero en euros', async () => {
    @Component({
      imports: [CurrencyPipe, DatePipe],
      template: `{{ 12345.6 | currency }} · {{ fecha | date: 'd MMMM' }}`,
    })
    class Muestra {
      protected readonly fecha = new Date(2026, 0, 5);
    }

    const fixture = TestBed.createComponent(Muestra);
    await fixture.whenStable();

    const texto = (fixture.nativeElement as HTMLElement).textContent?.replace(/\u00a0/g, ' ');
    expect(texto).toBe('12.345,60 € · 5 enero');
  });
});
