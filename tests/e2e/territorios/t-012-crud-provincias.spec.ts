import { expect, test } from '../_support/test';

const CODIGO = '95';
const NOMBRE = 'La Peña MF E2E Provincia';
const EDITADO = 'La Pena MF E2E Provincia';

// En un hook y no en un finally: si el test agota su tiempo, el finally ya no puede hacer peticiones y la provincia se quedaría.
test.afterEach(async ({ request }) => {
  const lista = await request.get('/api/provincias');
  expect(lista.ok()).toBe(true);
  const provincias: { codigo: string; nombre: string }[] = await lista.json();
  if (provincias.some(p => p.codigo === CODIGO && [NOMBRE, EDITADO].includes(p.nombre))) {
    expect((await request.delete(`/api/provincias/${CODIGO}`)).status()).toBe(204);
  }
});

test('t-012-crud-provincias', async ({ page }) => {
  const tabla = page.getByRole('table', { name: 'Provincias', exact: true });
  const comunidades = page.getByRole('table', { name: 'Comunidades autónomas' });
  const navegacion = page.getByRole('navigation', { name: 'Territorios' });
  const filtros = page.getByRole('list', { name: 'Filtros activos' });
  const nueva = page.getByRole('button', { name: 'Nueva provincia' });
  const modal = page.getByRole('dialog');
  const codigo = modal.getByRole('textbox', { name: 'Código' });
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const comunidad = modal.getByRole('combobox', { name: 'Comunidad autónoma' });
  const guardar = modal.getByRole('button', { name: 'Guardar' });
  const guardada = page.getByText(/^✓\s*Provincia guardada\.$/);
  const fila = (texto: string, en = tabla) =>
    en.getByRole('row').filter({ has: page.getByRole('rowheader', { name: texto, exact: true }) });

  await test.step('Ir a Provincias desde la navegación → listado de las 52 provincias', async () => {
    await page.goto('/');
    await navegacion.getByRole('link', { name: 'Provincias', exact: true }).click();
    await expect(page).toHaveURL('/territorios/provincias');
    await expect(page).toHaveTitle('Provincias - Mestral Fusta');
    await expect(navegacion.getByRole('link', { name: 'Provincias', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(navegacion.getByRole('link', { name: 'Comunidades autónomas' })).not.toHaveAttribute('aria-current');
    await expect(navegacion.getByRole('link', { name: 'Elegir municipio' })).not.toHaveAttribute('aria-current');
    await expect(tabla.getByRole('columnheader')).toHaveText(['Nombre', 'Comunidad', 'Municipios']);
    await expect(tabla.getByRole('rowheader')).toHaveCount(52);
    await expect(fila('Castellón/Castelló').getByRole('cell')).toHaveText(['Comunitat Valenciana', '135']);
    // Enlaza el recuento de municipios: hay un enlace por fila.
    await expect(tabla.getByRole('link')).toHaveCount(52);
    await expect(fila('Castellón/Castelló').getByRole('link')).toHaveAccessibleName('135 municipios de Castellón/Castelló');
    await expect(fila('Castellón/Castelló').getByRole('link')).toHaveAttribute('href', '/territorios/municipios?provincia=12');
    await expect(filtros).toHaveCount(0);
  });

  await test.step('Guardar el alta vacía → error en cada campo', async () => {
    await nueva.click();
    await expect(modal).toHaveAccessibleName('Nueva provincia');
    await expect(codigo).toBeFocused();
    await guardar.click();
    await expect(modal.getByText('El código es obligatorio.')).toBeVisible();
    await expect(modal.getByText('El nombre es obligatorio.')).toBeVisible();
    await expect(modal.getByText('Elige una comunidad autónoma de la lista.')).toBeVisible();
    await expect(codigo).toBeFocused();
  });

  await test.step('Crear la provincia en La Rioja → aparece su fila y el aviso de guardado', async () => {
    await codigo.fill(CODIGO);
    await nombre.fill(NOMBRE);
    await comunidad.fill('rioja');
    await page.getByRole('option', { name: 'La Rioja', exact: true }).click();
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(fila(NOMBRE).getByRole('cell')).toHaveText(['La Rioja', '0']);
    await expect(guardada).toBeVisible();
  });

  await test.step('Filtrar por La Rioja y abrir la fila por teclado → código de solo lectura y datos guardados', async () => {
    await page.goto('/territorios/provincias?comunidad=17');
    await expect(tabla.getByRole('rowheader')).toHaveText([NOMBRE, 'La Rioja']);
    const accion = tabla.getByRole('button', { name: NOMBRE, exact: true });
    await accion.focus();
    await accion.press('Enter');
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await expect(modal.getByRole('definition')).toHaveText(CODIGO);
    await expect(codigo).toHaveCount(0);
    await expect(nombre).toBeFocused();
    await expect(nombre).toHaveValue(NOMBRE);
    await expect(comunidad).toHaveValue('La Rioja');
  });

  await test.step('Editar el nombre y guardar → se actualiza la fila y sigue el filtro', async () => {
    await nombre.fill(EDITADO);
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(tabla.getByRole('rowheader')).toHaveText([EDITADO, 'La Rioja']);
    await expect(guardada).toBeVisible();
    await expect(filtros.getByRole('listitem')).toHaveText(/^\s*La Rioja\s*✕\s*$/);
    await expect(page).toHaveURL('/territorios/provincias?comunidad=17');
  });

  await test.step('Trasladarla a Cantabria → sale del filtro de La Rioja, que sigue puesto', async () => {
    await tabla.getByRole('button', { name: EDITADO, exact: true }).click();
    // El diálogo enfoca Nombre al terminar de abrirse: si ya se estuviera escribiendo la comunidad, cerraría su lista.
    await expect(nombre).toBeFocused();
    await comunidad.fill('cantabria');
    await page.getByRole('option', { name: 'Cantabria', exact: true }).click();
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(tabla.getByRole('rowheader')).toHaveText(['La Rioja']);
    await expect(page).toHaveURL('/territorios/provincias?comunidad=17');
    await expect(nueva).toBeFocused();
  });

  await test.step('Volver a Comunidades autónomas y seguir el recuento de Cantabria → recuentos y provincia en su sitio', async () => {
    await navegacion.getByRole('link', { name: 'Comunidades autónomas' }).click();
    await expect(fila('La Rioja', comunidades).getByRole('cell')).toHaveText(['1', '174']);
    await expect(fila('Cantabria', comunidades).getByRole('cell')).toHaveText(['2', '102']);
    await comunidades.getByRole('link', { name: '2 provincias de Cantabria', exact: true }).click();
    await expect(page).toHaveURL('/territorios/provincias?comunidad=06');
    await expect(tabla.getByRole('rowheader')).toHaveText(['Cantabria', EDITADO]);
    await expect(fila(EDITADO).getByRole('cell')).toHaveText(['Cantabria', '0']);
  });

  await test.step('Borrar, cancelar y volver a borrar → confirmación dentro del mismo diálogo', async () => {
    await tabla.getByRole('button', { name: EDITADO, exact: true }).click();
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName(`¿Borrar ${EDITADO}?`);
    await expect(modal.getByText('La provincia se borrará definitivamente. Esta acción no se puede deshacer.', { exact: true })).toBeVisible();
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await expect(nombre).toHaveValue(EDITADO);
    await expect(comunidad).toHaveValue('Cantabria');
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveAccessibleName(`¿Borrar ${EDITADO}?`);
  });

  await test.step('Confirmar Borrar → desaparece la fila y se anuncia la baja', async () => {
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveCount(0);
    await expect(tabla.getByRole('rowheader')).toHaveText(['Cantabria']);
    await expect(page.getByText(/^✓\s*Provincia borrada\.$/)).toBeVisible();
    await expect(page).toHaveURL('/territorios/provincias?comunidad=06');
  });
});
