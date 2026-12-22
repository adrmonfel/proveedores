import { expect, test } from '../_support/test';

test.use({ viewport: { width: 1280, height: 800 } });

test('t-018-confirmaciones-municipios', async ({ page }) => {
  const EDITADO = 'Aín editado';
  const tabla = page.getByRole('table', { name: 'Municipios', exact: true });
  const fila = tabla.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Aín', exact: true }) });
  const accion = fila.getByRole('button', { name: 'Aín', exact: true });
  const modal = page.getByRole('dialog');
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const provincia = modal.getByRole('combobox', { name: 'Provincia' });
  const codigo = modal.getByRole('textbox', { name: 'Código' });
  const datosFijos = modal.getByRole('definition');
  const cancelar = modal.getByRole('button', { name: 'Cancelar' });

  async function elegirProvincia(texto: string, opcion: string) {
    await provincia.fill(texto);
    await page.getByRole('option', { name: opcion, exact: true }).click();
    await expect(provincia).toHaveValue(opcion);
  }

  async function comprobarIntacto() {
    await expect(modal).toHaveAccessibleName('Editar municipio');
    await expect(nombre).toHaveValue('Aín');
    await expect(provincia).toHaveValue('Castellón/Castelló');
    await expect(datosFijos).toHaveText(['Comunitat Valenciana', '12002']);
    await expect(codigo).toHaveCount(0);
  }

  async function comprobarEscrito() {
    await expect(modal).toHaveAccessibleName('Editar municipio');
    await expect(nombre).toHaveValue(EDITADO);
    await expect(provincia).toHaveValue('Teruel');
    await expect(datosFijos).toHaveText('Aragón');
    await expect(codigo).toHaveValue('990');
  }

  async function comprobarDescarte() {
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await expect(nombre).toBeHidden();
    await expect(modal.getByText('Si sales ahora, se perderán los cambios que has hecho.')).toBeVisible();
    await modal.getByRole('button', { name: 'Seguir editando' }).click();
    await comprobarEscrito();
  }

  await test.step('Abrir desde la celda de la provincia y pulsar Esc → cierre intacto con foco restaurado', async () => {
    await page.goto('/territorios/municipios?provincia=12');
    await fila.getByRole('cell', { name: 'Castellón/Castelló', exact: true }).click();
    await comprobarIntacto();
    await expect(nombre).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(accion).toBeFocused();
  });

  await test.step('Abrir y pulsar fuera sin editar → se cierra', async () => {
    await accion.click();
    await expect(modal).toHaveAccessibleName('Editar municipio');
    await page.mouse.click(10, 10);
    await expect(modal).toHaveCount(0);
  });

  await test.step('Elegir otra provincia y volver a la suya → recupera su código y no hay cambios que confirmar', async () => {
    await accion.click();
    // El diálogo enfoca Nombre al terminar de abrirse: si ya se estuviera escribiendo la provincia, cerraría su lista.
    await expect(nombre).toBeFocused();
    await elegirProvincia('teruel', 'Teruel');
    await expect(codigo).toHaveAccessibleName('Código, empieza por 44');
    await expect(codigo).toHaveValue('');
    await expect(datosFijos).toHaveText('Aragón');
    await elegirProvincia('castell', 'Castellón/Castelló');
    await comprobarIntacto();
    await cancelar.click();
    await expect(modal).toHaveCount(0);
  });

  await test.step('Dejar un traslado a medias y cancelar → se pide descarte y Seguir editando lo conserva', async () => {
    await accion.click();
    await expect(nombre).toBeFocused();
    await nombre.fill(EDITADO);
    await elegirProvincia('teruel', 'Teruel');
    await codigo.fill('990');
    await cancelar.click();
    await comprobarDescarte();
  });

  await test.step('Esc y pulsar fuera con cambios → ambos requieren confirmar el descarte', async () => {
    await page.keyboard.press('Escape');
    await comprobarDescarte();
    await page.mouse.click(10, 10);
    await comprobarDescarte();
  });

  await test.step('Borrar y cancelar → la confirmación lleva el nombre guardado y se conserva lo escrito', async () => {
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('¿Borrar Aín?');
    await cancelar.click();
    await comprobarEscrito();
  });

  await test.step('Cancelar y Descartar cambios → cierra sin modificar el municipio oficial', async () => {
    await cancelar.click();
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await modal.getByRole('button', { name: 'Descartar cambios' }).click();
    await expect(modal).toHaveCount(0);
    await expect(fila.getByRole('cell')).toHaveText(['Castellón/Castelló', 'Comunitat Valenciana']);
    await page.reload();
    await expect(fila.getByRole('cell')).toHaveText(['Castellón/Castelló', 'Comunitat Valenciana']);
    await expect(tabla.getByRole('button', { name: EDITADO, exact: true })).toHaveCount(0);
  });
});
