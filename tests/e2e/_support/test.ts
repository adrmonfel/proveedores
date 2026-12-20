import { test as base, expect } from '@playwright/test';

// Todos los e2e importan test y expect de aquí, no de @playwright/test.
export const test = base.extend<{ sinErrores: void }>({
  // auto: vigila cada test sin que tenga que pedirlo. Escucha en el contexto, para oír todas sus páginas.
  sinErrores: [
    async ({ context }, use) => {
      const errores: string[] = [];
      context.on('console', (mensaje) => {
        if (mensaje.type() === 'error') {
          errores.push(`console.error: ${mensaje.text()} (${mensaje.location().url})`);
        }
      });
      context.on('weberror', (error) => {
        errores.push(`Error sin capturar: ${error.error().message}`);
      });
      context.on('response', (respuesta) => {
        if (respuesta.status() >= 500) {
          errores.push(`Respuesta ${respuesta.status()}: ${respuesta.url()}`);
        }
      });

      await use();

      expect(errores, 'Errores del navegador durante el test').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
