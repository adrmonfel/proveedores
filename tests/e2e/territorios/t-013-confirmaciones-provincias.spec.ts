import { expect, test } from '../_support/test';

test.use({ viewport: { width: 1280, height: 800 } });

test('t-013-confirmaciones-provincias', async ({ page }) => {
  const tabla = page.getByRole('table', { name: 'Provincias', exact: true });
  const fila = tabla.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Castellón/Castelló', exact: true }) });
  const accion = fila.getByRole('button', { name: 'Castellón/Castelló', exact: true });
  const modal = page.getByRole('dialog');
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const comunidad = modal.getByRole('combobox', { name: 'Comunidad autónoma' });
  const opciones = page.getByRole('option');

  async function elegirAragon() {
    await comunidad.fill('arag');
    await expect(opciones).toHaveText(['Aragón']);
    await opciones.click();
    await expect(comunidad).toHaveValue('Aragón');
  }

  async function comprobarDescarte(valor: string) {
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await expect(comunidad).toBeHidden();
    await expect(modal.getByText('Si sales ahora, se perderán los cambios que has hecho.')).toBeVisible();
    await modal.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await expect(comunidad).toHaveValue(valor);
    await expect(nombre).toHaveValue('Castellón/Castelló');
  }

  await test.step('Abrir desde la celda de la comunidad y pulsar Esc → cierre intacto con foco restaurado', async () => {
    await page.goto('/territorios/provincias');
    await fila.getByRole('cell', { name: 'Comunitat Valenciana', exact: true }).click();
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await expect(modal.getByRole('definition')).toHaveText('12');
    await expect(nombre).toBeFocused();
    await expect(nombre).toHaveValue('Castellón/Castelló');
    await expect(comunidad).toHaveValue('Comunitat Valenciana');
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(accion).toBeFocused();
  });

  await test.step('Abrir y pulsar fuera sin editar → se cierra', async () => {
    await accion.click();
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await page.mouse.click(10, 10);
    await expect(modal).toHaveCount(0);
  });

  await test.step('Cambiar la comunidad y cancelar → se pide descarte y Seguir editando conserva la elegida', async () => {
    await accion.click();
    // El diálogo enfoca Nombre al terminar de abrirse: si ya se estuviera escribiendo la comunidad, cerraría su lista.
    await expect(nombre).toBeFocused();
    await elegirAragon();
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await comprobarDescarte('Aragón');
  });

  await test.step('Esc con la lista abierta → cierra la lista; otro Esc pide confirmar el descarte', async () => {
    await comunidad.fill('mur');
    await expect(opciones).toHaveText(['Región de Murcia']);
    await page.keyboard.press('Escape');
    await expect(opciones).toHaveCount(0);
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await page.keyboard.press('Escape');
    await comprobarDescarte('mur');
  });

  await test.step('Pulsar fuera con cambios → también requiere confirmar el descarte', async () => {
    await elegirAragon();
    await page.mouse.click(10, 10);
    await comprobarDescarte('Aragón');
  });

  await test.step('Borrar con municipios → bloqueo y Volver conserva el formulario', async () => {
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('No se puede borrar');
    await expect(modal.getByText('Castellón/Castelló no se puede borrar porque tiene 135 municipios. Para borrarla, primero borra sus municipios o trasládalos a otra provincia.', { exact: true })).toBeVisible();
    await expect(modal.getByRole('link')).toHaveCount(1);
    await expect(modal.getByRole('link')).toHaveAccessibleName('Ver los municipios de Castellón/Castelló');
    await expect(modal.getByRole('link')).toHaveAttribute('href', '/territorios/municipios?provincia=12');
    await modal.getByRole('button', { name: 'Volver' }).click();
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await expect(comunidad).toHaveValue('Aragón');
  });

  await test.step('Cancelar y Descartar cambios → cierra sin modificar la provincia oficial', async () => {
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await modal.getByRole('button', { name: 'Descartar cambios' }).click();
    await expect(modal).toHaveCount(0);
    await expect(fila.getByRole('cell')).toHaveText(['Comunitat Valenciana', '135']);
    await page.reload();
    await expect(fila.getByRole('cell')).toHaveText(['Comunitat Valenciana', '135']);
  });
});
