import { expect, test } from '../_support/test';

const CODIGO = '42990';
const CODIGO_TRASLADADO = '44990';
const NOMBRE = 'Las Peñas MF E2E Municipio';
const EDITADO = 'Las Penas MF E2E Municipio';

// En un hook y no en un finally: si el test agota su tiempo, el finally ya no puede hacer peticiones y el municipio se quedaría.
test.afterEach(async ({ request }) => {
  const lista = await request.get('/api/municipios', { params: { busqueda: 'MF E2E Municipio' } });
  expect(lista.ok()).toBe(true);
  const { elementos }: { elementos: { codigo: string; nombre: string }[] } = await lista.json();
  for (const { codigo, nombre } of elementos) {
    if ([CODIGO, CODIGO_TRASLADADO].includes(codigo) && [NOMBRE, EDITADO].includes(nombre)) {
      expect((await request.delete(`/api/municipios/${codigo}`)).status()).toBe(204);
    }
  }
});

test('t-015-crud-municipios', async ({ page }) => {
  const tabla = page.getByRole('table', { name: 'Municipios', exact: true });
  const provincias = page.getByRole('table', { name: 'Provincias', exact: true });
  const navegacion = page.getByRole('navigation', { name: 'Territorios' });
  const intervalo = page.getByRole('navigation', { name: 'Paginación' }).getByRole('status');
  const buscador = page.getByRole('searchbox', { name: 'Buscar municipio' });
  const filtros = page.getByRole('list', { name: 'Filtros activos' });
  const nuevo = page.getByRole('button', { name: 'Nuevo municipio' });
  const modal = page.getByRole('dialog');
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const provincia = modal.getByRole('combobox', { name: 'Provincia' });
  const codigo = modal.getByRole('textbox', { name: 'Código' });
  const datosFijos = modal.getByRole('definition');
  const guardar = modal.getByRole('button', { name: 'Guardar' });
  const guardado = page.getByText(/^✓\s*Municipio guardado\.$/);
  const fila = (texto: string, en = tabla) =>
    en.getByRole('row').filter({ has: page.getByRole('rowheader', { name: texto, exact: true }) });

  await test.step('Ir a Municipios desde la navegación → primera página de los 8.132 municipios', async () => {
    await page.goto('/');
    await navegacion.getByRole('link', { name: 'Municipios', exact: true }).click();
    await expect(page).toHaveURL('/territorios/municipios');
    await expect(page).toHaveTitle('Municipios - Mestral Fusta');
    await expect(navegacion.getByRole('link')).toHaveText(['Comunidades autónomas', 'Provincias', 'Municipios', 'Elegir municipio']);
    await expect(navegacion.getByRole('link', { name: 'Municipios', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(navegacion.getByRole('link', { name: 'Provincias', exact: true })).not.toHaveAttribute('aria-current');
    await expect(navegacion.getByRole('link', { name: 'Elegir municipio' })).not.toHaveAttribute('aria-current');
    await expect(tabla.getByRole('columnheader')).toHaveText(['Nombre', 'Provincia', 'Comunidad']);
    await expect(tabla.getByRole('rowheader')).toHaveCount(20);
    await expect(fila('Ababuj').getByRole('cell')).toHaveText(['Teruel', 'Aragón']);
    await expect(intervalo).toHaveText('1–20 de 8.132');
    await expect(filtros).toHaveCount(0);
  });

  await test.step('Guardar el alta vacía → error en el nombre y en la provincia', async () => {
    await nuevo.click();
    await expect(modal).toHaveAccessibleName('Nuevo municipio');
    await expect(nombre).toBeFocused();
    await guardar.click();
    await expect(modal.getByText('El nombre es obligatorio.')).toBeVisible();
    await expect(modal.getByText('Elige una provincia de la lista.')).toBeVisible();
    await expect(codigo).toBeDisabled();
    await expect(nombre).toBeFocused();
  });

  await test.step('Elegir Soria y escribir un código corto → prefijo, comunidad y error en el código', async () => {
    await nombre.fill(NOMBRE);
    await provincia.fill('soria');
    await page.getByRole('option', { name: 'Soria', exact: true }).click();
    await expect(datosFijos).toHaveText('Castilla y León');
    await expect(codigo).toHaveAccessibleName('Código, empieza por 42');
    await codigo.fill('99');
    await guardar.click();
    await expect(modal.getByText('Escribe solo las tres últimas cifras.')).toBeVisible();
    await expect(codigo).toBeFocused();
  });

  await test.step('Completar el código y guardar → un municipio más y el aviso de guardado', async () => {
    await codigo.fill('990');
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(guardado).toBeVisible();
    await expect(intervalo).toHaveText('1–20 de 8.133');
    // Con el siguiente guardado se verían un momento los dos avisos.
    await expect(guardado).toBeHidden();
  });

  await test.step('Buscarlo y abrir la fila por teclado → código de solo lectura y datos guardados', async () => {
    await buscador.fill('las peñas mf e2e');
    await expect(tabla.getByRole('rowheader')).toHaveText([NOMBRE]);
    await expect(fila(NOMBRE).getByRole('cell')).toHaveText(['Soria', 'Castilla y León']);
    await expect(intervalo).toHaveText('1–1 de 1');
    const accion = tabla.getByRole('button', { name: NOMBRE, exact: true });
    await accion.focus();
    await accion.press('Enter');
    await expect(modal).toHaveAccessibleName('Editar municipio');
    await expect(datosFijos).toHaveText(['Castilla y León', CODIGO]);
    await expect(codigo).toHaveCount(0);
    await expect(nombre).toBeFocused();
    await expect(nombre).toHaveValue(NOMBRE);
    await expect(provincia).toHaveValue('Soria');
  });

  await test.step('Editar el nombre y guardar → la búsqueda, que sigue puesta, ya no lo encuentra', async () => {
    await nombre.fill(EDITADO);
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(guardado).toBeVisible();
    await expect(page.getByText('Ningún municipio coincide con «las peñas mf e2e».', { exact: true })).toBeVisible();
    await expect(buscador).toHaveValue('las peñas mf e2e');
    await expect(nuevo).toBeFocused();
    await expect(guardado).toBeHidden();
  });

  await test.step('Cambiarlo a Teruel → prefijo y comunidad nuevos, y hay que escribir el resto del código', async () => {
    await buscador.fill('las penas mf e2e');
    await tabla.getByRole('button', { name: EDITADO, exact: true }).click();
    // El diálogo enfoca Nombre al terminar de abrirse: si ya se estuviera escribiendo la provincia, cerraría su lista.
    await expect(nombre).toBeFocused();
    await provincia.fill('teruel');
    await page.getByRole('option', { name: 'Teruel', exact: true }).click();
    await expect(datosFijos).toHaveText('Aragón');
    await expect(codigo).toHaveAccessibleName('Código, empieza por 44');
    await expect(codigo).toHaveValue('');
    await guardar.click();
    await expect(modal.getByText('Faltan las tres últimas cifras del código.')).toBeVisible();
  });

  await test.step('Escribir el código de destino y guardar → el municipio es de Teruel, con su código nuevo', async () => {
    await codigo.fill('990');
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(guardado).toBeVisible();
    await expect(fila(EDITADO).getByRole('cell')).toHaveText(['Teruel', 'Aragón']);
    await expect(intervalo).toHaveText('1–1 de 1');
    await tabla.getByRole('button', { name: EDITADO, exact: true }).click();
    await expect(datosFijos).toHaveText(['Aragón', CODIGO_TRASLADADO]);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
  });

  await test.step('Ir a Provincias y seguir el recuento de Teruel → recuentos y total al día', async () => {
    await navegacion.getByRole('link', { name: 'Provincias', exact: true }).click();
    await expect(fila('Soria', provincias).getByRole('cell')).toHaveText(['Castilla y León', '183']);
    await expect(fila('Teruel', provincias).getByRole('cell')).toHaveText(['Aragón', '237']);
    await provincias.getByRole('link', { name: '237 municipios de Teruel', exact: true }).click();
    await expect(page).toHaveURL('/territorios/municipios?provincia=44');
    await expect(intervalo).toHaveText('1–20 de 237');
  });

  await test.step('Borrar, cancelar y volver a borrar → confirmación dentro del mismo diálogo', async () => {
    await buscador.fill('las penas mf e2e');
    await tabla.getByRole('button', { name: EDITADO, exact: true }).click();
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName(`¿Borrar ${EDITADO}?`);
    await expect(modal.getByText('El municipio se borrará definitivamente. Esta acción no se puede deshacer.', { exact: true })).toBeVisible();
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await expect(modal).toHaveAccessibleName('Editar municipio');
    await expect(nombre).toHaveValue(EDITADO);
    await expect(provincia).toHaveValue('Teruel');
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveAccessibleName(`¿Borrar ${EDITADO}?`);
  });

  await test.step('Confirmar Borrar → deja de salir y se anuncia la baja', async () => {
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveCount(0);
    await expect(page.getByText(/^✓\s*Municipio borrado\.$/)).toBeVisible();
    await expect(page.getByText('Ningún municipio coincide con «las penas mf e2e».', { exact: true })).toBeVisible();
  });

  await test.step('Borrar la búsqueda y quitar el filtro → quedan los municipios que había', async () => {
    await page.getByRole('button', { name: 'Borrar búsqueda' }).click();
    await expect(intervalo).toHaveText('1–20 de 236');
    await filtros.getByRole('button', { name: 'Quitar filtro Teruel', exact: true }).click();
    await expect(page).toHaveURL('/territorios/municipios');
    await expect(intervalo).toHaveText('1–20 de 8.132');
  });
});
