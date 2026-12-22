import { expect, test } from '../_support/test';

test('t-014-provincias-de-una-comunidad', async ({ page }) => {
  const COMUNIDAD = 'Comunitat Valenciana';
  const EDITADO = 'Comunitat Valenciana editada';
  const URL_FILTRADA = '/territorios/provincias?comunidad=10';

  const comunidades = page.getByRole('table', { name: 'Comunidades autónomas' });
  const provincias = page.getByRole('table', { name: 'Provincias', exact: true });
  const navegacion = page.getByRole('navigation', { name: 'Territorios' });
  const filtros = page.getByRole('list', { name: 'Filtros activos' });
  const fila = comunidades.getByRole('row').filter({ has: page.getByRole('rowheader', { name: COMUNIDAD, exact: true }) });
  const accion = fila.getByRole('button', { name: COMUNIDAD, exact: true });
  const modal = page.getByRole('dialog');
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const enlaceBloqueo = modal.getByRole('link', { name: 'Ver las provincias de Comunitat Valenciana', exact: true });

  async function comprobarFiltro() {
    await expect(page).toHaveURL(URL_FILTRADA);
    await expect(filtros.getByRole('listitem')).toHaveText(/^\s*Comunitat Valenciana\s*✕\s*$/);
    await expect(provincias.getByRole('rowheader')).toHaveText(['Alicante/Alacant', 'Castellón/Castelló', 'Valencia/València']);
    await expect(modal).toHaveCount(0);
  }

  async function cambiarYPulsarEnlace() {
    await accion.click();
    await nombre.fill(EDITADO);
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await enlaceBloqueo.click();
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await expect(page).toHaveURL('/territorios/comunidades');
  }

  await test.step('Pulsar el recuento de provincias → listado filtrado, sin abrir la fila', async () => {
    await page.goto('/territorios/comunidades');
    await fila.getByRole('link', { name: '3 provincias de Comunitat Valenciana', exact: true }).click();
    await comprobarFiltro();
    await expect(navegacion.getByRole('link', { name: 'Provincias', exact: true })).toHaveAttribute('aria-current', 'page');
  });

  await test.step('Recargar → sigue el filtro', async () => {
    await page.reload();
    await comprobarFiltro();
  });

  await test.step('Pulsar la ✕ del filtro → todas las provincias', async () => {
    await filtros.getByRole('button', { name: 'Quitar filtro Comunitat Valenciana', exact: true }).click();
    await expect(page).toHaveURL('/territorios/provincias');
    await expect(filtros).toHaveCount(0);
    await expect(provincias.getByRole('rowheader', { name: 'Albacete', exact: true })).toBeVisible();
    await expect(provincias.getByRole('rowheader', { name: 'Zaragoza', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nueva provincia' })).toBeFocused();
  });

  await test.step('Volver atrás dos veces → el filtro y después las comunidades', async () => {
    await page.goBack();
    await comprobarFiltro();
    await page.goBack();
    await expect(page).toHaveURL('/territorios/comunidades');
    await expect(accion).toBeVisible();
  });

  await test.step('Seguir el enlace del bloqueo sin cambios → sus provincias, sin confirmar', async () => {
    await accion.click();
    await modal.getByRole('button', { name: 'Borrar' }).click();
    await expect(modal).toHaveAccessibleName('No se puede borrar');
    await enlaceBloqueo.click();
    await comprobarFiltro();
  });

  await test.step('Seguirlo con cambios y Seguir editando → conserva lo escrito y no navega', async () => {
    await page.goBack();
    await cambiarYPulsarEnlace();
    await modal.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(modal).toHaveAccessibleName('Editar comunidad autónoma');
    await expect(nombre).toHaveValue(EDITADO);
  });

  await test.step('Cancelar y Descartar cambios → cierra y olvida el destino pendiente', async () => {
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await modal.getByRole('button', { name: 'Descartar cambios' }).click();
    await expect(modal).toHaveCount(0);
    // El foco vuelve a la fila al cerrar: si navegara, la fila ya no estaría.
    await expect(accion).toBeFocused();
    await expect(page).toHaveURL('/territorios/comunidades');
  });

  await test.step('Seguirlo con cambios y Descartar cambios → sus provincias', async () => {
    await cambiarYPulsarEnlace();
    await modal.getByRole('button', { name: 'Descartar cambios' }).click();
    await comprobarFiltro();
  });

  await test.step('Volver a Comunidades autónomas → la comunidad no ha cambiado', async () => {
    await navegacion.getByRole('link', { name: 'Comunidades autónomas' }).click();
    await expect(fila.getByRole('cell')).toHaveText(['3', '542']);
    await expect(comunidades.getByRole('button', { name: EDITADO, exact: true })).toHaveCount(0);
  });

  await test.step('Ver los tres listados en un móvil de 375 px → la tabla cabe sin desplazarse en horizontal', async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const [enlace, columnas] of [['Comunidades autónomas', 3], ['Provincias', 3], ['Municipios', 2]] as const) {
      await navegacion.getByRole('link', { name: enlace, exact: true }).click();
      await expect(page.getByRole('table', { name: enlace, exact: true }).getByRole('columnheader')).toHaveCount(columnas);
      const region = page.getByRole('region', { name: 'Resultados del listado' });
      await expect.poll(() => region.evaluate((r) => r.scrollWidth - r.clientWidth), { message: enlace }).toBe(0);
    }
  });
});
