import type { Locator } from '@playwright/test';
import { expect, test } from '../_support/test';

test('t-003-cancelar', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const estado = page.getByRole('status');

  async function elegir(campo: Locator, texto: string, opcion: string) {
    await campo.fill(texto);
    await page.getByRole('option', { name: opcion, exact: true }).click();
    await expect(campo).toHaveValue(opcion);
  }

  async function comprobarLoAceptado() {
    await expect(comunidad).toHaveValue('Comunitat Valenciana');
    await expect(provincia).toHaveValue('Valencia/València');
    await expect(municipio).toHaveValue('València');
    await expect(estado).toHaveText(/^Municipio elegido\s*València\s*Valencia\/València · Comunitat Valenciana$/);
    await expect(page).toHaveURL('/territorios?municipio=46250');
  }

  await test.step('Elegir «València» y «Aceptar» → queda aceptado', async () => {
    await page.goto('/territorios');
    await elegir(comunidad, 'valencia', 'Comunitat Valenciana');
    await elegir(provincia, 'valencia', 'Valencia/València');
    await elegir(municipio, 'valencia', 'València');
    await page.getByRole('button', { name: 'Aceptar' }).click();
    await comprobarLoAceptado();
  });

  await test.step('Elegir «Alcalá de Henares», en «Madrid», sin aceptar → el aceptado es el de antes', async () => {
    await elegir(comunidad, 'madrid', 'Madrid, Comunidad de');
    // Es la única provincia de su comunidad: se elige sola.
    await expect(provincia).toHaveValue('Madrid');
    await elegir(municipio, 'alcala', 'Alcalá de Henares');
    await expect(comunidad).toHaveValue('Madrid, Comunidad de');
    await expect(provincia).toHaveValue('Madrid');
    await expect(estado).toHaveText(/^Municipio elegido\s*València\s*Valencia\/València · Comunitat Valenciana$/);
  });

  await test.step('Pulsar «Cancelar» → vuelve a lo aceptado', async () => {
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await comprobarLoAceptado();
  });

  await test.step('Recargar la página → sigue igual', async () => {
    await page.reload();
    await comprobarLoAceptado();
  });
});
