import { expect, test } from '../_support/test';

test('t-017-buscar-y-paginar-municipios', async ({ page }) => {
  const tabla = page.getByRole('table', { name: 'Municipios', exact: true });
  const nombres = tabla.getByRole('rowheader');
  const buscador = page.getByRole('searchbox', { name: 'Buscar municipio' });
  const filtros = page.getByRole('list', { name: 'Filtros activos' });
  const paginacion = page.getByRole('navigation', { name: 'Paginación' });
  const intervalo = paginacion.getByRole('status');
  const anterior = paginacion.getByRole('button', { name: 'Anterior' });
  const siguiente = paginacion.getByRole('button', { name: 'Siguiente' });

  const PRIMERA = '/territorios/municipios?busqueda=villa&provincia=09';
  const SEGUNDA = `${PRIMERA}&pagina=2`;
  async function comprobarPrimera() {
    await expect(page).toHaveURL(PRIMERA);
    await expect(intervalo).toHaveText('1–20 de 40');
    await expect(nombres).toHaveCount(20);
    await expect(nombres.filter({ hasText: /villa/i })).toHaveCount(20);
    await expect(anterior).toBeDisabled();
    await expect(siguiente).toBeEnabled();
  }
  async function comprobarSegunda() {
    await expect(page).toHaveURL(SEGUNDA);
    await expect(intervalo).toHaveText('21–40 de 40');
    await expect(nombres).toHaveCount(20);
    await expect(nombres.filter({ hasText: /villa/i })).toHaveCount(20);
    await expect(anterior).toBeEnabled();
    await expect(siguiente).toBeDisabled();
  }

  await test.step('Buscar villa en Burgos → primera página de los 40 que hay', async () => {
    await page.goto('/territorios/municipios?provincia=09');
    await expect(intervalo).toHaveText('1–20 de 371');
    await buscador.fill('villa');
    await comprobarPrimera();
  });

  await test.step('Pulsar Siguiente → los otros 20, sin repetir ninguno', async () => {
    const primeros = await nombres.allTextContents();
    await siguiente.click();
    await comprobarSegunda();
    await expect(anterior).toBeFocused();
    const segundos = await nombres.allTextContents();
    expect(new Set([...primeros, ...segundos]).size).toBe(40);
  });

  await test.step('Recargar, atrás y adelante → cada URL enseña su página', async () => {
    await page.reload();
    await comprobarSegunda();
    await expect(buscador).toHaveValue('villa');
    await page.goBack();
    await comprobarPrimera();
    await page.goForward();
    await comprobarSegunda();
  });

  await test.step('Cambiar la búsqueda desde la segunda página → vuelve a la primera', async () => {
    await buscador.fill('vill');
    await expect(page).toHaveURL('/territorios/municipios?busqueda=vill&provincia=09');
    await expect(intervalo).toHaveText('1–20 de 43');
  });

  await test.step('Buscar villal → una sola página, sin Anterior ni Siguiente', async () => {
    await buscador.fill('villal');
    await expect(page).toHaveURL('/territorios/municipios?busqueda=villal&provincia=09');
    await expect(nombres).toHaveText([
      'Junta de Villalba de Losa',
      'Villalba de Duero',
      'Villalbilla de Burgos',
      'Villalbilla de Gumiel',
      'Villaldemiro',
      'Villalmanzo',
    ]);
    await expect(intervalo).toHaveText('1–6 de 6');
    await expect(anterior).toBeDisabled();
    await expect(siguiente).toBeDisabled();
  });

  await test.step('Buscar pena en la Comunitat Valenciana → Penàguila, aunque lleve acento', async () => {
    await page.goto('/territorios/municipios?comunidad=10');
    await buscador.fill('pena');
    await expect(nombres).toHaveText(['Penàguila']);
    await expect(intervalo).toHaveText('1–1 de 1');
  });

  await test.step('Buscar peña → ninguno, porque la ñ es otra letra', async () => {
    await buscador.fill('peña');
    await expect(page.getByText('Ningún municipio coincide con «peña».', { exact: true })).toBeVisible();
    await expect(tabla).toHaveCount(0);
    await expect(paginacion).toHaveCount(0);
  });

  await test.step('Pulsar Borrar búsqueda → buscador vacío y con el foco, y sigue el filtro', async () => {
    await page.getByRole('button', { name: 'Borrar búsqueda' }).click();
    await expect(buscador).toHaveValue('');
    await expect(buscador).toBeFocused();
    await expect(page).toHaveURL('/territorios/municipios?comunidad=10');
    await expect(filtros.getByRole('listitem')).toHaveText(/^\s*Comunitat Valenciana\s*✕\s*$/);
    await expect(intervalo).toHaveText('1–20 de 542');
  });

  await test.step('Buscar LAS ROZAS en Madrid y quitar el filtro → el artículo cuenta y la búsqueda sigue', async () => {
    await page.goto('/territorios/municipios?comunidad=13');
    await buscador.fill('LAS ROZAS');
    await expect(nombres).toHaveText(['Las Rozas de Madrid']);
    await filtros.getByRole('button', { name: 'Quitar filtro Comunidad de Madrid', exact: true }).click();
    await expect(page).toHaveURL('/territorios/municipios?busqueda=LAS%20ROZAS');
    await expect(nombres).toHaveText(['Las Rozas de Madrid', 'Las Rozas de Valdearroyo']);
    await expect(buscador).toHaveValue('LAS ROZAS');
  });

  await test.step('Buscar las%rozas → ninguno, porque el % no es un comodín', async () => {
    await buscador.fill('las%rozas');
    await expect(page.getByText('Ningún municipio coincide con «las%rozas».', { exact: true })).toBeVisible();
  });

  await test.step('Ver el listado en un móvil → sin la columna de la comunidad, que vuelve al ensanchar', async () => {
    const encabezados = tabla.getByRole('columnheader');
    await page.goto('/territorios/municipios?provincia=09');
    await expect(encabezados).toHaveText(['Nombre', 'Provincia', 'Comunidad']);
    await page.setViewportSize({ width: 575, height: 812 });
    await expect(encabezados).toHaveText(['Nombre', 'Provincia']);
    await expect(tabla.getByRole('cell', { name: 'Castilla y León', exact: true })).toHaveCount(0);
    await page.setViewportSize({ width: 576, height: 812 });
    await expect(encabezados).toHaveText(['Nombre', 'Provincia', 'Comunidad']);
  });
});
