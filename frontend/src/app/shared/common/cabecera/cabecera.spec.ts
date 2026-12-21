import { TestBed } from '@angular/core/testing';
import { Cabecera } from './cabecera';

describe('Cabecera', () => {
  it('enseña solo el nombre de la empresa, sin menú', async () => {
    const fixture = TestBed.createComponent(Cabecera);
    await fixture.whenStable();

    const cabecera = (fixture.nativeElement as HTMLElement).querySelector('header');
    expect(cabecera?.textContent?.trim()).toBe('mestralfusta');
    expect(cabecera?.querySelector('strong')?.textContent).toBe('mestral');
    expect(cabecera?.querySelector('a, button, nav')).toBeNull();
  });
});
