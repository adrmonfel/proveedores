import { expect, test } from '../_support/test';

test('t-008-cambiar-de-comunidad', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const aceptar = page.getByRole('button', { name: 'Aceptar' });
  const errorProvincia = page.getByText('Elige una provincia de la lista.');

  await test.step('Elegir «València» y «Aceptar» → queda aceptado', async () => {
    await page.goto('/territorios');
    await comunidad.fill('valencia');
    await page.getByRole('option', { name: 'Comunitat Valenciana' }).click();
    await provincia.fill('valencia');
    await page.getByRole('option', { name: 'Valencia/València' }).click();
    await municipio.fill('valencia');
    await page.getByRole('option', { name: 'València', exact: true }).click();
    await aceptar.click();
    await expect(page).toHaveURL('/territorios?municipio=46250');
    await expect(page.getByRole('status')).toHaveText(/^Municipio elegido\s*València\s*Valencia\/València · Comunitat Valenciana$/);
  });

  await test.step('Elegir «Aragón» en la lista de «Comunidad autónoma» → los otros dos se vacían', async () => {
    // Sin escribir: al escribir, la comunidad queda sin elegir y los otros dos se vacían ya entonces.
    await comunidad.click();
    await page.getByRole('option', { name: 'Aragón' }).click();
    await expect(comunidad).toHaveValue('Aragón');
    await expect(provincia).toHaveValue('');
    await expect(provincia).toBeEnabled();
    await expect(municipio).toHaveValue('');
    await expect(municipio).toBeDisabled();
    await expect(errorProvincia).toBeHidden();
  });

  await test.step('Pulsar «Aceptar» → sale el error de la provincia y no cambia la URL', async () => {
    await aceptar.click();
    await expect(errorProvincia).toBeVisible();
    await expect(page).toHaveURL('/territorios?municipio=46250');
  });

  await test.step('Pulsar «Provincia» → salen solo las de Aragón', async () => {
    await provincia.click();
    await expect(page.getByRole('option')).toHaveText(['Huesca', 'Teruel', 'Zaragoza']);
  });

  await test.step('Recargar la página → sigue el municipio aceptado', async () => {
    // La URL cambia un poco después del clic: aquí ya se vería aunque antes no hubiera dado tiempo.
    await page.reload();
    await expect(page).toHaveURL('/territorios?municipio=46250');
    await expect(comunidad).toHaveValue('Comunitat Valenciana');
    await expect(provincia).toHaveValue('Valencia/València');
    await expect(municipio).toHaveValue('València');
  });
});
