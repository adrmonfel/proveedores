import { HttpErrorResponse } from '@angular/common/http';
import { apiUrl, mensajesError, problemaConflicto } from './api';

const SIN_CONEXION = 'No se ha podido conectar con el servidor.';
const ERROR_INESPERADO = 'Ha ocurrido un error inesperado.';

describe('apiUrl', () => {
  it('une las partes detrás de la URL base', () => {
    expect(apiUrl('comunidades')).toBe('/api/comunidades');
    expect(apiUrl('provincias', '46', 'municipios')).toBe('/api/provincias/46/municipios');
  });

  it('codifica cada parte, para que un dato no cambie la ruta', () => {
    expect(apiUrl('provincias', '4/6?a=ñ', 'municipios')).toBe(
      '/api/provincias/4%2F6%3Fa%3D%C3%B1/municipios',
    );
  });
});

describe('mensajesError', () => {
  const respuesta = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

  it('devuelve los errors del ProblemDetail, aunque también tenga detail', () => {
    const problema = {
      title: 'Petición no válida',
      status: 400,
      detail: 'Algo no es válido',
      errors: ['codigo: El código de provincia son dos cifras', 'nombre: Falta el nombre'],
    };

    expect(mensajesError(respuesta(400, problema))).toEqual(problema.errors.map(error => error + '.'));
  });

  it.each([{ errors: undefined }, { errors: [] }])(
    'devuelve el detail si no hay errores: %o',
    ({ errors }) => {
      const problema = { title: 'No encontrado', status: 404, detail: 'No existe la 99', errors };

      expect(mensajesError(respuesta(404, problema))).toEqual(['No existe la 99.']);
    },
  );

  it('avisa de que no hay conexión si la petición no llega a ningún servidor', () => {
    expect(mensajesError(respuesta(0, new TypeError('Failed to fetch')))).toEqual([SIN_CONEXION]);
  });

  it.each([
    [500, null],
    [500, ''],
    [502, '<html><body>Bad Gateway</body></html>'],
    [504, 'Error occurred while trying to proxy'],
  ])('avisa de que no hay conexión si el proxy no llega al backend: %i, %o', (status, cuerpo) => {
    expect(mensajesError(respuesta(status, cuerpo))).toEqual([SIN_CONEXION]);
  });

  it.each([
    [500, { timestamp: '2026-12-19T10:00:00Z', status: 500, error: 'Internal Server Error' }],
    [400, { errors: 'no es una lista', detail: { campo: 1 } }],
    [400, { errors: [{ campo: 1 }, null, ' '], detail: '' }],
    [404, '<html><body>Not Found</body></html>'],
    [404, null],
    [200, { error: new SyntaxError('Unexpected token'), text: '<!doctype html>' }],
  ])('no enseña datos de una respuesta que no es un ProblemDetail: %i, %o', (status, cuerpo) => {
    expect(mensajesError(respuesta(status, cuerpo))).toEqual([ERROR_INESPERADO]);
  });

  it('no enseña el mensaje de un error que no es de HTTP', () => {
    expect(mensajesError(new Error('x is not a function'))).toEqual([ERROR_INESPERADO]);
  });

  it('no devuelve nada si no hay error', () => {
    expect(mensajesError(undefined)).toEqual([]);
  });
});


describe('problemaConflicto', () => {
  const conflicto = (error: unknown, status = 409) => problemaConflicto(new HttpErrorResponse({ status, error }));

  it('reconoce el campo de unicidad y los dependientes de un conflicto 409', () => {
    const unicidad = { title: 'Conflicto', status: 409, tipo: 'unicidad', campo: 'nombre' };
    const dependencias = { title: 'Conflicto', status: 409, tipo: 'dependencias', dependiente: 'provincias', cantidad: 3 };
    expect(conflicto(unicidad)).toEqual(unicidad);
    expect(conflicto(dependencias)).toEqual(dependencias);
    expect(conflicto(unicidad, 400)).toBeUndefined();
  });

  it('ignora conflictos sin propiedades válidas', () => {
    expect(conflicto(null)).toBeUndefined();
    expect(conflicto({ tipo: 'unicidad', campo: 'otro' })).toBeUndefined();
    expect(conflicto({ tipo: 'dependencias', dependiente: 'provincias', cantidad: 0 })).toBeUndefined();
    expect(conflicto({ tipo: 'dependencias', dependiente: 'municipios', cantidad: '1' })).toBeUndefined();
  });
});
