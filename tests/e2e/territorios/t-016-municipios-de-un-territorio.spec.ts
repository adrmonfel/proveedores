import { expect, test } from '../_support/test';

test('t-016-municipios-de-un-territorio', async ({ page }) => {
  const COMUNIDAD = 'Comunitat Valenciana';
  const PROVINCIA = 'Castellón/Castelló';
  const EDITADA = 'Castellón/Castelló editada';

  const comunidades = page.getByRole('table', { name: 'Comunidades autónomas' });
  const provincias = page.getByRole('table', { name: 'Provincias', exact: true });
  const municipios = page.getByRole('table', { name: 'Municipios', exact: true });
  const navegacion = page.getByRole('navigation', { name: 'Territorios' });
  const intervalo = page.getByRole('navigation', { name: 'Paginación' }).getByRole('status');
  const filtros = page.getByRole('list', { name: 'Filtros activos' });
  const fila = provincias.getByRole('row').filter({ has: page.getByRole('rowheader', { name: PROVINCIA, exact: true }) });
  const accion = fila.getByRole('button', { name: PROVINCIA, exact: true });
  const modal = page.getByRole('dialog');
  const nombre = modal.getByRole('textbox', { name: 'Nombre' });
  const borrar = modal.getByRole('button', { name: 'Borrar' });
  const enlaceBloqueo = modal.getByRole('link', { name: 'Ver los municipios de Castellón/Castelló', exact: true });

  async function comprobarFiltros(url: string, etiquetas: string[], textoIntervalo: string) {
    await expect(page).toHaveURL(url);
    await expect(filtros.getByRole('listitem')).toHaveText(etiquetas.map((etiqueta) => new RegExp(`^\\s*${etiqueta}\\s*✕\\s*$`)));
    await expect(intervalo).toHaveText(textoIntervalo);
    await expect(municipios.getByRole('rowheader')).toHaveCount(20);
    await expect(modal).toHaveCount(0);
  }

  const comprobarComunidad = async () => {
    await comprobarFiltros('/territorios/municipios?comunidad=10', [COMUNIDAD], '1–20 de 542');
    await expect(municipios.getByRole('cell', { name: COMUNIDAD, exact: true })).toHaveCount(20);
  };
  const comprobarProvincia = async () => {
    await comprobarFiltros('/territorios/municipios?provincia=12', [PROVINCIA], '1–20 de 135');
    await expect(municipios.getByRole('cell', { name: PROVINCIA, exact: true })).toHaveCount(20);
  };
  const comprobarLosDos = () =>
    comprobarFiltros('/territorios/municipios?comunidad=10&provincia=12', [COMUNIDAD, PROVINCIA], '1–20 de 135');
  const quitarFiltro = (etiqueta: string) =>
    filtros.getByRole('button', { name: `Quitar filtro ${etiqueta}`, exact: true }).click();

  await test.step('Pulsar el recuento de una comunidad → sus municipios, sin abrir la fila', async () => {
    await page.goto('/territorios/comunidades');
    await comunidades.getByRole('link', { name: '542 municipios de Comunitat Valenciana', exact: true }).click();
    await comprobarComunidad();
    await expect(navegacion.getByRole('link', { name: 'Municipios', exact: true })).toHaveAttribute('aria-current', 'page');
  });

  await test.step('Ir a Provincias → salen todas: el filtro es solo de los municipios', async () => {
    await navegacion.getByRole('link', { name: 'Provincias', exact: true }).click();
    await expect(page).toHaveURL('/territorios/provincias');
    await expect(provincias.getByRole('rowheader', { name: 'Albacete', exact: true })).toBeVisible();
    await expect(filtros).toHaveCount(0);
  });

  await test.step('Recargar y pulsar el recuento de una provincia → sus municipios, sin abrir la fila', async () => {
    // Si la página de los municipios ya se ha cargado, se cambia de página antes de que el clic llegue a la fila, y no
    // se vería que la abre.
    await page.reload();
    await fila.getByRole('link', { name: '135 municipios de Castellón/Castelló', exact: true }).click();
    await comprobarProvincia();
  });

  await test.step('Abrir una URL con los dos filtros y recargar → se conservan los dos', async () => {
    await page.goto('/territorios/municipios?comunidad=10&provincia=12');
    await comprobarLosDos();
    await page.reload();
    await comprobarLosDos();
  });

  await test.step('Quitar el de la provincia → queda el de la comunidad', async () => {
    await quitarFiltro(PROVINCIA);
    await comprobarComunidad();
    await expect(page.getByRole('button', { name: 'Nuevo municipio' })).toBeFocused();
  });

  await test.step('Volver atrás y quitar el de la comunidad → queda el de la provincia', async () => {
    await page.goBack();
    await comprobarLosDos();
    await quitarFiltro(COMUNIDAD);
    await comprobarProvincia();
  });

  await test.step('Quitar el que queda → municipios de toda España', async () => {
    await quitarFiltro(PROVINCIA);
    await expect(page).toHaveURL('/territorios/municipios');
    await expect(filtros).toHaveCount(0);
    await expect(municipios.getByRole('rowheader', { name: 'Ababuj', exact: true })).toBeVisible();
  });

  await test.step('Borrar una provincia con municipios y Volver → bloqueo y otra vez la edición', async () => {
    await page.goto('/territorios/provincias');
    await accion.click();
    await borrar.click();
    await expect(modal).toHaveAccessibleName('No se puede borrar');
    await expect(enlaceBloqueo).toBeVisible();
    await modal.getByRole('button', { name: 'Volver' }).click();
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await expect(nombre).toHaveValue(PROVINCIA);
  });

  await test.step('Seguir el enlace del bloqueo sin cambios → sus municipios, sin confirmar', async () => {
    await borrar.click();
    await enlaceBloqueo.click();
    await comprobarProvincia();
  });

  await test.step('Seguirlo con cambios y Seguir editando → conserva lo escrito y no navega', async () => {
    await page.goBack();
    await accion.click();
    await nombre.fill(EDITADA);
    await borrar.click();
    await enlaceBloqueo.click();
    await expect(modal).toHaveCount(1);
    await expect(modal).toHaveAccessibleName('Tienes cambios sin guardar');
    await expect(page).toHaveURL('/territorios/provincias');
    await modal.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(modal).toHaveAccessibleName('Editar provincia');
    await expect(nombre).toHaveValue(EDITADA);
  });

  await test.step('Seguirlo con cambios y Descartar cambios → sus municipios', async () => {
    await borrar.click();
    await enlaceBloqueo.click();
    await modal.getByRole('button', { name: 'Descartar cambios' }).click();
    await comprobarProvincia();
  });

  await test.step('Volver a Provincias → la provincia no ha cambiado', async () => {
    await navegacion.getByRole('link', { name: 'Provincias', exact: true }).click();
    await expect(fila.getByRole('cell')).toHaveText([COMUNIDAD, '135']);
    await expect(provincias.getByRole('button', { name: EDITADA, exact: true })).toHaveCount(0);
  });
});
