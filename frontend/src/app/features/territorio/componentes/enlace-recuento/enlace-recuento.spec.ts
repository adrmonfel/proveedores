import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatTooltipHarness } from '@angular/material/tooltip/testing';
import { provideRouter } from '@angular/router';

import { EnlaceRecuento } from './enlace-recuento';

describe('EnlaceRecuento', () => {
  async function crear(datos: Record<string, unknown>) {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const fixture = TestBed.createComponent(EnlaceRecuento);
    for (const [nombre, valor] of Object.entries(datos)) {
      fixture.componentRef.setInput(nombre, valor);
    }
    await fixture.whenStable();
    const enlace = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    const aviso = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatTooltipHarness);
    return { enlace, aviso };
  }

  const ANDALUCIA = { codigo: '01', nombre: 'Andalucía' };
  const ALBACETE = { codigo: '02', nombre: 'Albacete' };

  it.each([
    ['provincias', 8, 'comunidad', ANDALUCIA, '8', '8 provincias de Andalucía', 'Ver las 8 provincias de Andalucía', '/territorios/provincias?comunidad=01'],
    ['provincias', 1, 'comunidad', ANDALUCIA, '1', '1 provincia de Andalucía', 'Ver la provincia de Andalucía', '/territorios/provincias?comunidad=01'],
    ['provincias', 0, 'comunidad', ANDALUCIA, '0', '0 provincias de Andalucía', 'Ver las provincias de Andalucía', '/territorios/provincias?comunidad=01'],
    ['municipios', 2248, 'comunidad', ANDALUCIA, '2.248', '2.248 municipios de Andalucía', 'Ver los 2.248 municipios de Andalucía', '/territorios/municipios?comunidad=01'],
    ['municipios', 87, 'provincia', ALBACETE, '87', '87 municipios de Albacete', 'Ver los 87 municipios de Albacete', '/territorios/municipios?provincia=02'],
    ['municipios', 1, 'provincia', ALBACETE, '1', '1 municipio de Albacete', 'Ver el municipio de Albacete', '/territorios/municipios?provincia=02'],
    ['municipios', 0, 'provincia', ALBACETE, '0', '0 municipios de Albacete', 'Ver los municipios de Albacete', '/territorios/municipios?provincia=02'],
  ])('%s, %i: cifra, nombre accesible, aviso y destino', async (de, cantidad, filtro, territorio, cifra, nombre, texto, url) => {
    const { enlace, aviso } = await crear({ de, cantidad, filtro, territorio });
    expect(enlace.textContent).toBe(cifra);
    expect(enlace.getAttribute('aria-label')).toBe(nombre);
    expect(enlace.getAttribute('href')).toBe(url);
    expect(await aviso.isOpen()).toBe(false);
    await aviso.show();
    expect(await aviso.getTooltipText()).toBe(texto);
  });

  it('el clic no llega a la fila', async () => {
    const { enlace } = await crear({ de: 'municipios', cantidad: 87, filtro: 'provincia', territorio: ALBACETE });
    const fila = vi.fn();
    enlace.closest('div')!.addEventListener('click', fila);
    enlace.click();
    expect(fila).not.toHaveBeenCalled();
  });
});
