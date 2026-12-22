import { expect, test } from '../_support/test';

test.use({ viewport: { width: 1280, height: 800 } });

test('t-011-confirmaciones-comunidades', async ({ page }) => {
  const tabla = page.getByRole('table', { name: 'Comunidades autónomas' });
  const fila = tabla.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Comunitat Valenciana', exact: true }) });
  const accion = fila.getByRole('button', { name: 'Comunitat Valenciana', exact: true });
  const modal = page.getByRole('dialog');
  const codigo = modal.getByRole('textbox', { name: 'Código' });
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const modificado = 'Comunitat Valenciana editada';

  async function comprobarDescarte() {
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await expect(nombre).toBeHidden();
    await expect(modal.getByText('Si sales ahora, se perderán los cambios que has hecho.')).toBeVisible();
    await modal.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(modal).toHaveAccessibleName('Editar comunidad autónoma');
    await expect(nombre).toHaveValue(modificado);
  }

  await test.step('Abrir desde la celda de municipios, fuera de su enlace, y pulsar Esc → cierre intacto con foco restaurado', async () => {
    await page.goto('/territorios/comunidades');
    // El enlace es solo el número, a la derecha de la celda: el resto de la celda abre la fila.
    await fila.getByRole('cell', { name: '542 municipios de Comunitat Valenciana', exact: true }).click({ position: { x: 5, y: 5 } });
    await expect(page).toHaveURL('/territorios/comunidades');
    await expect(modal).toHaveAccessibleName('Editar comunidad autónoma');
    await expect(modal.locator('dd')).toHaveText('10');
    await expect(codigo).toHaveCount(0);
    await expect(nombre).toBeFocused();
    await expect(nombre).toHaveValue('Comunitat Valenciana');
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(accion).toBeFocused();
  });

  await test.step('Abrir y pulsar fuera sin editar → se cierra, con el foco en la fila pero sin resaltarla', async () => {
    await accion.click();
    await expect(modal).toHaveAccessibleName('Editar comunidad autónoma');
    await page.mouse.click(10, 10);
    await expect(modal).toHaveCount(0);
    await expect(accion).toBeFocused();
    await expect(fila).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });

  await test.step('Salir y volver al nombre con el teclado → la fila se resalta', async () => {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(accion).toBeFocused();
    await expect(fila).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });

  await test.step('Modificar y cancelar → se pide descarte y Seguir editando conserva los datos', async () => {
    await accion.click();
    await nombre.fill(modificado);
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await comprobarDescarte();
  });

  await test.step('Esc y pulsar fuera con cambios → ambos requieren confirmar el descarte', async () => {
    await page.keyboard.press('Escape');
    await comprobarDescarte();
    await page.mouse.click(10, 10);
    await comprobarDescarte();
  });

  await test.step('Borrar con provincias → bloqueo y Volver conserva el formulario', async () => {
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('No se puede borrar');
    await expect(modal.getByText('Comunitat Valenciana no se puede borrar porque tiene 3 provincias. Para borrarla, primero borra sus provincias o trasládalas a otra comunidad autónoma.', { exact: true })).toBeVisible();
    await expect(modal.getByRole('link')).toHaveCount(1);
    await expect(modal.getByRole('link')).toHaveAccessibleName('Ver las provincias de Comunitat Valenciana');
    await expect(modal.getByRole('link')).toHaveAttribute('href', '/territorios/provincias?comunidad=10');
    await modal.getByRole('button', { name: 'Volver' }).click();
    await expect(modal).toHaveAccessibleName('Editar comunidad autónoma');
    await expect(nombre).toHaveValue(modificado);
  });

  await test.step('Cancelar y Descartar cambios → cierra sin modificar la comunidad oficial', async () => {
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await modal.getByRole('button', { name: 'Descartar cambios' }).click();
    await expect(modal).toHaveCount(0);
    await expect(accion).toBeVisible();
    await expect(fila.getByRole('cell')).toHaveText(['3', '542']);
    await expect(tabla.getByRole('button', { name: modificado, exact: true })).toHaveCount(0);
  });
});
