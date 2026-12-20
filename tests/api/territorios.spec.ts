import { type APIRequestContext, expect, test } from '@playwright/test';

interface Territorio {
  codigo: string;
  nombre: string;
}

async function pedirLista(request: APIRequestContext, url: string): Promise<Territorio[]> {
  const respuesta = await request.get(url);
  expect(respuesta.status(), url).toBe(200);
  return respuesta.json();
}

/** Una lista de provincias por cada comunidad. */
async function pedirProvincias(request: APIRequestContext): Promise<Territorio[][]> {
  const comunidades = await pedirLista(request, '/api/comunidades');
  return Promise.all(comunidades.map(({ codigo }) => pedirLista(request, `/api/comunidades/${codigo}/provincias`)));
}

function comprobarOrden(territorios: Territorio[]) {
  const nombres = territorios.map((territorio) => territorio.nombre);
  // Se puede comparar con Intl porque casi todos se distinguen en una letra. La excepción es «Castilla - La Mancha» y
  // «Castilla y León»: el guion va antes que la «y», igual que en la base de datos.
  expect(nombres).toEqual(nombres.toSorted(new Intl.Collator('es', { sensitivity: 'base' }).compare));
}

test('salen las 19 comunidades ordenadas por nombre', async ({ request }) => {
  const comunidades = await pedirLista(request, '/api/comunidades');

  expect(comunidades).toHaveLength(19);
  expect(new Set(comunidades.map((comunidad) => comunidad.codigo)).size).toBe(19);
  comprobarOrden(comunidades);
});

test('las provincias de todas las comunidades suman 52, ordenadas por nombre en cada una', async ({ request }) => {
  const listas = await pedirProvincias(request);

  // Por código, para que una provincia repetida no tape a otra que falta
  const codigos = new Set(listas.flat().map((provincia) => provincia.codigo));
  expect(codigos.size).toBe(52);
  expect(listas.flat()).toHaveLength(52);
  listas.forEach(comprobarOrden);
});

test('las provincias de Castilla y León salen ordenadas, con Ávila la primera', async ({ request }) => {
  const provincias = await pedirLista(request, '/api/comunidades/07/provincias');

  expect(provincias.map((provincia) => provincia.nombre)).toEqual([
    'Ávila',
    'Burgos',
    'León',
    'Palencia',
    'Salamanca',
    'Segovia',
    'Soria',
    'Valladolid',
    'Zamora',
  ]);
});

test('los municipios de todas las provincias suman 8.132', async ({ request }) => {
  const provincias = (await pedirProvincias(request)).flat();

  const listas = await Promise.all(
    provincias.map(({ codigo }) => pedirLista(request, `/api/provincias/${codigo}/municipios`)),
  );

  // Por código, para que un municipio repetido no tape a otro que falta
  const codigos = new Set(listas.flat().map((municipio) => municipio.codigo));
  expect(codigos.size).toBe(8132);
  expect(listas.flat()).toHaveLength(8132);
});

test('el municipio 46250 es València, de la provincia 46 y de la comunidad 10', async ({ request }) => {
  const respuesta = await request.get('/api/municipios/46250');

  expect(respuesta.status()).toBe(200);
  expect(await respuesta.json()).toEqual({
    codigo: '46250',
    nombre: 'València',
    provincia: '46',
    comunidad: '10',
  });
});

const noValidos = [
  {
    caso: 'un código de comunidad que no son dos cifras',
    url: '/api/comunidades/4x/provincias',
    error: 'codigo: El código de comunidad autónoma son dos cifras',
  },
  {
    caso: 'un código de provincia que no son dos cifras',
    url: '/api/provincias/4x/municipios',
    error: 'codigo: El código de provincia son dos cifras',
  },
  {
    caso: 'un código de municipio que no son cinco cifras',
    url: '/api/municipios/4625x',
    error: 'codigo: El código de municipio son cinco cifras',
  },
];

for (const { caso, url, error } of noValidos) {
  test(`${caso} da un 400 con los errores en español`, async ({ request }) => {
    const respuesta = await request.get(url);

    expect(respuesta.status()).toBe(400);
    expect(respuesta.headers()['content-type']).toBe('application/problem+json');
    expect(await respuesta.json()).toEqual({
      title: 'Petición no válida',
      status: 400,
      instance: url,
      errors: [error],
    });
  });
}

const noEncontrados = [
  {
    caso: 'una comunidad que no existe',
    url: '/api/comunidades/99/provincias',
    detail: 'No existe ninguna comunidad autónoma con el código 99',
  },
  {
    caso: 'una provincia que no existe',
    url: '/api/provincias/99/municipios',
    detail: 'No existe ninguna provincia con el código 99',
  },
  {
    caso: 'un municipio que no existe',
    url: '/api/municipios/99999',
    detail: 'No existe ningún municipio con el código 99999',
  },
];

for (const { caso, url, detail } of noEncontrados) {
  test(`${caso} da un 404 con su ProblemDetail`, async ({ request }) => {
    const respuesta = await request.get(url);

    expect(respuesta.status()).toBe(404);
    expect(respuesta.headers()['content-type']).toBe('application/problem+json');
    expect(await respuesta.json()).toEqual({ title: 'No encontrado', status: 404, detail, instance: url });
  });
}
