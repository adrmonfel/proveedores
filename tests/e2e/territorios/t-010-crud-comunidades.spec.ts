import { expect, test } from '../_support/test';

const CODIGO = '95';
const NOMBRE = 'La Peña MF E2E CRUD';
const EDITADO = 'La Pena MF E2E CRUD';

test('t-010-crud-comunidades', async ({ page, request }) => {
  const tabla = page.getByRole('table', { name: 'Comunidades autónomas' });
  const modal = page.getByRole('dialog');
  const codigo = modal.getByRole('textbox', { name: 'Código' });
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const enlaceComunidades = page.getByRole('link', { name: 'Comunidades autónomas' });
  const enlaceSelector = page.getByRole('link', { name: 'Elegir municipio' });
  const guardada = page.getByText(/^✓\s*Comunidad autónoma guardada\.$/);
  const fila = (texto: string) => tabla.getByRole('row').filter({ has: page.getByRole('rowheader', { name: texto, exact: true }) });

  try {
    await test.step('Abrir la aplicación → listado de las comunidades con recuentos', async () => {
      await page.goto('/');
      await expect(page).toHaveURL('/territorios/comunidades');
      await expect(enlaceComunidades).toHaveAttribute('aria-current', 'page');
      await expect(tabla.getByRole('columnheader')).toHaveText(['Nombre', 'Provincias', 'Municipios']);
      await expect(tabla.getByRole('rowheader')).toHaveCount(19);
      await expect(fila('Comunitat Valenciana').getByRole('cell')).toHaveText(['3', '542']);
      // Enlazan los dos recuentos: hay dos enlaces por fila.
      await expect(tabla.getByRole('link')).toHaveCount(38);
      await expect(fila('Comunitat Valenciana').getByRole('link', { name: '3 provincias de Comunitat Valenciana', exact: true }))
        .toHaveAttribute('href', '/territorios/provincias?comunidad=10');
      await expect(fila('Comunitat Valenciana').getByRole('link', { name: '542 municipios de Comunitat Valenciana', exact: true }))
        .toHaveAttribute('href', '/territorios/municipios?comunidad=10');
    });

    await test.step('Ir a Elegir municipio y volver → cada enlace activa su propia página', async () => {
      await enlaceSelector.click();
      await expect(page).toHaveURL('/territorios');
      await expect(enlaceSelector).toHaveAttribute('aria-current', 'page');
      await expect(page.getByRole('heading', { name: 'Elegir un municipio' })).toBeVisible();
      await enlaceComunidades.click();
      await expect(page).toHaveURL('/territorios/comunidades');
      await expect(enlaceComunidades).toHaveAttribute('aria-current', 'page');
      await expect(tabla).toBeVisible();
    });

    await test.step('Crear La Peña MF E2E CRUD → aparece su fila y el aviso de guardado', async () => {
      await page.getByRole('button', { name: 'Nueva comunidad autónoma' }).click();
      await expect(modal).toHaveAccessibleName('Nueva comunidad autónoma');
      await expect(codigo).toBeFocused();
      await modal.getByRole('button', { name: 'Guardar' }).click();
      await expect(modal.getByText('El código es obligatorio.')).toBeVisible();
      await expect(modal.getByText('El nombre es obligatorio.')).toBeVisible();
      await codigo.fill(CODIGO);
      await nombre.fill(NOMBRE);
      await modal.getByRole('button', { name: 'Guardar' }).click();
      await expect(modal).toHaveCount(0);
      await expect(fila(NOMBRE).getByRole('cell')).toHaveText(['0', '0']);
      await expect(guardada).toBeVisible();
      await expect(guardada).toBeHidden();
    });

    await test.step('Abrir la fila por teclado → código de solo lectura y nombre editable', async () => {
      const accion = tabla.getByRole('button', { name: NOMBRE, exact: true });
      await accion.focus();
      await accion.press('Enter');
      await expect(modal).toHaveAccessibleName('Editar comunidad autónoma');
      await expect(modal.locator('dd')).toHaveText(CODIGO);
      await expect(codigo).toHaveCount(0);
      await expect(nombre).toBeFocused();
      await expect(nombre).toHaveValue(NOMBRE);
      await expect(nombre).toBeEditable();
    });

    await test.step('Editar el nombre y guardar → se actualiza la fila y el aviso', async () => {
      await nombre.fill(EDITADO);
      await modal.getByRole('button', { name: 'Guardar' }).click();
      await expect(modal).toHaveCount(0);
      await expect(fila(EDITADO).getByRole('cell')).toHaveText(['0', '0']);
      await expect(fila(NOMBRE)).toHaveCount(0);
      await expect(guardada).toBeVisible();
    });

    await test.step('Borrar, cancelar y volver a borrar → confirmación dentro del mismo diálogo', async () => {
      await tabla.getByRole('button', { name: EDITADO, exact: true }).click();
      await modal.getByRole('button', { name: 'Borrar' }).click();
      await expect(modal).toHaveCount(1);
      await expect(modal).toHaveAccessibleName(`¿Borrar ${EDITADO}?`);
      await expect(modal.getByText('La comunidad autónoma se borrará definitivamente. Esta acción no se puede deshacer.', { exact: true })).toBeVisible();
      await modal.getByRole('button', { name: 'Cancelar' }).click();
      await expect(modal).toHaveAccessibleName('Editar comunidad autónoma');
      await expect(modal.locator('dd')).toHaveText(CODIGO);
      await expect(codigo).toHaveCount(0);
      await expect(nombre).toHaveValue(EDITADO);
      await modal.getByRole('button', { name: 'Borrar' }).click();
      await expect(modal).toHaveAccessibleName(`¿Borrar ${EDITADO}?`);
    });

    await test.step('Confirmar Borrar → desaparece la fila y se anuncia la baja', async () => {
      await modal.getByRole('button', { name: 'Borrar' }).click();
      await expect(modal).toHaveCount(0);
      await expect(fila(EDITADO)).toHaveCount(0);
      await expect(page.getByText(/^✓\s*Comunidad autónoma borrada\.$/)).toBeVisible();
    });
  } finally {
    const lista = await request.get('/api/comunidades');
    expect(lista.ok()).toBe(true);
    const comunidades: { codigo: string; nombre: string }[] = await lista.json();
    if (comunidades.some(c => c.codigo === CODIGO && [NOMBRE, EDITADO].includes(c.nombre))) {
      expect((await request.delete(`/api/comunidades/${CODIGO}`)).status()).toBe(204);
    }
  }
});
