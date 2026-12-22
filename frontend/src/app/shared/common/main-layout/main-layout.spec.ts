import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MainLayout } from './main-layout';

@Component({ template: '<h1>Página de prueba</h1>' })
class PaginaDePrueba {}

@Component({ imports: [RouterLink], template: '<a routerLink="/prueba">Ir a la prueba</a>' })
class PaginaConEnlace {}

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
              { path: 'enlace', component: PaginaConEnlace },
              { path: 'territorios/comunidades', component: PaginaDePrueba },
              { path: 'territorios/provincias', component: PaginaDePrueba },
              { path: 'territorios/municipios', component: PaginaDePrueba },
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
    expect(Array.from(marco?.querySelectorAll('nav a') ?? []).map(a => a.textContent?.trim())).toEqual(['Comunidades autónomas', 'Provincias', 'Municipios', 'Elegir municipio']);
    expect(marco?.querySelector('nav a[aria-current]')).toBeNull();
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
    expect(harness.routeNativeElement?.querySelector('nav a[aria-current=page]')?.textContent?.trim()).toBe('Elegir municipio');

    await harness.navigateByUrl('/territorios?municipio=46250');
    const enlace = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('nav a[aria-current=page]');
    expect(enlace?.getAttribute('aria-current')).toBe('page');
    expect(enlace?.getAttribute('href')).toBe('/territorios?municipio=46250');

    enlace?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/territorios?municipio=46250');
  });

  it('solo marca el listado de comunidades al abrirlo y no arrastra sus parámetros al selector', async () => {
    const harness = await RouterTestingHarness.create('/territorios/comunidades?comunidad=10&municipio=46250');
    const enlaces = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('nav a'));
    expect(enlaces[0].getAttribute('aria-current')).toBe('page');
    expect(enlaces[3].getAttribute('aria-current')).toBeNull();
    expect(enlaces[3].getAttribute('href')).toBe('/territorios');
    enlaces[3].click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/territorios');
    expect(enlaces[3].getAttribute('aria-current')).toBe('page');
    await harness.navigateByUrl('/territorios?municipio=46250&provincia=46');
    expect(enlaces[3].getAttribute('href')).toBe('/territorios?municipio=46250');
    expect(enlaces[0].getAttribute('href')).toBe('/territorios/comunidades');
    enlaces[0].click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/territorios/comunidades');
  });

  it('lleva el foco al contenido si se pierde con la página anterior, y no lo quita de la navegación', async () => {
    const enfocar = vi.spyOn(HTMLElement.prototype, 'focus');
    const harness = await RouterTestingHarness.create('/enlace');
    // Al entrar en la aplicación el foco se queda donde lo pone el navegador.
    expect(enfocar).not.toHaveBeenCalled();
    document.body.appendChild(harness.fixture.nativeElement);
    const main = harness.routeNativeElement!.querySelector('main')!;
    const enlace = main.querySelector('a')!;
    enlace.focus();
    enlace.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/prueba');
    expect(document.activeElement).toBe(main);

    const provincias = harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('nav a')[1];
    provincias.focus();
    provincias.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/territorios/provincias');
    expect(document.activeElement).toBe(provincias);
  });

  it('marca Provincias con su filtro en la URL y no lo arrastra a los otros enlaces', async () => {
    const harness = await RouterTestingHarness.create('/territorios/provincias?comunidad=10');
    const enlaces = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('nav a'));
    expect(enlaces.map(a => a.getAttribute('aria-current'))).toEqual([null, 'page', null, null]);
    expect(enlaces.map(a => a.getAttribute('href'))).toEqual(['/territorios/comunidades', '/territorios/provincias', '/territorios/municipios', '/territorios']);
    enlaces[1].click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/territorios/provincias');
    expect(enlaces[1].getAttribute('aria-current')).toBe('page');
  });

  it('marca Municipios con su consulta en la URL y al pulsarlo la quita', async () => {
    const harness = await RouterTestingHarness.create('/territorios/municipios?busqueda=val&provincia=46&pagina=2');
    const enlaces = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('nav a'));
    expect(enlaces.map(a => a.getAttribute('aria-current'))).toEqual([null, null, 'page', null]);
    expect(enlaces.map(a => a.getAttribute('href'))).toEqual(['/territorios/comunidades', '/territorios/provincias', '/territorios/municipios', '/territorios']);
    enlaces[2].click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/territorios/municipios');
    expect(enlaces[2].getAttribute('aria-current')).toBe('page');
  });

  it.each([
    [0, '/territorios/comunidades'],
    [1, '/territorios/provincias'],
    [3, '/territorios'],
  ])('desde un listado de municipios filtrado, el enlace %i lleva a %s sin parámetros y pasa a ser el activo', async (indice, url) => {
    const harness = await RouterTestingHarness.create('/territorios/municipios?comunidad=10&provincia=46&municipio=46250');
    const enlaces = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('nav a'));
    enlaces[indice].click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(url);
    expect(enlaces.map(a => a.getAttribute('aria-current'))).toEqual([0, 1, 2, 3].map(i => i === indice ? 'page' : null));
  });
});
