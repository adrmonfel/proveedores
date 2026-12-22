import { expect, test } from './_support/test';

test('la aplicación se abre', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL('/territorios/comunidades');
  await expect(page).toHaveTitle('Comunidades autónomas - Mestral Fusta');
  await expect(page.getByRole('heading', { name: 'Comunidades autónomas' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nueva comunidad autónoma' })).toBeEnabled();
});
