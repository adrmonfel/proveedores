import { expect, test } from '../_support/test';

test('t-005-ceuta-elige-su-municipio', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const estado = page.getByRole('status');

  await test.step('Abrir la página → «Provincia» y «Municipio» están vacíos y desactivados', async () => {
    await page.goto('/territorios');
    await expect(provincia).toHaveValue('');
    await expect(provincia).toBeDisabled();
    await expect(municipio).toHaveValue('');
    await expect(municipio).toBeDisabled();
  });

  await test.step('Elegir «Ceuta» en «Comunidad autónoma» → los otros dos se eligen solos', async () => {
    await comunidad.fill('ceuta');
    await page.getByRole('option', { name: 'Ceuta', exact: true }).click();
    await expect(comunidad).toHaveValue('Ceuta');
    await expect(provincia).toHaveValue('Ceuta');
    await expect(provincia).toBeEnabled();
    await expect(municipio).toHaveValue('Ceuta');
    await expect(municipio).toBeEnabled();
  });

  await test.step('Pulsar «Aceptar» → el municipio está en la URL y se ve elegido', async () => {
    await page.getByRole('button', { name: 'Aceptar' }).click();
    await expect(page).toHaveURL('/territorios?municipio=51001');
    await expect(estado).toHaveText(/^Municipio elegido\s*Ceuta\s*Ceuta · Ceuta$/);
  });

  await test.step('Recargar la página → sigue elegido', async () => {
    await page.reload();
    await expect(page).toHaveURL('/territorios?municipio=51001');
    await expect(comunidad).toHaveValue('Ceuta');
    await expect(provincia).toHaveValue('Ceuta');
    await expect(municipio).toHaveValue('Ceuta');
    await expect(estado).toHaveText(/^Municipio elegido\s*Ceuta\s*Ceuta · Ceuta$/);
  });
});
