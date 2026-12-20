import { expect, test } from './_support/test';

test('la aplicación se abre', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Elegir un municipio - Mestral Fusta');
  await expect(page.getByRole('heading', { name: 'Elegir un municipio' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Comunidad autónoma' })).toBeEnabled();
});
