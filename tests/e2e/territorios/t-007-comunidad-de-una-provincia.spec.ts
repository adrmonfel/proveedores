import { expect, test } from '../_support/test';

test('t-007-comunidad-de-una-provincia', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const estado = page.getByRole('status');

  await test.step('Abrir la página → los tres campos están vacíos', async () => {
    await page.goto('/territorios');
    await expect(comunidad).toHaveValue('');
    await expect(provincia).toHaveValue('');
    await expect(municipio).toHaveValue('');
  });

  await test.step('Elegir «Región de Murcia» → la provincia se elige sola y falta el municipio', async () => {
    await comunidad.fill('region de murcia');
    await page.getByRole('option', { name: 'Región de Murcia', exact: true }).click();
    await expect(comunidad).toHaveValue('Región de Murcia');
    await expect(provincia).toHaveValue('Murcia');
    await expect(municipio).toBeEnabled();
    await expect(municipio).toHaveValue('');
  });

  await test.step('Elegir «Yecla» y «Aceptar» → el municipio está en la URL y se ve elegido', async () => {
    await municipio.fill('yecla');
    await page.getByRole('option', { name: 'Yecla', exact: true }).click();
    await page.getByRole('button', { name: 'Aceptar' }).click();
    await expect(page).toHaveURL('/territorios?municipio=30043');
    await expect(estado).toHaveText(/^Municipio elegido\s*Yecla\s*Murcia · Región de Murcia$/);
  });

  await test.step('Recargar la página → siguen elegidos los tres', async () => {
    await page.reload();
    await expect(page).toHaveURL('/territorios?municipio=30043');
    await expect(comunidad).toHaveValue('Región de Murcia');
    await expect(provincia).toHaveValue('Murcia');
    await expect(municipio).toHaveValue('Yecla');
    await expect(estado).toHaveText(/^Municipio elegido\s*Yecla\s*Murcia · Región de Murcia$/);
  });
});
