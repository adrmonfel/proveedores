import type { Locator } from '@playwright/test';
import { expect, test } from '../_support/test';

test('t-009-limpiar', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const estado = page.getByRole('status');

  async function elegir(campo: Locator, texto: string, opcion: string) {
    await campo.fill(texto);
    await page.getByRole('option', { name: opcion, exact: true }).click();
    await expect(campo).toHaveValue(opcion);
  }

  async function comprobarPaginaVacia() {
    await expect(comunidad).toHaveValue('');
    await expect(provincia).toHaveValue('');
    await expect(provincia).toBeDisabled();
    await expect(municipio).toHaveValue('');
    await expect(municipio).toBeDisabled();
    await expect(estado).toHaveText(/^Aún no has elegido ningún municipio\s*Elige la comunidad, la provincia y el municipio, y pulsa Aceptar\.$/);
    await expect(page).toHaveURL('/territorios');
  }

  await test.step('Elegir «València» y «Aceptar» → queda aceptado', async () => {
    await page.goto('/territorios');
    await elegir(comunidad, 'valencia', 'Comunitat Valenciana');
    await elegir(provincia, 'valencia', 'Valencia/València');
    await elegir(municipio, 'valencia', 'València');
    await page.getByRole('button', { name: 'Aceptar' }).click();
    await expect(page).toHaveURL('/territorios?municipio=46250');
    await expect(estado).toHaveText(
      /^Municipio elegido\s*València\s*Valencia\/València · Comunitat Valenciana$/,
    );
  });

  await test.step('Pulsar «Limpiar» → la página queda vacía', async () => {
    await page.getByRole('button', { name: 'Limpiar' }).click();
    await comprobarPaginaVacia();
  });

  await test.step('Elegir «Gandia» sin aceptar y «Cancelar» → sigue vacía', async () => {
    await elegir(comunidad, 'valencia', 'Comunitat Valenciana');
    await elegir(provincia, 'valencia', 'Valencia/València');
    await elegir(municipio, 'gandia', 'Gandia');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await comprobarPaginaVacia();
  });

  await test.step('Recargar la página → sigue vacía', async () => {
    await page.reload();
    await comprobarPaginaVacia();
  });
});
