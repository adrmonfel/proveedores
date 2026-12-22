import { expect, test } from '../_support/test';

test('t-002-texto-que-no-esta-en-la-lista', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const aceptar = page.getByRole('button', { name: 'Aceptar' });
  const errorComunidad = page.getByText('Elige una comunidad autónoma de la lista.');
  const errorProvincia = page.getByText('Elige una provincia de la lista.');
  const errorMunicipio = page.getByText('Elige un municipio de la lista.');

  await test.step('Abrir la página → «Comunidad autónoma» está vacío y sin errores', async () => {
    await page.goto('/territorios');
    await expect(comunidad).toHaveValue('');
    await expect(errorComunidad).toBeHidden();
    await expect(errorProvincia).toBeHidden();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Escribir «Narnia» en «Comunidad autónoma» y «Aceptar» → sale solo su error', async () => {
    await comunidad.fill('Narnia');
    await aceptar.click();
    await expect(errorComunidad).toBeVisible();
    await expect(comunidad).toHaveValue('Narnia');
    await expect(provincia).toBeDisabled();
    await expect(errorProvincia).toBeHidden();
    await expect(municipio).toBeDisabled();
    await expect(errorMunicipio).toBeHidden();
    await expect(page).toHaveURL('/territorios');
  });

  await test.step('Elegir «Comunitat Valenciana» → se quita el error de la comunidad', async () => {
    await comunidad.fill('valencia');
    await page.getByRole('option', { name: 'Comunitat Valenciana' }).click();
    await expect(errorComunidad).toBeHidden();
  });

  await test.step('Escribir «Narnia» en «Provincia» → mientras se escribe no hay error', async () => {
    await provincia.fill('Narnia');
    await expect(errorProvincia).toBeHidden();
  });

  await test.step('Pulsar «Aceptar» → sale solo el error de la provincia y no cambia la URL', async () => {
    await aceptar.click();
    await expect(errorProvincia).toBeVisible();
    await expect(provincia).toHaveValue('Narnia');
    await expect(municipio).toBeDisabled();
    await expect(errorMunicipio).toBeHidden();
    await expect(page).toHaveURL('/territorios');
  });

  await test.step('Elegir «Valencia/València» → se quita el error de la provincia', async () => {
    await provincia.fill('valencia');
    await page.getByRole('option', { name: 'Valencia/València' }).click();
    await expect(errorProvincia).toBeHidden();
  });

  await test.step('Escribir «Narnia» en «Municipio» → mientras se escribe no hay error', async () => {
    await municipio.fill('Narnia');
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Pulsar «Aceptar» → sale el error del municipio y no cambia la URL', async () => {
    await aceptar.click();
    await expect(errorMunicipio).toBeVisible();
    await expect(municipio).toHaveValue('Narnia');
    await expect(page).toHaveURL('/territorios');
    await expect(page.getByRole('status')).toHaveText(/^Aún no has elegido ningún municipio\s*Elige la comunidad, la provincia y el municipio, y pulsa Aceptar\.$/);
  });

  await test.step('Recargar la página → no se ha guardado nada', async () => {
    // La URL cambia un poco después del clic: aquí ya se vería aunque antes no hubiera dado tiempo.
    await page.reload();
    await expect(comunidad).toHaveValue('');
    await expect(provincia).toHaveValue('');
    await expect(municipio).toHaveValue('');
    await expect(page).toHaveURL('/territorios');
  });
});
