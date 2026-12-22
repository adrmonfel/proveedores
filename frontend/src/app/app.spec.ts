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
import './features/territorio/paginas/territorio-comunidades/territorio-comunidades';
import './features/territorio/paginas/territorio-provincias/territorio-provincias';
import './features/territorio/paginas/territorio-municipios/territorio-municipios';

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

  it('al entrar lleva a /territorios/comunidades, dentro del marco con el nombre de la empresa', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    // Con la petición pendiente, whenStable() no termina: tick() solo la lanza.
    TestBed.tick();
    TestBed.inject(HttpTestingController).expectOne('/api/comunidades').flush([]);
    await fixture.whenStable();

    const pagina: HTMLElement = fixture.nativeElement;
    expect(TestBed.inject(Router).url).toBe('/territorios/comunidades');
    expect(TestBed.inject(Title).getTitle()).toBe('Comunidades autónomas - Mestral Fusta');
    expect(pagina.querySelector('main h1')?.textContent).toBe('Comunidades autónomas');
    expect(pagina.querySelector('header')?.textContent?.trim()).toBe('mestralfusta');
    expect(pagina.querySelector('main')).not.toBeNull();
    expect(pagina.querySelector('nav a')?.getAttribute('aria-current')).toBe('page');
    expect(pagina.querySelector('footer')?.textContent).toContain('© 2026 Mestral Fusta');
  });

  it('abre /territorios/provincias con su filtro, su título y su enlace activo', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/territorios/provincias?comunidad=10');
    TestBed.tick();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/comunidades').flush([]);
    http.expectOne('/api/provincias?comunidad=10').flush([]);
    await fixture.whenStable();

    const pagina: HTMLElement = fixture.nativeElement;
    expect(TestBed.inject(Title).getTitle()).toBe('Provincias - Mestral Fusta');
    expect(pagina.querySelector('main h1')?.textContent).toBe('Provincias');
    expect(pagina.querySelector('nav a[aria-current=page]')?.textContent?.trim()).toBe('Provincias');
  });

  it('abre /territorios/municipios con sus filtros, su título y su enlace activo', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/territorios/municipios?provincia=46');
    TestBed.tick();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/provincias').flush([]);
    http.expectOne('/api/municipios?provincia=46&pagina=1').flush({ elementos: [], total: 0, pagina: 1, tamano: 20 });
    await fixture.whenStable();

    const pagina: HTMLElement = fixture.nativeElement;
    expect(TestBed.inject(Title).getTitle()).toBe('Municipios - Mestral Fusta');
    expect(pagina.querySelector('main h1')?.textContent).toBe('Municipios');
    expect(pagina.querySelector('nav a[aria-current=page]')?.textContent?.trim()).toBe('Municipios');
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
