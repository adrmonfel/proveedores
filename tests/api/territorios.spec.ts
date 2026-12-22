import { type APIRequestContext, expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface Territorio {
  codigo: string;
  nombre: string;
}

interface Comunidad extends Territorio {
  provincias: number;
  municipios: number;
}

async function pedirLista<T extends Territorio = Territorio>(request: APIRequestContext, url: string): Promise<T[]> {
  const respuesta = await request.get(url);
  expect(respuesta.status(), url).toBe(200);
  return respuesta.json();
}

/** Una lista de provincias por cada comunidad. */
async function pedirProvincias(request: APIRequestContext): Promise<Territorio[][]> {
  const comunidades = await pedirLista(request, '/api/comunidades');
  return Promise.all(comunidades.map(({ codigo }) => pedirLista(request, `/api/comunidades/${codigo}/provincias`)));
}

// V1 conserva la forma INE original con la que ordena MariaDB, aunque la API muestra nombres naturales.
const migracion = readFileSync(join(import.meta.dirname, '../../backend/src/main/resources/db/migration/V1__crear_territorios.sql'), 'utf8');
function nombresIne(tabla: string): Map<string, string> {
  const filas = migracion.matchAll(new RegExp(`^INSERT INTO ${tabla} .+ VALUES \\('([0-9]+)', '((?:''|[^'])*)'[,)]`, 'gm'));
  return new Map(Array.from(filas, ([, codigo, nombre]) => [codigo, nombre.replaceAll("''", "'")]));
}

const nombresComunidades = nombresIne('comunidad_autonoma');
const nombresProvincias = nombresIne('provincia');
const nombresMunicipios = nombresIne('municipio');

function comprobarOrden(territorios: Territorio[], nombres: Map<string, string>) {
  const ine = territorios.map(({ codigo }) => {
    const nombre = nombres.get(codigo);
    expect(nombre, codigo).toBeDefined();
    return nombre!;
  });
  expect(ine).toEqual(ine.toSorted(new Intl.Collator('es', { sensitivity: 'base' }).compare));
}

test('salen las 19 comunidades ordenadas por nombre', async ({ request }) => {
  const comunidades = await pedirLista<Comunidad>(request, '/api/comunidades');

  expect(comunidades).toHaveLength(19);
  expect(new Set(comunidades.map((comunidad) => comunidad.codigo)).size).toBe(19);
  comprobarOrden(comunidades, nombresComunidades);
  expect(comunidades.find(({ codigo }) => codigo === '14')?.nombre).toBe('Región de Murcia');
  expect(comunidades.find(({ codigo }) => codigo === '04')?.nombre).toBe('Illes Balears');
  expect(comunidades.reduce((total, comunidad) => total + comunidad.provincias, 0)).toBe(52);
  expect(comunidades.reduce((total, comunidad) => total + comunidad.municipios, 0)).toBe(8132);
});

test('las provincias de todas las comunidades suman 52, ordenadas por nombre en cada una', async ({ request }) => {
  const listas = await pedirProvincias(request);

  // Por código, para que una provincia repetida no tape a otra que falta
  const codigos = new Set(listas.flat().map((provincia) => provincia.codigo));
  expect(codigos.size).toBe(52);
  expect(listas.flat()).toHaveLength(52);
  listas.forEach(lista => comprobarOrden(lista, nombresProvincias));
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
  // Madrid incluye «Rozas de Madrid, Las», un caso que revela si se ordena el nombre mostrado.
  const madrid = listas[provincias.findIndex(({ codigo }) => codigo === '28')];
  comprobarOrden(madrid, nombresMunicipios);
  expect(madrid.find(({ codigo }) => codigo === '28127')?.nombre).toBe('Las Rozas de Madrid');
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


test('los recuentos corresponden a sus provincias y municipios', async ({ request }) => {
  const comunidades = await pedirLista<Comunidad>(request, '/api/comunidades');
  await Promise.all(comunidades.map(async comunidad => {
    const provincias = await pedirLista(request, `/api/comunidades/${comunidad.codigo}/provincias`);
    expect(comunidad.provincias, comunidad.nombre).toBe(provincias.length);
    const municipios = await Promise.all(provincias.map(({ codigo }) => pedirLista(request, `/api/provincias/${codigo}/municipios`)));
    expect(comunidad.municipios, comunidad.nombre).toBe(municipios.flat().length);
  }));
});

const URI_COMUNIDADES = '/api/comunidades';

async function comprobarConflicto(respuesta: Awaited<ReturnType<APIRequestContext['post']>>, campo: 'codigo' | 'nombre') {
  expect(respuesta.status()).toBe(409);
  expect(respuesta.headers()['content-type']).toBe('application/problem+json');
  expect(await respuesta.json()).toMatchObject({ title: 'Conflicto', status: 409, tipo: 'unicidad', campo });
}

test('crea, edita y borra comunidades con nombres naturales y código de texto', async ({ request }) => {
  const codigo = '00';
  const nombre = 'La Peña de Prueba MF Comunidades';
  const nuevoNombre = 'Región de Prueba MF Comunidades';
  let creada = false;
  try {
    const alta = await request.post(URI_COMUNIDADES, { data: { codigo, nombre } });
    creada = alta.status() === 201;
    expect(alta.status()).toBe(201);
    expect(await alta.json()).toEqual({ codigo, nombre, provincias: 0, municipios: 0 });
    let lista = await pedirLista<Comunidad>(request, URI_COMUNIDADES);
    expect(lista.find(c => c.codigo === codigo)).toEqual({ codigo, nombre, provincias: 0, municipios: 0 });
    expect(await pedirLista(request, `${URI_COMUNIDADES}/${codigo}/provincias`)).toEqual([]);

    const repetida = await request.put(`${URI_COMUNIDADES}/${codigo}`, { data: { nombre } });
    expect(repetida.status()).toBe(200);
    const edicion = await request.put(`${URI_COMUNIDADES}/${codigo}`, { data: { nombre: nuevoNombre } });
    expect(edicion.status()).toBe(200);
    expect(await edicion.json()).toEqual({ codigo, nombre: nuevoNombre, provincias: 0, municipios: 0 });
    lista = await pedirLista<Comunidad>(request, URI_COMUNIDADES);
    expect(lista.find(c => c.codigo === codigo)?.nombre).toBe(nuevoNombre);

    const baja = await request.delete(`${URI_COMUNIDADES}/${codigo}`);
    expect(baja.status()).toBe(204);
    creada = false;
    expect((await pedirLista(request, URI_COMUNIDADES)).some(c => c.codigo === codigo)).toBe(false);
    expect((await request.put(`${URI_COMUNIDADES}/${codigo}`, { data: { nombre } })).status()).toBe(404);
    expect((await request.delete(`${URI_COMUNIDADES}/${codigo}`)).status()).toBe(404);
  } finally {
    if (creada) expect((await request.delete(`${URI_COMUNIDADES}/${codigo}`)).status()).toBe(204);
  }
});

test('los nombres son únicos con la comparación española, incluida la ñ', async ({ request }) => {
  const primera = '90';
  const segunda = '91';
  const nombre = 'La Peña de Prueba MF Unicidad';
  const creadas = new Set<string>();
  try {
    const alta = await request.post(URI_COMUNIDADES, { data: { codigo: primera, nombre } });
    if (alta.status() === 201) creadas.add(primera);
    expect(alta.status()).toBe(201);
    await comprobarConflicto(await request.post(URI_COMUNIDADES, { data: { codigo: primera, nombre: 'Otro nombre MF' } }), 'codigo');
    const duplicada = await request.post(URI_COMUNIDADES, { data: { codigo: segunda, nombre: 'LA PÉÑA DE PRUEBA MF UNICIDAD' } });
    if (duplicada.status() === 201) creadas.add(segunda);
    await comprobarConflicto(duplicada, 'nombre');

    const distinta = await request.post(URI_COMUNIDADES, { data: { codigo: segunda, nombre: 'La Pena de Prueba MF Unicidad' } });
    if (distinta.status() === 201) creadas.add(segunda);
    expect(distinta.status()).toBe(201);
    await comprobarConflicto(await request.put(`${URI_COMUNIDADES}/${segunda}`, { data: { nombre } }), 'nombre');

    // Incluso la parte del nombre que se desplaza para la forma INE compara sin tilde ni mayúsculas.
    await comprobarConflicto(await request.put(`${URI_COMUNIDADES}/${segunda}`, { data: { nombre: 'REGION DE MURCIA' } }), 'nombre');
  } finally {
    for (const codigo of creadas) expect((await request.delete(`${URI_COMUNIDADES}/${codigo}`)).status()).toBe(204);
  }
});

test('devuelve 409 si se intenta borrar una comunidad con provincias', async ({ request }) => {
  const respuesta = await request.delete(`${URI_COMUNIDADES}/10`);
  expect(respuesta.status()).toBe(409);
  expect(respuesta.headers()['content-type']).toBe('application/problem+json');
  expect(await respuesta.json()).toMatchObject({ status: 409, tipo: 'dependencias', dependiente: 'provincias', cantidad: 3 });
});

test('valida el formato del código y el nombre obligatorio', async ({ request }) => {
  const creadas = new Set<string>();
  try {
    const casos = [
      { data: { codigo: '9x', nombre: 'Prueba MF' }, status: 400 },
      { data: { codigo: '9', nombre: 'Prueba MF' }, status: 400 },
      { data: { codigo: '90', nombre: ' ' }, status: 400 },
      { data: { codigo: '90', nombre: 'x'.repeat(101) }, status: 400 },
      { data: { codigo: '90', nombre: 'La ' + 'x'.repeat(97) }, status: 422 },
    ];
    for (const { data, status } of casos) {
      const respuesta = await request.post(URI_COMUNIDADES, { data });
      if (respuesta.status() === 201) creadas.add(data.codigo);
      expect(respuesta.status()).toBe(status);
    }
    expect((await request.put(`${URI_COMUNIDADES}/9x`, { data: { nombre: 'Prueba MF' } })).status()).toBe(400);
    expect((await request.delete(`${URI_COMUNIDADES}/9x`)).status()).toBe(400);
  } finally {
    for (const codigo of creadas) expect((await request.delete(`${URI_COMUNIDADES}/${codigo}`)).status()).toBe(204);
  }
});

test('las altas simultáneas respetan la unicidad del código y del nombre', async ({ request }) => {
  const creadas = new Set<string>();
  try {
    for (const [campo, altas] of [
      ['codigo', [{ codigo: '92', nombre: 'Prueba MF concurrencia código A' }, { codigo: '92', nombre: 'Prueba MF concurrencia código B' }]],
      ['nombre', [{ codigo: '93', nombre: 'Prueba MF concurrencia nombre' }, { codigo: '94', nombre: 'Prueba MF concurrencia nombre' }]],
    ] as const) {
      const respuestas = await Promise.all(altas.map(async data => {
        const respuesta = await request.post(URI_COMUNIDADES, { data });
        if (respuesta.status() === 201) creadas.add(data.codigo);
        return respuesta;
      }));
      expect(respuestas.map(r => r.status()).sort()).toEqual([201, 409]);
      await comprobarConflicto(respuestas.find(r => r.status() === 409)!, campo);
    }
  } finally {
    for (const codigo of creadas) expect((await request.delete(`${URI_COMUNIDADES}/${codigo}`)).status()).toBe(204);
  }
});

const URI_PROVINCIAS = '/api/provincias';
const URI_MUNICIPIOS = '/api/municipios';

interface Provincia extends Territorio {
  comunidad: Territorio;
  municipios: number;
}

interface Temporales {
  comunidades: Set<string>;
  provincias: Set<string>;
  municipios: Set<string>;
}

type Respuesta = Awaited<ReturnType<APIRequestContext['post']>>;

// Estas pruebas van en este fichero porque Playwright ejecuta en serie las de un mismo fichero: así no cambian los
// datos mientras otras comprueban los totales oficiales. Los códigos y nombres son exclusivos de cada prueba.

/** Ejecuta la prueba y borra lo que haya creado: los municipios, sus provincias y las comunidades de estas. */
async function conTemporales(request: APIRequestContext, prueba: (temporales: Temporales) => Promise<void>) {
  const temporales: Temporales = { comunidades: new Set(), provincias: new Set(), municipios: new Set() };
  try {
    await prueba(temporales);
  } finally {
    const bajas: [string, number][] = [];
    for (const codigo of temporales.municipios) {
      bajas.push([`municipio ${codigo}`, (await request.delete(`${URI_MUNICIPIOS}/${codigo}`)).status()]);
    }
    for (const codigo of temporales.provincias) {
      bajas.push([`provincia ${codigo}`, (await request.delete(`${URI_PROVINCIAS}/${codigo}`)).status()]);
    }
    for (const codigo of temporales.comunidades) {
      bajas.push([`comunidad ${codigo}`, (await request.delete(`${URI_COMUNIDADES}/${codigo}`)).status()]);
    }
    expect(bajas.filter(([, estado]) => estado !== 204), 'datos de prueba sin borrar').toEqual([]);
  }
}

async function altaComunidad(request: APIRequestContext, temporales: Temporales, codigo: string, nombre: string) {
  const respuesta = await request.post(URI_COMUNIDADES, { data: { codigo, nombre } });
  if (respuesta.status() === 201) temporales.comunidades.add(codigo);
  expect(respuesta.status(), `alta de la comunidad ${codigo}`).toBe(201);
}

/** No comprueba el estado, porque la respuesta esperada puede ser un error. */
async function altaProvincia(
  request: APIRequestContext,
  temporales: Temporales,
  data: { codigo: string; nombre: string; comunidad: string },
): Promise<Respuesta> {
  const respuesta = await request.post(URI_PROVINCIAS, { data });
  if (respuesta.status() === 201) temporales.provincias.add(data.codigo);
  return respuesta;
}

async function pedirComunidad(request: APIRequestContext, codigo: string): Promise<Comunidad | undefined> {
  return (await pedirLista<Comunidad>(request, URI_COMUNIDADES)).find((comunidad) => comunidad.codigo === codigo);
}

async function comprobarNoEncontrado(respuesta: Respuesta, detail: string) {
  expect(respuesta.status()).toBe(404);
  expect(respuesta.headers()['content-type']).toBe('application/problem+json');
  expect(await respuesta.json()).toMatchObject({ title: 'No encontrado', status: 404, detail });
}

test('salen las 52 provincias ordenadas por nombre INE, con su comunidad y sus municipios', async ({ request }) => {
  const provincias = await pedirLista<Provincia>(request, URI_PROVINCIAS);

  expect(provincias).toHaveLength(52);
  expect(new Set(provincias.map(({ codigo }) => codigo)).size).toBe(52);
  comprobarOrden(provincias, nombresProvincias);
  expect(provincias.reduce((total, { municipios }) => total + municipios, 0)).toBe(8132);
  expect(provincias.find(({ codigo }) => codigo === '07')).toEqual({
    codigo: '07',
    nombre: 'Illes Balears',
    comunidad: { codigo: '04', nombre: 'Illes Balears' },
    municipios: 67,
  });
  await Promise.all(
    provincias.map(async ({ codigo, nombre, municipios }) => {
      const lista = await pedirLista(request, `${URI_PROVINCIAS}/${codigo}/municipios`);
      expect(municipios, nombre).toBe(lista.length);
    }),
  );
});

test('el filtro por comunidad deja solo sus provincias, en el mismo orden', async ({ request }) => {
  const todas = await pedirLista<Provincia>(request, URI_PROVINCIAS);
  const comunidades = await pedirLista<Comunidad>(request, URI_COMUNIDADES);

  await Promise.all(
    comunidades.map(async ({ codigo, nombre, provincias, municipios }) => {
      const filtradas = await pedirLista<Provincia>(request, `${URI_PROVINCIAS}?comunidad=${codigo}`);
      expect(filtradas, nombre).toEqual(todas.filter(({ comunidad }) => comunidad.codigo === codigo));
      expect(filtradas, nombre).toHaveLength(provincias);
      expect(filtradas.reduce((total, provincia) => total + provincia.municipios, 0), nombre).toBe(municipios);
      for (const { comunidad } of filtradas) expect(comunidad).toEqual({ codigo, nombre });

      const selector = await pedirLista(request, `${URI_COMUNIDADES}/${codigo}/provincias`);
      expect(filtradas.map((provincia) => provincia.codigo), nombre).toEqual(selector.map((provincia) => provincia.codigo));
    }),
  );
});

test('el filtro distingue una comunidad sin provincias, una que no existe y un código no válido', async ({ request }) => {
  await conTemporales(request, async (temporales) => {
    await altaComunidad(request, temporales, '80', 'Prueba MF filtro de provincias');
    expect(await pedirLista(request, `${URI_PROVINCIAS}?comunidad=80`)).toEqual([]);
  });

  await comprobarNoEncontrado(
    await request.get(`${URI_PROVINCIAS}?comunidad=80`),
    'No existe ninguna comunidad autónoma con el código 80',
  );
  const noValido = await request.get(`${URI_PROVINCIAS}?comunidad=4x`);
  expect(noValido.status()).toBe(400);
  expect(await noValido.json()).toMatchObject({
    errors: ['comunidad: El código de comunidad autónoma son dos cifras'],
  });
});

test('crea, edita, cambia de comunidad y borra una provincia, y actualiza los recuentos', async ({ request }) => {
  await conTemporales(request, async (temporales) => {
    const origen = { codigo: '80', nombre: 'Prueba MF comunidad de origen' };
    const destino = { codigo: '81', nombre: 'Región de Prueba MF comunidad de destino' };
    await altaComunidad(request, temporales, origen.codigo, origen.nombre);
    await altaComunidad(request, temporales, destino.codigo, destino.nombre);

    // El código 00 comprueba que se conserva como texto.
    const codigo = '00';
    const nombre = 'La Peña de Prueba MF Provincias';
    const alta = await altaProvincia(request, temporales, { codigo, nombre, comunidad: origen.codigo });
    expect(alta.status()).toBe(201);
    expect(await alta.json()).toEqual({ codigo, nombre, comunidad: origen, municipios: 0 });
    expect(await pedirLista(request, `${URI_PROVINCIAS}?comunidad=${origen.codigo}`)).toEqual([
      { codigo, nombre, comunidad: origen, municipios: 0 },
    ]);
    expect(await pedirComunidad(request, origen.codigo)).toMatchObject({ provincias: 1, municipios: 0 });

    // La comunidad ya no se puede borrar.
    const bloqueada = await request.delete(`${URI_COMUNIDADES}/${origen.codigo}`);
    expect(bloqueada.status()).toBe(409);
    expect(await bloqueada.json()).toMatchObject({ tipo: 'dependencias', dependiente: 'provincias', cantidad: 1 });

    // Guardar sin cambios no choca con su propio nombre.
    const url = `${URI_PROVINCIAS}/${codigo}`;
    expect((await request.put(url, { data: { nombre, comunidad: origen.codigo } })).status()).toBe(200);

    const nuevoNombre = "L'Horta de Prueba MF Provincias";
    const edicion = await request.put(url, { data: { nombre: nuevoNombre, comunidad: destino.codigo } });
    expect(edicion.status()).toBe(200);
    expect(await edicion.json()).toEqual({ codigo, nombre: nuevoNombre, comunidad: destino, municipios: 0 });

    // El selector y los recuentos siguen a la provincia.
    expect(await pedirLista(request, `${URI_COMUNIDADES}/${origen.codigo}/provincias`)).toEqual([]);
    expect(await pedirLista(request, `${URI_COMUNIDADES}/${destino.codigo}/provincias`)).toEqual([
      { codigo, nombre: nuevoNombre },
    ]);
    expect(await pedirComunidad(request, origen.codigo)).toMatchObject({ provincias: 0 });
    expect(await pedirComunidad(request, destino.codigo)).toMatchObject({ provincias: 1 });

    const baja = await request.delete(url);
    expect(baja.status()).toBe(204);
    temporales.provincias.delete(codigo);
    expect((await pedirLista(request, URI_PROVINCIAS)).some((provincia) => provincia.codigo === codigo)).toBe(false);
    expect(await pedirComunidad(request, destino.codigo)).toMatchObject({ provincias: 0 });

    const detalle = `No existe ninguna provincia con el código ${codigo}`;
    await comprobarNoEncontrado(await request.put(url, { data: { nombre, comunidad: origen.codigo } }), detalle);
    await comprobarNoEncontrado(await request.delete(url), detalle);
  });
});

test('una provincia nueva sale en su sitio del orden INE, no en el de su nombre natural', async ({ request }) => {
  await conTemporales(request, async (temporales) => {
    // En forma INE es «Zamorana de Prueba MF, La»: va detrás de Zamora y no con la L.
    const alta = await altaProvincia(request, temporales, {
      codigo: '60',
      nombre: 'La Zamorana de Prueba MF',
      comunidad: '07',
    });
    expect(alta.status()).toBe(201);

    const nombres = (await pedirLista(request, `${URI_PROVINCIAS}?comunidad=07`)).map(({ nombre }) => nombre);
    expect(nombres.slice(-2)).toEqual(['Zamora', 'La Zamorana de Prueba MF']);
  });
});

test('al cambiar de comunidad una provincia, todos sus municipios pasan a la nueva', async ({ request }) => {
  // Con una provincia oficial, que ya tiene muchos municipios y vuelve a su comunidad en el `finally`.
  const codigo = '07';
  const url = `${URI_PROVINCIAS}/${codigo}`;
  const original = (await pedirLista<Provincia>(request, URI_PROVINCIAS)).find((p) => p.codigo === codigo)!;
  const comunidadOriginal = await pedirComunidad(request, original.comunidad.codigo);
  const municipios = await pedirLista(request, `${url}/municipios`);
  const comunidadesDeSusMunicipios = async () => {
    const detalles = await Promise.all(municipios.map(({ codigo }) => request.get(`/api/municipios/${codigo}`)));
    const comunidades = await Promise.all(detalles.map(async (detalle) => (await detalle.json()).comunidad));
    return [...new Set(comunidades)];
  };
  expect(municipios.length).toBeGreaterThan(1);

  await conTemporales(request, async (temporales) => {
    const destino = { codigo: '80', nombre: 'Prueba MF cambio de comunidad' };
    await altaComunidad(request, temporales, destino.codigo, destino.nombre);
    try {
      const traslado = await request.put(url, { data: { nombre: original.nombre, comunidad: destino.codigo } });
      expect(traslado.status()).toBe(200);
      expect(await traslado.json()).toEqual({ ...original, comunidad: destino });

      expect(await comunidadesDeSusMunicipios()).toEqual([destino.codigo]);
      expect(await pedirLista(request, `${url}/municipios`)).toEqual(municipios);
      expect(await pedirLista(request, `${URI_COMUNIDADES}/${destino.codigo}/provincias`)).toEqual([
        { codigo, nombre: original.nombre },
      ]);
      expect(await pedirComunidad(request, destino.codigo)).toMatchObject({
        provincias: 1,
        municipios: municipios.length,
      });
      expect(await pedirComunidad(request, original.comunidad.codigo)).toMatchObject({
        provincias: comunidadOriginal!.provincias - 1,
        municipios: comunidadOriginal!.municipios - municipios.length,
      });
    } finally {
      const vuelta = await request.put(url, {
        data: { nombre: original.nombre, comunidad: original.comunidad.codigo },
      });
      expect(vuelta.status(), 'la provincia oficial tiene que volver a su comunidad').toBe(200);
      expect(await vuelta.json()).toEqual(original);
    }
  });

  expect(await comunidadesDeSusMunicipios()).toEqual([original.comunidad.codigo]);
  expect(await pedirComunidad(request, original.comunidad.codigo)).toEqual(comunidadOriginal);
});

test('el código y el nombre de una provincia son únicos en toda España, con la comparación española', async ({
  request,
}) => {
  await conTemporales(request, async (temporales) => {
    // En comunidades distintas, porque el ámbito es toda España.
    const nombre = 'La Peña de Prueba MF Unicidad de provincias';
    expect((await altaProvincia(request, temporales, { codigo: '60', nombre, comunidad: '10' })).status()).toBe(201);
    await comprobarConflicto(
      await altaProvincia(request, temporales, { codigo: '60', nombre: 'Prueba MF otra provincia', comunidad: '01' }),
      'codigo',
    );
    await comprobarConflicto(
      await altaProvincia(request, temporales, {
        codigo: '61',
        nombre: 'LA PÉÑA DE PRUEBA MF UNICIDAD DE PROVINCIAS',
        comunidad: '01',
      }),
      'nombre',
    );

    // La ñ es otra letra. Y el nombre de una comunidad no choca con el de una provincia.
    const distinta = { codigo: '61', nombre: 'La Pena de Prueba MF Unicidad de provincias', comunidad: '01' };
    expect((await altaProvincia(request, temporales, distinta)).status()).toBe(201);
    const url = `${URI_PROVINCIAS}/61`;
    await comprobarConflicto(await request.put(url, { data: { nombre, comunidad: '01' } }), 'nombre');
    await comprobarConflicto(await request.put(url, { data: { nombre: 'ILLES BALEARS', comunidad: '01' } }), 'nombre');
    expect((await request.put(url, { data: { nombre: 'Andalucía', comunidad: '01' } })).status()).toBe(200);
  });
});

test('devuelve 409 con el número de municipios si se intenta borrar una provincia que tiene', async ({ request }) => {
  const provincia = (await pedirLista<Provincia>(request, URI_PROVINCIAS)).find(({ codigo }) => codigo === '46')!;

  const respuesta = await request.delete(`${URI_PROVINCIAS}/46`);
  expect(respuesta.status()).toBe(409);
  expect(respuesta.headers()['content-type']).toBe('application/problem+json');
  expect(await respuesta.json()).toMatchObject({
    status: 409,
    detail: `Valencia/València no se puede borrar porque tiene ${provincia.municipios} municipios`,
    tipo: 'dependencias',
    dependiente: 'municipios',
    cantidad: provincia.municipios,
  });
});

test('valida los datos de una provincia y que exista su comunidad', async ({ request }) => {
  await conTemporales(request, async (temporales) => {
    const valida = { codigo: '60', nombre: 'Prueba MF validación de provincias', comunidad: '10' };
    const casos = [
      { data: { ...valida, codigo: '6x' }, estado: 400 },
      { data: { ...valida, codigo: '6' }, estado: 400 },
      { data: { ...valida, nombre: ' ' }, estado: 400 },
      { data: { ...valida, nombre: 'x'.repeat(101) }, estado: 400 },
      { data: { ...valida, comunidad: '1x' }, estado: 400 },
      // Cabe en 100 caracteres, pero no con la coma que lleva su forma INE.
      { data: { ...valida, nombre: 'La ' + 'x'.repeat(97) }, estado: 422 },
    ];
    for (const { data, estado } of casos) {
      expect((await altaProvincia(request, temporales, data)).status(), JSON.stringify(data)).toBe(estado);
    }

    const sinComunidad = 'No existe ninguna comunidad autónoma con el código 89';
    await comprobarNoEncontrado(await altaProvincia(request, temporales, { ...valida, comunidad: '89' }), sinComunidad);

    expect((await altaProvincia(request, temporales, valida)).status()).toBe(201);
    const url = `${URI_PROVINCIAS}/${valida.codigo}`;
    await comprobarNoEncontrado(
      await request.put(url, { data: { nombre: valida.nombre, comunidad: '89' } }),
      sinComunidad,
    );
    expect((await request.put(url, { data: { nombre: ' ', comunidad: '10' } })).status()).toBe(400);
    expect((await request.put(url, { data: { nombre: valida.nombre, comunidad: '1' } })).status()).toBe(400);
    expect((await request.put(`${URI_PROVINCIAS}/6x`, { data: { nombre: 'x', comunidad: '10' } })).status()).toBe(400);
    expect((await request.delete(`${URI_PROVINCIAS}/6x`)).status()).toBe(400);
  });
});

test('las altas simultáneas de provincias respetan la unicidad del código y del nombre', async ({ request }) => {
  await conTemporales(request, async (temporales) => {
    // Comunidades distintas: con la misma, su bloqueo pondría las altas en fila y no se probaría la restricción.
    const casos = [
      {
        campo: 'codigo',
        altas: [
          { codigo: '62', nombre: 'Prueba MF provincia simultánea A', comunidad: '10' },
          { codigo: '62', nombre: 'Prueba MF provincia simultánea B', comunidad: '01' },
        ],
      },
      {
        campo: 'nombre',
        altas: [
          { codigo: '63', nombre: 'Prueba MF provincia simultánea', comunidad: '10' },
          { codigo: '64', nombre: 'Prueba MF provincia simultánea', comunidad: '01' },
        ],
      },
    ] as const;
    for (const { campo, altas } of casos) {
      const respuestas = await Promise.all(altas.map((data) => altaProvincia(request, temporales, data)));
      expect(respuestas.map((respuesta) => respuesta.status()).sort()).toEqual([201, 409]);
      await comprobarConflicto(respuestas.find((respuesta) => respuesta.status() === 409)!, campo);
    }
  });
});

test('una comunidad no se puede borrar mientras recibe una provincia', async ({ request }) => {
  // Gana una de las dos operaciones, pero nunca las dos, y ninguna da un 500. Se repite para que se crucen.
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    for (const operacion of ['alta', 'cambio de comunidad'] as const) {
      await conTemporales(request, async (temporales) => {
        const comunidad = '80';
        const provincia = { codigo: '65', nombre: 'Prueba MF provincia concurrente', comunidad };
        await altaComunidad(request, temporales, comunidad, 'Prueba MF comunidad concurrente');
        if (operacion === 'cambio de comunidad') {
          const alta = await altaProvincia(request, temporales, { ...provincia, comunidad: '10' });
          expect(alta.status()).toBe(201);
        }

        const [llegada, baja] = await Promise.all([
          operacion === 'alta'
            ? altaProvincia(request, temporales, provincia)
            : request.put(`${URI_PROVINCIAS}/${provincia.codigo}`, { data: { nombre: provincia.nombre, comunidad } }),
          request.delete(`${URI_COMUNIDADES}/${comunidad}`),
        ]);
        if (baja.status() === 204) temporales.comunidades.delete(comunidad);

        if (baja.status() === 204) {
          await comprobarNoEncontrado(llegada, `No existe ninguna comunidad autónoma con el código ${comunidad}`);
        } else {
          expect(llegada.status(), operacion).toBe(operacion === 'alta' ? 201 : 200);
          expect(baja.status(), operacion).toBe(409);
          expect(await baja.json()).toMatchObject({ tipo: 'dependencias', dependiente: 'provincias', cantidad: 1 });
        }
      });
    }
  }
});

interface Municipio extends Territorio {
  provincia: Territorio;
  comunidad: Territorio;
}

interface PaginaMunicipios {
  elementos: Municipio[];
  total: number;
  pagina: number;
  tamano: number;
}

async function pedirMunicipios(
  request: APIRequestContext,
  params: Record<string, string | number> = {},
): Promise<PaginaMunicipios> {
  const respuesta = await request.get(URI_MUNICIPIOS, { params });
  expect(respuesta.status(), JSON.stringify(params)).toBe(200);
  return respuesta.json();
}

/** Las páginas de la consulta, desde la primera hasta la última, comprobando que cada una tiene los que le tocan. */
async function recorrerMunicipios(
  request: APIRequestContext,
  params: Record<string, string | number> = {},
): Promise<Municipio[]> {
  const { total } = await pedirMunicipios(request, params);
  const paginas = Array.from({ length: Math.ceil(total / 20) }, (_, indice) => indice + 1);
  const municipios: Municipio[] = [];
  // De 20 en 20, para no lanzar a la vez las 407 peticiones del listado completo.
  for (let desde = 0; desde < paginas.length; desde += 20) {
    const tanda = await Promise.all(
      paginas.slice(desde, desde + 20).map((pagina) => pedirMunicipios(request, { ...params, pagina })),
    );
    tanda.forEach((respuesta, indice) => {
      const pagina = desde + indice + 1;
      expect(respuesta).toMatchObject({ total, pagina, tamano: 20 });
      expect(respuesta.elementos, `página ${pagina}`).toHaveLength(Math.min(20, total - (pagina - 1) * 20));
      municipios.push(...respuesta.elementos);
    });
  }
  return municipios;
}

/** Los códigos en el orden del listado: por el nombre INE de V1 y, si se repite, por código. */
function codigosEnOrden(cumple: (codigo: string, nombreIne: string) => boolean = () => true): string[] {
  const { compare } = new Intl.Collator('es', { sensitivity: 'base' });
  return Array.from(nombresMunicipios)
    .filter(([codigo, nombre]) => cumple(codigo, nombre))
    .sort(([codigoA, nombreA], [codigoB, nombreB]) => compare(nombreA, nombreB) || (codigoA < codigoB ? -1 : 1))
    .map(([codigo]) => codigo);
}

const codigosDe = (municipios: Municipio[]) => municipios.map(({ codigo }) => codigo);
const nombresDe = (municipios: Municipio[]) => municipios.map(({ nombre }) => nombre);

test('las páginas recorren los 8.132 municipios sin repetir ninguno, por nombre INE y por código', async ({ request }) => {
  const municipios = await recorrerMunicipios(request);

  const codigos = codigosDe(municipios);
  expect(codigos).toHaveLength(8132);
  expect(new Set(codigos).size).toBe(8132);
  // Hay nombres repetidos en provincias distintas: sin ellos no se comprobaría el desempate.
  expect(new Set(nombresMunicipios.values()).size).toBeLessThan(8132);
  expect(codigos).toEqual(codigosEnOrden());
  expect(municipios.find(({ codigo }) => codigo === '07059')).toEqual({
    codigo: '07059',
    nombre: 'Ses Salines',
    provincia: { codigo: '07', nombre: 'Illes Balears' },
    comunidad: { codigo: '04', nombre: 'Illes Balears' },
  });
});

test('la página de municipios es la 1 si no se pide otra, y después de la última no hay ninguno', async ({ request }) => {
  const primera = await pedirMunicipios(request);
  expect(primera).toMatchObject({ total: 8132, pagina: 1, tamano: 20 });
  expect(primera.elementos).toHaveLength(20);
  expect(await pedirMunicipios(request, { pagina: 1 })).toEqual(primera);

  expect((await pedirMunicipios(request, { pagina: 407 })).elementos).toHaveLength(12);
  // La última es la mayor que admite el contrato: lo que hay antes de ella no cabe en 32 bits.
  for (const pagina of [408, 107374184, 2147483647]) {
    expect(await pedirMunicipios(request, { pagina })).toEqual({ elementos: [], total: 8132, pagina, tamano: 20 });
  }
});

test('los municipios se filtran por comunidad, por provincia y por las dos', async ({ request }) => {
  const provincias = await pedirLista<Provincia>(request, URI_PROVINCIAS);
  const valencianas = provincias.filter(({ comunidad }) => comunidad.codigo === '10').map(({ codigo }) => codigo);
  expect(valencianas).toHaveLength(3);

  const deLaComunidad = await recorrerMunicipios(request, { comunidad: '10' });
  expect(codigosDe(deLaComunidad)).toEqual(codigosEnOrden((codigo) => valencianas.includes(codigo.slice(0, 2))));
  for (const { comunidad } of deLaComunidad) {
    expect(comunidad).toEqual({ codigo: '10', nombre: 'Comunitat Valenciana' });
  }

  const deLaProvincia = await recorrerMunicipios(request, { provincia: '46' });
  expect(codigosDe(deLaProvincia)).toEqual(codigosEnOrden((codigo) => codigo.startsWith('46')));
  for (const { provincia } of deLaProvincia) {
    expect(provincia).toEqual({ codigo: '46', nombre: 'Valencia/València' });
  }

  expect(await recorrerMunicipios(request, { comunidad: '10', provincia: '46' })).toEqual(deLaProvincia);
  // Existen las dos, pero Madrid no es de la Comunitat Valenciana.
  expect(await pedirMunicipios(request, { comunidad: '10', provincia: '28' })).toEqual({
    elementos: [],
    total: 0,
    pagina: 1,
    tamano: 20,
  });
});

test('cada recuento de municipios es el total del listado al que enlaza', async ({ request }) => {
  const comunidades = await pedirLista<Comunidad>(request, URI_COMUNIDADES);
  const provincias = await pedirLista<Provincia>(request, URI_PROVINCIAS);

  await Promise.all([
    ...comunidades.map(async ({ codigo, nombre, municipios }) => {
      expect((await pedirMunicipios(request, { comunidad: codigo })).total, nombre).toBe(municipios);
    }),
    ...provincias.map(async ({ codigo, nombre, municipios }) => {
      expect((await pedirMunicipios(request, { provincia: codigo })).total, nombre).toBe(municipios);
    }),
  ]);
});

test('la búsqueda de municipios se combina con los filtros y el total cuenta todos los criterios', async ({ request }) => {
  const todos = await recorrerMunicipios(request, { busqueda: 'villa' });
  const deCastillaYLeon = await recorrerMunicipios(request, { busqueda: 'villa', comunidad: '07' });
  const deBurgos = await recorrerMunicipios(request, { busqueda: 'villa', comunidad: '07', provincia: '09' });

  expect(todos.length).toBeGreaterThan(deCastillaYLeon.length);
  expect(deCastillaYLeon.length).toBeGreaterThan(deBurgos.length);
  expect(deBurgos.length).toBeGreaterThan(20);
  expect(deCastillaYLeon).toEqual(todos.filter(({ comunidad }) => comunidad.codigo === '07'));
  expect(deBurgos).toEqual(todos.filter(({ provincia }) => provincia.codigo === '09'));
});

test('la búsqueda de municipios no distingue mayúsculas ni acentos, y la ñ es otra letra', async ({ request }) => {
  const valencia = await recorrerMunicipios(request, { busqueda: 'valencia' });
  expect(nombresDe(valencia)).toContain('València');
  expect(nombresDe(valencia)).toContain('Valencia de Don Juan');
  expect(await recorrerMunicipios(request, { busqueda: 'VALÈNCIA' })).toEqual(valencia);

  const conEnie = await recorrerMunicipios(request, { busqueda: 'peña' });
  const conEne = await recorrerMunicipios(request, { busqueda: 'pena' });
  expect(nombresDe(conEnie)).toContain('Peñafiel');
  expect(nombresDe(conEne)).toContain('Penàguila');
  for (const nombre of nombresDe(conEnie)) expect(nombre).toMatch(/peña/i);
  for (const nombre of nombresDe(conEne)) expect(nombre).not.toMatch(/ñ/i);
  // La misma ñ, escrita con la virgulilla como un carácter aparte.
  expect(await recorrerMunicipios(request, { busqueda: 'pen\u0303a' })).toEqual(conEnie);
});

test('la búsqueda de municipios usa el nombre natural, con su artículo delante', async ({ request }) => {
  const rozas = await pedirMunicipios(request, { busqueda: 'las rozas' });
  expect(nombresMunicipios.get('28127')).toBe('Rozas de Madrid, Las');
  expect(rozas.total).toBe(2);
  expect(nombresDe(rozas.elementos)).toEqual(['Las Rozas de Madrid', 'Las Rozas de Valdearroyo']);
  expect((await pedirMunicipios(request, { busqueda: 'rozas de madrid, las' })).total).toBe(0);

  const alfas = await pedirMunicipios(request, { busqueda: "l'alfas" });
  expect(nombresDe(alfas.elementos)).toEqual(["l'Alfàs del Pi"]);
});

test('la búsqueda de municipios es literal: sin comodines y con sus espacios', async ({ request }) => {
  // Como comodines o como escape, los encontrarían a todos o a Las Rozas de Madrid.
  for (const busqueda of ['%', '_', '!', '\\', 'las%rozas', 'las_rozas', 'las! rozas', 'las\\ rozas']) {
    expect(await pedirMunicipios(request, { busqueda }), busqueda).toEqual({
      elementos: [],
      total: 0,
      pagina: 1,
      tamano: 20,
    });
  }

  const conEspacio = await recorrerMunicipios(request, { busqueda: 'las ' });
  expect(nombresDe(conEspacio)).toContain('Las Rozas de Madrid');
  for (const nombre of nombresDe(conEspacio)) expect(nombre).toMatch(/l[aàá]s /i);
});

test('una búsqueda de municipios sin resultados da una página vacía, y en blanco no busca', async ({ request }) => {
  expect(await pedirMunicipios(request, { busqueda: 'Prueba MF que no existe' })).toEqual({
    elementos: [],
    total: 0,
    pagina: 1,
    tamano: 20,
  });
  for (const busqueda of ['', '   ']) expect((await pedirMunicipios(request, { busqueda })).total).toBe(8132);
});

test('el listado de municipios rechaza una página o unos filtros no válidos y los territorios que no existen', async ({ request }) => {
  const noValida = await request.get(URI_MUNICIPIOS, { params: { comunidad: '1', provincia: '4x', pagina: 0 } });
  expect(noValida.status()).toBe(400);
  expect(noValida.headers()['content-type']).toBe('application/problem+json');
  const { errors } = await noValida.json();
  expect(errors.toSorted()).toEqual([
    'comunidad: El código de comunidad autónoma son dos cifras',
    'pagina: La primera página es la 1',
    'provincia: El código de provincia son dos cifras',
  ]);

  await comprobarNoEncontrado(
    await request.get(URI_MUNICIPIOS, { params: { comunidad: '99', provincia: '46' } }),
    'No existe ninguna comunidad autónoma con el código 99',
  );
  await comprobarNoEncontrado(
    await request.get(URI_MUNICIPIOS, { params: { comunidad: '10', provincia: '99' } }),
    'No existe ninguna provincia con el código 99',
  );
});

interface DatosMunicipio {
  codigo?: string;
  nombre: string;
}

/** No comprueba el estado, porque la respuesta esperada puede ser un error. */
async function altaMunicipio(
  request: APIRequestContext,
  temporales: Temporales,
  data: Required<DatosMunicipio>,
): Promise<Respuesta> {
  const respuesta = await request.post(URI_MUNICIPIOS, { data });
  if (respuesta.status() === 201) temporales.municipios.add(data.codigo);
  return respuesta;
}

/** También el traslado, si los datos llevan el código de otra provincia. No comprueba el estado. */
async function editarMunicipio(
  request: APIRequestContext,
  temporales: Temporales,
  codigo: string,
  data: DatosMunicipio,
): Promise<Respuesta> {
  const respuesta = await request.put(`${URI_MUNICIPIOS}/${codigo}`, { data });
  if (respuesta.status() === 200 && data.codigo && data.codigo !== codigo) {
    temporales.municipios.delete(codigo);
    temporales.municipios.add(data.codigo);
  }
  return respuesta;
}

async function borrarMunicipio(request: APIRequestContext, temporales: Temporales, codigo: string): Promise<Respuesta> {
  const respuesta = await request.delete(`${URI_MUNICIPIOS}/${codigo}`);
  if (respuesta.status() === 204) temporales.municipios.delete(codigo);
  return respuesta;
}

const sinMunicipio = (codigo: string) => `No existe ningún municipio con el código ${codigo}`;

async function comprobarSinMunicipio(request: APIRequestContext, codigo: string) {
  await comprobarNoEncontrado(await request.get(`${URI_MUNICIPIOS}/${codigo}`), sinMunicipio(codigo));
}

async function pedirProvincia(request: APIRequestContext, codigo: string): Promise<Provincia | undefined> {
  return (await pedirLista<Provincia>(request, URI_PROVINCIAS)).find((provincia) => provincia.codigo === codigo);
}

// Dos provincias, cada una en una comunidad, solo para las pruebas que crean municipios.
const COMUNIDAD_A = { codigo: '82', nombre: 'Prueba MF comunidad A de municipios' };
const COMUNIDAD_B = { codigo: '83', nombre: 'Región de Prueba MF comunidad B de municipios' };
const PROVINCIA_A = { codigo: '00', nombre: 'Prueba MF provincia A de municipios' };
const PROVINCIA_B = { codigo: '71', nombre: 'La Prueba MF provincia B de municipios' };

async function conProvinciasTemporales(request: APIRequestContext, prueba: (temporales: Temporales) => Promise<void>) {
  await conTemporales(request, async (temporales) => {
    for (const [comunidad, provincia] of [[COMUNIDAD_A, PROVINCIA_A], [COMUNIDAD_B, PROVINCIA_B]] as const) {
      await altaComunidad(request, temporales, comunidad.codigo, comunidad.nombre);
      const alta = await altaProvincia(request, temporales, { ...provincia, comunidad: comunidad.codigo });
      expect(alta.status()).toBe(201);
    }
    await prueba(temporales);
  });
}

test('crea, edita y borra un municipio, que se busca por su nombre natural, y actualiza los recuentos', async ({
  request,
}) => {
  await conProvinciasTemporales(request, async (temporales) => {
    // Los ceros iniciales comprueban que el código se conserva como texto.
    const codigo = '00042';
    const url = `${URI_MUNICIPIOS}/${codigo}`;
    const nombre = 'Las Peñas de Prueba MF';
    const creado = { codigo, nombre, provincia: PROVINCIA_A, comunidad: COMUNIDAD_A };
    const alta = await altaMunicipio(request, temporales, { codigo, nombre });
    expect(alta.status()).toBe(201);
    expect(await alta.json()).toEqual(creado);

    const consulta = await request.get(url);
    expect(await consulta.json()).toEqual({
      codigo,
      nombre,
      provincia: PROVINCIA_A.codigo,
      comunidad: COMUNIDAD_A.codigo,
    });
    expect((await pedirMunicipios(request, { busqueda: 'las peñas de prueba mf' })).elementos).toEqual([creado]);
    expect((await pedirMunicipios(request, { provincia: PROVINCIA_A.codigo })).elementos).toEqual([creado]);
    expect(await pedirLista(request, `${URI_PROVINCIAS}/${PROVINCIA_A.codigo}/municipios`)).toEqual([{ codigo, nombre }]);
    expect(await pedirProvincia(request, PROVINCIA_A.codigo)).toMatchObject({ municipios: 1 });
    expect(await pedirComunidad(request, COMUNIDAD_A.codigo)).toMatchObject({ provincias: 1, municipios: 1 });

    // La provincia ya no se puede borrar.
    const bloqueada = await request.delete(`${URI_PROVINCIAS}/${PROVINCIA_A.codigo}`);
    expect(bloqueada.status()).toBe(409);
    expect(await bloqueada.json()).toMatchObject({ tipo: 'dependencias', dependiente: 'municipios', cantidad: 1 });

    // Guardar sin cambios no choca con su propio nombre, con el código en el cuerpo o sin él.
    for (const data of [{ nombre }, { codigo, nombre }]) {
      const repetida = await editarMunicipio(request, temporales, codigo, data);
      expect(repetida.status()).toBe(200);
      expect(await repetida.json()).toEqual(creado);
    }

    const nuevoNombre = "L'Horta de Prueba MF";
    const edicion = await editarMunicipio(request, temporales, codigo, { nombre: nuevoNombre });
    expect(edicion.status()).toBe(200);
    expect(await edicion.json()).toEqual({ ...creado, nombre: nuevoNombre });
    expect((await pedirMunicipios(request, { busqueda: "l'horta de prueba mf" })).elementos).toEqual([
      { ...creado, nombre: nuevoNombre },
    ]);
    expect((await pedirMunicipios(request, { busqueda: 'las peñas de prueba mf' })).total).toBe(0);

    expect((await borrarMunicipio(request, temporales, codigo)).status()).toBe(204);
    await comprobarSinMunicipio(request, codigo);
    expect(await pedirProvincia(request, PROVINCIA_A.codigo)).toMatchObject({ municipios: 0 });
    expect(await pedirComunidad(request, COMUNIDAD_A.codigo)).toMatchObject({ municipios: 0 });
    await comprobarNoEncontrado(await editarMunicipio(request, temporales, codigo, { nombre }), sinMunicipio(codigo));
    await comprobarNoEncontrado(await borrarMunicipio(request, temporales, codigo), sinMunicipio(codigo));
  });
});

test('un municipio sale en su sitio del orden INE al crearlo, al cambiarle el nombre y al trasladarlo', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    // En el listado y en el selector, que son dos consultas distintas.
    const comprobar = async (provincia: string, nombres: string[]) => {
      expect(nombresDe((await pedirMunicipios(request, { provincia })).elementos)).toEqual(nombres);
      expect((await pedirLista(request, `${URI_PROVINCIAS}/${provincia}/municipios`)).map(({ nombre }) => nombre)).toEqual(nombres);
    };
    // Los códigos van al revés que los nombres. En forma INE, «La Navarra…» y «El Zoco…» llevan el artículo detrás.
    for (const [codigo, nombre] of [
      ['00001', 'El Zoco de Prueba MF'],
      ['00002', 'Ñora de Prueba MF'],
      ['00003', 'Nube de Prueba MF'],
      ['00004', 'La Navarra de Prueba MF'],
      ['00005', 'Ágora de Prueba MF'],
    ]) {
      expect((await altaMunicipio(request, temporales, { codigo, nombre })).status()).toBe(201);
    }
    await comprobar(PROVINCIA_A.codigo, [
      'Ágora de Prueba MF',
      'La Navarra de Prueba MF',
      'Nube de Prueba MF',
      'Ñora de Prueba MF',
      'El Zoco de Prueba MF',
    ]);

    expect((await editarMunicipio(request, temporales, '00001', { nombre: 'El Bosque de Prueba MF' })).status()).toBe(200);
    await comprobar(PROVINCIA_A.codigo, [
      'Ágora de Prueba MF',
      'El Bosque de Prueba MF',
      'La Navarra de Prueba MF',
      'Nube de Prueba MF',
      'Ñora de Prueba MF',
    ]);

    expect((await altaMunicipio(request, temporales, { codigo: '71001', nombre: 'Olmo de Prueba MF' })).status()).toBe(201);
    const traslado = { codigo: '71002', nombre: 'La Navarra de Prueba MF' };
    expect((await editarMunicipio(request, temporales, '00004', traslado)).status()).toBe(200);
    await comprobar(PROVINCIA_B.codigo, ['La Navarra de Prueba MF', 'Olmo de Prueba MF']);
  });
});

test('traslada un municipio: el código viejo deja de existir y el nuevo está en la otra provincia', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const viejo = '00042';
    const nuevo = '71007';
    const nombre = 'El Traslado de Prueba MF';
    expect((await altaMunicipio(request, temporales, { codigo: viejo, nombre })).status()).toBe(201);

    // Con otro nombre a la vez, que también tiene que servir para buscarlo.
    const nuevoNombre = 'Los Trasladados de Prueba MF';
    const trasladado = { codigo: nuevo, nombre: nuevoNombre, provincia: PROVINCIA_B, comunidad: COMUNIDAD_B };
    const traslado = await editarMunicipio(request, temporales, viejo, { codigo: nuevo, nombre: nuevoNombre });
    expect(traslado.status()).toBe(200);
    expect(await traslado.json()).toEqual(trasladado);

    await comprobarSinMunicipio(request, viejo);
    expect(await (await request.get(`${URI_MUNICIPIOS}/${nuevo}`)).json()).toEqual({
      codigo: nuevo,
      nombre: nuevoNombre,
      provincia: PROVINCIA_B.codigo,
      comunidad: COMUNIDAD_B.codigo,
    });

    // Uno solo en toda España, y en los filtros, el selector y los recuentos de su sitio nuevo.
    expect((await pedirMunicipios(request, { busqueda: 'de prueba mf' })).elementos).toEqual([trasladado]);
    expect((await pedirMunicipios(request, { busqueda: 'los trasladados' })).elementos).toEqual([trasladado]);
    expect((await pedirMunicipios(request, { comunidad: COMUNIDAD_B.codigo })).elementos).toEqual([trasladado]);
    expect((await pedirMunicipios(request, { comunidad: COMUNIDAD_A.codigo })).total).toBe(0);
    expect(await pedirLista(request, `${URI_PROVINCIAS}/${PROVINCIA_A.codigo}/municipios`)).toEqual([]);
    expect(await pedirLista(request, `${URI_PROVINCIAS}/${PROVINCIA_B.codigo}/municipios`)).toEqual([
      { codigo: nuevo, nombre: nuevoNombre },
    ]);
    expect(await pedirProvincia(request, PROVINCIA_A.codigo)).toMatchObject({ municipios: 0 });
    expect(await pedirProvincia(request, PROVINCIA_B.codigo)).toMatchObject({ municipios: 1 });
    expect(await pedirComunidad(request, COMUNIDAD_A.codigo)).toMatchObject({ provincias: 1, municipios: 0 });
    expect(await pedirComunidad(request, COMUNIDAD_B.codigo)).toMatchObject({ provincias: 1, municipios: 1 });

    // Puede volver a su código, que ha quedado libre.
    const vuelta = await editarMunicipio(request, temporales, nuevo, { codigo: viejo, nombre });
    expect(vuelta.status()).toBe(200);
    expect(await vuelta.json()).toEqual({ codigo: viejo, nombre, provincia: PROVINCIA_A, comunidad: COMUNIDAD_A });
    await comprobarSinMunicipio(request, nuevo);
  });
});

test('la comunidad de un municipio cambia al mover su provincia', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const municipio = { codigo: '00042', nombre: 'Prueba MF municipio que cambia de comunidad' };
    expect((await altaMunicipio(request, temporales, municipio)).status()).toBe(201);

    const cambio = await request.put(`${URI_PROVINCIAS}/${PROVINCIA_A.codigo}`, {
      data: { nombre: PROVINCIA_A.nombre, comunidad: COMUNIDAD_B.codigo },
    });
    expect(cambio.status()).toBe(200);

    expect(await (await request.get(`${URI_MUNICIPIOS}/${municipio.codigo}`)).json()).toEqual({
      ...municipio,
      provincia: PROVINCIA_A.codigo,
      comunidad: COMUNIDAD_B.codigo,
    });
    expect((await pedirMunicipios(request, { comunidad: COMUNIDAD_B.codigo })).elementos).toEqual([
      { ...municipio, provincia: PROVINCIA_A, comunidad: COMUNIDAD_B },
    ]);
    expect(await pedirComunidad(request, COMUNIDAD_A.codigo)).toMatchObject({ provincias: 0, municipios: 0 });
    expect(await pedirComunidad(request, COMUNIDAD_B.codigo)).toMatchObject({ provincias: 2, municipios: 1 });
  });
});

test('el código de un municipio es único, y su nombre, dentro de su provincia, con la comparación española', async ({
  request,
}) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const nombre = 'La Peña de Prueba MF';
    expect((await altaMunicipio(request, temporales, { codigo: '00001', nombre })).status()).toBe(201);
    await comprobarConflicto(
      await altaMunicipio(request, temporales, { codigo: '00001', nombre: 'Prueba MF otro municipio' }),
      'codigo',
    );
    // También en la forma del INE, y con las tildes como caracteres aparte.
    for (const repetido of ['LA PÉÑA DE PRUEBA MF', 'Peña de Prueba MF, La', 'La Pe\u0301n\u0303a de Prueba MF']) {
      await comprobarConflicto(await altaMunicipio(request, temporales, { codigo: '00002', nombre: repetido }), 'nombre');
    }

    // En otra provincia sí se puede repetir, y la ñ es otra letra.
    expect((await altaMunicipio(request, temporales, { codigo: '71001', nombre })).status()).toBe(201);
    const distinto = { codigo: '00002', nombre: 'La Pena de Prueba MF' };
    expect((await altaMunicipio(request, temporales, distinto)).status()).toBe(201);
    await comprobarConflicto(await editarMunicipio(request, temporales, '00002', { nombre }), 'nombre');
    expect(await pedirLista(request, `${URI_PROVINCIAS}/${PROVINCIA_A.codigo}/municipios`)).toContainEqual(distinto);

    // Con los oficiales, que cargó la migración.
    await comprobarConflicto(
      await altaMunicipio(request, temporales, { codigo: '46250', nombre: 'Prueba MF código oficial' }),
      'codigo',
    );
    await comprobarConflicto(await altaMunicipio(request, temporales, { codigo: '46999', nombre: 'VALENCIA' }), 'nombre');
  });
});

test('un traslado que no se puede hacer no cambia ni el origen ni el destino', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const origen = { codigo: '00001', nombre: 'La Peña de Prueba MF' };
    const ocupado = { codigo: '71001', nombre: 'LA PEÑA DE PRUEBA MF' };
    expect((await altaMunicipio(request, temporales, origen)).status()).toBe(201);
    expect((await altaMunicipio(request, temporales, ocupado)).status()).toBe(201);
    const antes = await recorrerMunicipios(request, { busqueda: 'de prueba mf' });
    expect(antes).toHaveLength(2);
    const trasladar = (codigo: string, nombre: string) =>
      editarMunicipio(request, temporales, origen.codigo, { codigo, nombre });

    await comprobarConflicto(await trasladar('71001', 'Prueba MF nombre libre'), 'codigo');
    await comprobarConflicto(await trasladar('71002', origen.nombre), 'nombre');
    await comprobarNoEncontrado(
      await trasladar('79001', 'Prueba MF nombre libre'),
      'No existe ninguna provincia con el código 79',
    );
    const mismaProvincia = await trasladar('00002', 'Prueba MF nombre libre');
    expect(mismaProvincia.status()).toBe(422);
    expect(mismaProvincia.headers()['content-type']).toBe('application/problem+json');
    expect(await mismaProvincia.json()).toMatchObject({
      title: 'Operación no permitida',
      detail: 'El código de un municipio solo cambia al trasladarlo a otra provincia',
    });
    // Si faltan los dos, se avisa del municipio.
    await comprobarNoEncontrado(
      await editarMunicipio(request, temporales, '00003', { codigo: '79001', nombre: origen.nombre }),
      sinMunicipio('00003'),
    );

    expect(await recorrerMunicipios(request, { busqueda: 'de prueba mf' })).toEqual(antes);
    for (const codigo of ['00002', '71002', '79001']) await comprobarSinMunicipio(request, codigo);
    expect(await pedirProvincia(request, PROVINCIA_A.codigo)).toMatchObject({ municipios: 1 });
    expect(await pedirProvincia(request, PROVINCIA_B.codigo)).toMatchObject({ municipios: 1 });
  });
});

test('valida los datos de un municipio y que exista su provincia', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const valido = { codigo: '00001', nombre: 'Prueba MF validación de municipios' };
    const casos = [
      { data: { ...valido, codigo: '0001' }, estado: 400 },
      { data: { ...valido, codigo: '0000x' }, estado: 400 },
      { data: { ...valido, nombre: ' ' }, estado: 400 },
      { data: { ...valido, nombre: 'x'.repeat(101) }, estado: 400 },
      // Cabe en 100 caracteres, pero no con la coma que lleva su forma INE.
      { data: { ...valido, nombre: 'La ' + 'x'.repeat(97) }, estado: 422 },
    ];
    for (const { data, estado } of casos) {
      expect((await altaMunicipio(request, temporales, data)).status(), JSON.stringify(data)).toBe(estado);
    }
    await comprobarNoEncontrado(
      await altaMunicipio(request, temporales, { ...valido, codigo: '79001' }),
      'No existe ninguna provincia con el código 79',
    );

    expect((await altaMunicipio(request, temporales, valido)).status()).toBe(201);
    for (const { data, estado } of [
      { data: { nombre: ' ' }, estado: 400 },
      { data: { nombre: valido.nombre, codigo: '001' }, estado: 400 },
      { data: { nombre: 'La ' + 'x'.repeat(97) }, estado: 422 },
    ]) {
      const respuesta = await editarMunicipio(request, temporales, valido.codigo, data);
      expect(respuesta.status(), JSON.stringify(data)).toBe(estado);
    }
    expect((await request.delete(`${URI_MUNICIPIOS}/0000x`)).status()).toBe(400);
  });
});

test('admite un nombre de municipio de 100 caracteres justos, contando la coma de su forma INE', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    for (const [codigo, nombre] of [
      ['00001', 'x'.repeat(100)],
      ['00002', 'La ' + 'x'.repeat(96)],
    ]) {
      const alta = await altaMunicipio(request, temporales, { codigo, nombre });
      expect(alta.status(), codigo).toBe(201);
      expect(await alta.json()).toMatchObject({ codigo, nombre });
      expect(codigosDe((await pedirMunicipios(request, { busqueda: nombre, provincia: '00' })).elementos)).toEqual([codigo]);
    }
  });
});

test('un municipio guardado con las tildes como caracteres aparte se encuentra como los demás', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const alta = await altaMunicipio(request, temporales, { codigo: '00001', nombre: 'La Pen\u0303a de Prue\u0301ba MF' });
    expect(alta.status()).toBe(201);
    expect(await alta.json()).toMatchObject({ nombre: 'La Peña de Pruéba MF' });

    for (const busqueda of ['peña de prueba mf', 'pen\u0303a de prue\u0301ba mf']) {
      expect(codigosDe((await pedirMunicipios(request, { busqueda })).elementos), busqueda).toEqual(['00001']);
    }
    expect((await pedirMunicipios(request, { busqueda: 'pena de prueba mf' })).total).toBe(0);
  });
});

test('las escrituras simultáneas de municipios respetan la unicidad del código y del nombre', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const gana = async (campo: 'codigo' | 'nombre', bien: number, peticiones: Promise<Respuesta>[]) => {
      const respuestas = await Promise.all(peticiones);
      expect(respuestas.map((respuesta) => respuesta.status()).sort()).toEqual([bien, 409]);
      await comprobarConflicto(respuestas.find((respuesta) => respuesta.status() === 409)!, campo);
    };
    // Se repite para que se crucen.
    for (let vuelta = 0; vuelta < 5; vuelta++) {
      const [a, b] = [`Prueba MF simultáneo A${vuelta}`, `Prueba MF simultáneo B${vuelta}`];
      await gana('codigo', 201, [
        altaMunicipio(request, temporales, { codigo: `0010${vuelta}`, nombre: a }),
        altaMunicipio(request, temporales, { codigo: `0010${vuelta}`, nombre: b }),
      ]);
      await gana('nombre', 201, [
        altaMunicipio(request, temporales, { codigo: `0020${vuelta}`, nombre: `${a} repetido` }),
        altaMunicipio(request, temporales, { codigo: `0021${vuelta}`, nombre: `${a} repetido` }),
      ]);

      // Un traslado y un alta que quieren el mismo código. El que pierde deja su municipio donde estaba.
      const origen = { codigo: `0030${vuelta}`, nombre: `${a} de origen` };
      const destino = `7130${vuelta}`;
      expect((await altaMunicipio(request, temporales, origen)).status()).toBe(201);
      const [traslado, alta] = await Promise.all([
        editarMunicipio(request, temporales, origen.codigo, { ...origen, codigo: destino }),
        altaMunicipio(request, temporales, { codigo: destino, nombre: `${b} de destino` }),
      ]);
      expect([traslado.status(), alta.status()]).toEqual(traslado.status() === 200 ? [200, 409] : [409, 201]);
      await comprobarConflicto(traslado.status() === 200 ? alta : traslado, 'codigo');
      const estado = (await request.get(`${URI_MUNICIPIOS}/${origen.codigo}`)).status();
      expect(estado).toBe(traslado.status() === 200 ? 404 : 200);
    }
  });
});

test('una provincia no se puede borrar mientras recibe un municipio', async ({ request }) => {
  // Gana una de las dos operaciones, pero nunca las dos, y ninguna da un 500. Se repite para que se crucen.
  await conProvinciasTemporales(request, async (temporales) => {
    const provincia = { ...PROVINCIA_B, comunidad: COMUNIDAD_B.codigo };
    const nombre = 'Prueba MF municipio concurrente';
    for (let vuelta = 0; vuelta < 5; vuelta++) {
      for (const operacion of ['alta', 'traslado'] as const) {
        if (operacion === 'traslado') {
          expect((await altaMunicipio(request, temporales, { codigo: '00001', nombre })).status()).toBe(201);
        }

        const [llegada, baja] = await Promise.all([
          operacion === 'alta'
            ? altaMunicipio(request, temporales, { codigo: '71001', nombre })
            : editarMunicipio(request, temporales, '00001', { codigo: '71001', nombre }),
          request.delete(`${URI_PROVINCIAS}/${provincia.codigo}`),
        ]);

        if (baja.status() === 204) {
          temporales.provincias.delete(provincia.codigo);
          await comprobarNoEncontrado(llegada, `No existe ninguna provincia con el código ${provincia.codigo}`);
          // El traslado que no ha podido ser deja el municipio en su provincia.
          if (operacion === 'traslado') expect((await request.get(`${URI_MUNICIPIOS}/00001`)).status()).toBe(200);
          expect((await altaProvincia(request, temporales, provincia)).status()).toBe(201);
        } else {
          expect(llegada.status(), operacion).toBe(operacion === 'alta' ? 201 : 200);
          expect(baja.status(), operacion).toBe(409);
          expect(await baja.json()).toMatchObject({ tipo: 'dependencias', dependiente: 'municipios', cantidad: 1 });
        }
        for (const codigo of [...temporales.municipios]) {
          expect((await borrarMunicipio(request, temporales, codigo)).status()).toBe(204);
        }
      }
    }
  });
});

test('un traslado simultáneo con otra escritura del mismo municipio no deja nada a medias', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const origen = { codigo: '00001', nombre: 'Prueba MF municipio disputado' };
    const destino = { codigo: '71001', nombre: 'Prueba MF municipio trasladado' };
    const pruebas = {
      baja: () => borrarMunicipio(request, temporales, origen.codigo),
      edición: () => editarMunicipio(request, temporales, origen.codigo, { nombre: 'Prueba MF municipio editado' }),
    };
    for (let vuelta = 0; vuelta < 5; vuelta++) {
      for (const [operacion, otra] of Object.entries(pruebas)) {
        expect((await altaMunicipio(request, temporales, origen)).status()).toBe(201);
        const [traslado, respuesta] = await Promise.all([
          editarMunicipio(request, temporales, origen.codigo, destino),
          otra(),
        ]);

        await comprobarSinMunicipio(request, origen.codigo);
        const quedan = codigosDe((await pedirMunicipios(request, { busqueda: 'prueba mf municipio' })).elementos);
        if (traslado.status() === 200) {
          // La edición ha podido ir antes; la baja no, porque no habría quedado nada que trasladar.
          if (operacion === 'baja' || respuesta.status() !== 200) {
            await comprobarNoEncontrado(respuesta, sinMunicipio(origen.codigo));
          }
          expect(quedan, operacion).toEqual([destino.codigo]);
          expect(await (await request.get(`${URI_MUNICIPIOS}/${destino.codigo}`)).json()).toMatchObject(destino);
          expect((await borrarMunicipio(request, temporales, destino.codigo)).status()).toBe(204);
        } else {
          expect(operacion).toBe('baja');
          await comprobarNoEncontrado(traslado, sinMunicipio(origen.codigo));
          expect(respuesta.status()).toBe(204);
          expect(quedan, operacion).toEqual([]);
        }
      }
    }
  });
});

test('dos traslados cruzados no se estorban, y si intercambian sus códigos no se hace ninguno', async ({ request }) => {
  await conProvinciasTemporales(request, async (temporales) => {
    const a = { codigo: '00001', nombre: 'Prueba MF cruzado A' };
    const b = { codigo: '71001', nombre: 'Prueba MF cruzado B' };
    expect((await altaMunicipio(request, temporales, a)).status()).toBe(201);
    expect((await altaMunicipio(request, temporales, b)).status()).toBe(201);
    const trasladarLosDos = (codigosA: [string, string], codigosB: [string, string]) =>
      Promise.all([
        editarMunicipio(request, temporales, codigosA[0], { codigo: codigosA[1], nombre: a.nombre }),
        editarMunicipio(request, temporales, codigosB[0], { codigo: codigosB[1], nombre: b.nombre }),
      ]);

    for (let vuelta = 0; vuelta < 5; vuelta++) {
      const ida = await trasladarLosDos(['00001', '71002'], ['71001', '00002']);
      expect(ida.map((respuesta) => respuesta.status())).toEqual([200, 200]);
      const regreso = await trasladarLosDos(['71002', '00001'], ['00002', '71001']);
      expect(regreso.map((respuesta) => respuesta.status())).toEqual([200, 200]);

      // Cada código está ocupado hasta que el otro se va.
      const intercambio = await trasladarLosDos(['00001', '71001'], ['71001', '00001']);
      for (const respuesta of intercambio) await comprobarConflicto(respuesta, 'codigo');
      const { elementos } = await pedirMunicipios(request, { busqueda: 'prueba mf cruzado' });
      expect(elementos.map(({ codigo, nombre }) => ({ codigo, nombre }))).toEqual([a, b]);
    }
  });
});

// Va la última para mirar cómo quedan los datos después de todas las pruebas que los cambian.
test('después de las pruebas quedan las 19 comunidades, las 52 provincias y los 8.132 municipios', async ({ request }) => {
  const comunidades = await pedirLista<Comunidad>(request, URI_COMUNIDADES);
  const provincias = await pedirLista<Provincia>(request, URI_PROVINCIAS);
  const municipios = await recorrerMunicipios(request);

  expect(comunidades.map(({ codigo }) => codigo).sort()).toEqual([...nombresComunidades.keys()].sort());
  expect(provincias.map(({ codigo }) => codigo).sort()).toEqual([...nombresProvincias.keys()].sort());
  expect(codigosDe(municipios)).toEqual(codigosEnOrden());
  expect([comunidades.length, provincias.length, municipios.length]).toEqual([19, 52, 8132]);
});
