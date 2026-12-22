import { expect, test } from '../_support/test';

test('t-006-salir-sin-elegir', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const opciones = page.getByRole('option');
  const titulo = page.getByRole('heading', { name: 'Elegir un municipio' });
  const aceptar = page.getByRole('button', { name: 'Aceptar' });
  const errorComunidad = page.getByText('Elige una comunidad autónoma de la lista.');
  const errorProvincia = page.getByText('Elige una provincia de la lista.');
  const errorMunicipio = page.getByText('Elige un municipio de la lista.');

  await test.step('Pulsar «Comunidad autónoma» → se abre la lista, sin errores', async () => {
    await page.goto('/territorios');
    // En la etiqueta, como haría el usuario: con el campo vacío ocupa su centro, y es lo que recibe el clic.
    await page.getByText('Comunidad autónoma', { exact: true }).click();
    await expect(page.getByRole('option', { name: 'Andalucía' })).toBeVisible();
    await expect(errorComunidad).toBeHidden();
  });

  await test.step('Pulsar fuera → se cierra la lista sin mostrar el error de la comunidad', async () => {
    await titulo.click();
    await expect(opciones).toHaveCount(0);
    await expect(errorComunidad).toBeHidden();
    await expect(comunidad).toHaveValue('');
    await expect(provincia).toBeDisabled();
    await expect(errorProvincia).toBeHidden();
    await expect(municipio).toBeDisabled();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Pulsar «Aceptar» → sale solo el error de la comunidad', async () => {
    await aceptar.click();
    await expect(errorComunidad).toBeVisible();
    await expect(errorProvincia).toBeHidden();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Elegir «Comunitat Valenciana» → se quita el error', async () => {
    await comunidad.fill('valencia');
    await page.getByRole('option', { name: 'Comunitat Valenciana' }).click();
    await expect(errorComunidad).toBeHidden();
    await expect(errorProvincia).toBeHidden();
  });

  await test.step('Pulsar «Provincia» → se abre la lista, sin errores', async () => {
    await provincia.click();
    await expect(page.getByRole('option', { name: 'Alicante/Alacant' })).toBeVisible();
    await expect(errorProvincia).toBeHidden();
  });

  await test.step('Pulsar fuera → se cierra la lista sin mostrar el error de la provincia', async () => {
    await titulo.click();
    await expect(opciones).toHaveCount(0);
    await expect(errorProvincia).toBeHidden();
    await expect(provincia).toHaveValue('');
    await expect(municipio).toBeDisabled();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Pulsar «Aceptar» → sale solo el error de la provincia', async () => {
    await aceptar.click();
    await expect(errorComunidad).toBeHidden();
    await expect(errorProvincia).toBeVisible();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Elegir «Valencia/València» → se quita el error', async () => {
    await provincia.fill('valencia');
    await page.getByRole('option', { name: 'Valencia/València' }).click();
    await expect(errorProvincia).toBeHidden();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Pulsar «Municipio» → se abre la lista, sin errores', async () => {
    await municipio.click();
    await expect(page.getByRole('option', { name: 'Ademuz' })).toBeVisible();
    await expect(errorMunicipio).toBeHidden();
  });

  await test.step('Pulsar fuera → se cierra la lista sin mostrar el error del municipio', async () => {
    await titulo.click();
    await expect(opciones).toHaveCount(0);
    await expect(errorMunicipio).toBeHidden();
    await expect(municipio).toHaveValue('');
  });

  await test.step('Pulsar «Aceptar» → sale solo el error del municipio', async () => {
    await aceptar.click();
    await expect(errorComunidad).toBeHidden();
    await expect(errorProvincia).toBeHidden();
    await expect(errorMunicipio).toBeVisible();
  });
});
