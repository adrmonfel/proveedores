import { expect, test } from '../_support/test';

test('t-001-elegir-municipio', async ({ page }) => {
  const comunidad = page.getByRole('combobox', { name: 'Comunidad autónoma' });
  const provincia = page.getByRole('combobox', { name: 'Provincia' });
  const municipio = page.getByRole('combobox', { name: 'Municipio' });
  const opciones = page.getByRole('option');
  const estado = page.getByRole('status');

  await test.step('Abrir la aplicación y pulsar «Elegir municipio» → los campos están vacíos y solo está activada la comunidad', async () => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Elegir municipio' }).click();
    await expect(page).toHaveURL('/territorios');
    await expect(comunidad).toHaveValue('');
    await expect(comunidad).toBeEnabled();
    await expect(provincia).toHaveValue('');
    await expect(provincia).toBeDisabled();
    await expect(municipio).toHaveValue('');
    await expect(municipio).toBeDisabled();
    await expect(estado).toHaveText(/^Aún no has elegido ningún municipio\s*Elige la comunidad, la provincia y el municipio, y pulsa Aceptar\.$/);
  });

  await test.step('Escribir «valencia» en «Comunidad autónoma» → solo sale «Comunitat Valenciana»', async () => {
    await comunidad.fill('valencia');
    await expect(opciones).toHaveText(['Comunitat Valenciana']);
  });

  await test.step('Pulsar «Comunitat Valenciana» → queda elegida y se activa «Provincia»', async () => {
    await page.getByRole('option', { name: 'Comunitat Valenciana' }).click();
    await expect(comunidad).toHaveValue('Comunitat Valenciana');
    await expect(provincia).toBeEnabled();
    await expect(provincia).toHaveValue('');
    await expect(municipio).toBeDisabled();
  });

  await test.step('Escribir «valencia» en «Provincia» → solo sale «Valencia/València»', async () => {
    await provincia.fill('valencia');
    await expect(opciones).toHaveText(['Valencia/València']);
  });

  await test.step('Pulsar «Valencia/València» → queda elegida y se activa «Municipio»', async () => {
    await page.getByRole('option', { name: 'Valencia/València' }).click();
    await expect(provincia).toHaveValue('Valencia/València');
    await expect(municipio).toBeEnabled();
    await expect(municipio).toHaveValue('');
  });

  await test.step('Escribir «valencia» en «Municipio» → solo sale «València»', async () => {
    await municipio.fill('valencia');
    await expect(opciones).toHaveText(['València']);
  });

  await test.step('Pulsar «València» y «Aceptar» → el municipio está en la URL y se ve elegido', async () => {
    await page.getByRole('option', { name: 'València', exact: true }).click();
    await page.getByRole('button', { name: 'Aceptar' }).click();
    await expect(page).toHaveURL('/territorios?municipio=46250');
    await expect(estado).toHaveText(/^Municipio elegido\s*València\s*Valencia\/València · Comunitat Valenciana$/);
  });

  await test.step('Recargar la página → siguen elegidos los tres', async () => {
    await page.reload();
    await expect(page).toHaveURL('/territorios?municipio=46250');
    await expect(comunidad).toHaveValue('Comunitat Valenciana');
    await expect(provincia).toHaveValue('Valencia/València');
    await expect(municipio).toHaveValue('València');
    await expect(estado).toHaveText(/^Municipio elegido\s*València\s*Valencia\/València · Comunitat Valenciana$/);
  });
});
