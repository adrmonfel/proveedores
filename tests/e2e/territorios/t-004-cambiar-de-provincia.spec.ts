import { expect, test } from '../_support/test';

test('t-004-cambiar-de-provincia', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const opciones = page.getByRole('option');
  const aceptar = page.getByRole('button', { name: 'Aceptar' });
  const errorProvincia = page.getByText('Elige una provincia de la lista.');
  const errorMunicipio = page.getByText('Elige un municipio de la lista.');
  const albaida = page.getByRole('option', { name: 'Albaida', exact: true });

  await test.step('Elegir «Albaida», en «Valencia/València» → queda elegido', async () => {
    await page.goto('/territorios');
    await comunidad.fill('valencia');
    await page.getByRole('option', { name: 'Comunitat Valenciana' }).click();
    await provincia.fill('valencia');
    await page.getByRole('option', { name: 'Valencia/València' }).click();
    await municipio.fill('alb');
    await albaida.click();
    await expect(municipio).toHaveValue('Albaida');
  });

  await test.step('Elegir «Alicante/Alacant» en la lista de «Provincia» → solo «Municipio» se vacía', async () => {
    // Sin escribir: al escribir, la provincia queda sin elegir y el municipio se vacía ya entonces.
    await provincia.click();
    await page.getByRole('option', { name: 'Alicante/Alacant' }).click();
    await expect(municipio).toHaveValue('');
    await expect(municipio).toBeEnabled();
    await expect(provincia).toHaveValue('Alicante/Alacant');
    await expect(comunidad).toHaveValue('Comunitat Valenciana');
    await expect(errorProvincia).toBeHidden();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Pulsar «Aceptar» → sale el error del municipio y no se guarda el de antes', async () => {
    await aceptar.click();
    await expect(errorMunicipio).toBeVisible();
    await expect(page).toHaveURL('/territorios');
  });

  await test.step('Pulsar «Municipio» → salen los 141 de Alicante', async () => {
    await municipio.click();
    await expect(opciones).toHaveCount(141);
    await expect(page.getByRole('option', { name: 'Albatera' })).toBeVisible();
    await expect(albaida).toBeHidden();
  });

  await test.step('Escribir «alb» → no sale ninguno de la provincia anterior', async () => {
    await municipio.fill('alb');
    await expect(opciones).toHaveText(['Albatera']);
  });

  await test.step('Pulsar «Albatera» y «Aceptar» → se guarda el de la nueva provincia', async () => {
    await page.getByRole('option', { name: 'Albatera' }).click();
    await aceptar.click();
    await expect(page).toHaveURL('/territorios?municipio=03005');
    await expect(page.getByRole('status')).toHaveText(/^Municipio elegido\s*Albatera\s*Alicante\/Alacant · Comunitat Valenciana$/);
    await expect(comunidad).toHaveValue('Comunitat Valenciana');
    await expect(provincia).toHaveValue('Alicante/Alacant');
  });
});
