---
description: Carpeta tests/ con Playwright, los tests de API y los seis e2e de provincia y municipio.
---

# Fase 4 · Tests de API y e2e

Al acabar, `npm run test:api` y `npm run test:e2e`, lanzados en `tests/`, prueban la aplicación entera contra los puertos del worktree.

Lo que hay que probar está en «En `tests/`, con la aplicación arrancada», dentro de «7. Tests» del diseño, y las reglas, en `cursos:sdd:14-test-e2e` (su URL está en el diseño). Si un test falla porque la aplicación está mal, se arregla la aplicación: no se debilita la aserción ni se usa `test.skip`.

- [✅] **Preparar `tests/`.** Crear la carpeta en la raíz, con su `package.json` (scripts `test:api` y `test:e2e`, como en el tema 6) y `@playwright/test`, instalado con `npm install`.
  - `playwright.config.ts` carga el `.env` de la raíz si existe, usa el puerto del frontend (4200 si no hay) y define los proyectos `api` y `e2e`, este con Chromium.
  - `e2e/_support/` lleva el fixture que hace fallar el test si hay un `console.error` o una respuesta 5xx, y `e2e/seed.spec.ts` abre la aplicación.
  - Añadir `tests/test-results/` y `tests/playwright-report/` a `.gitignore`, el `npm ci` de `tests/` a `deploy` si falta `tests/node_modules`, y la línea de los tests a `AGENTS.md`.
  - Instalar el navegador con `npx playwright install chromium`.
  - Hecho si, con la aplicación arrancada, `npm run test:e2e` pasa la semilla, y si falla al meter a propósito un `console.error`, que después se quita.

- [✅] **Tests de API.** Escribir `tests/api/territorios.spec.ts`: 52 provincias ordenadas, con «Ávila» entre «Asturias» y «Badajoz»; los municipios de todas suman 8.132; 46250 es València y está en la provincia 46; `4x` da 400 con `errors` en español, y `99` da 404 con `ProblemDetail`. No consultan la base de datos. Hecho si pasan y se han visto fallar con un valor esperado incorrecto.

- [✅] **E2e del camino principal, del error y de cancelar.** En `tests/e2e/territorios/`, escribir `t-001-elegir-provincia-y-municipio`, `t-002-texto-que-no-esta-en-la-lista` y `t-003-cancelar`, cada uno con su `.desc.md` y su `.spec.ts`. Antes de escribirlos, recorrer la página con `playwright-cli` y usar solo los roles y los nombres que se vean. Hecho si pasan y si cada uno falla al romper en la aplicación lo que comprueba (por ejemplo, que «Aceptar» no cambie la URL). Lo roto se deja como estaba.

- [✅] **E2e de los casos encadenados.** Igual que la tarea anterior, con `t-004-cambiar-de-provincia`, `t-005-ceuta-elige-su-municipio` y `t-006-salir-sin-elegir`. El último es el que no se puede comprobar en jsdom: sale con un clic fuera y con el campo vacío.

- [✅] **Comprobar que todo funciona, desde cero.** `undeploy`, `delete-db` y `deploy`. Después, `./mvnw test`, `npx ng test --watch=false`, `npm run test:api` y `npm run test:e2e`, dos veces seguidas los dos últimos, para ver que no dependen de lo que dejó la primera. Buscar en `tests/` que no haya `test.skip`, `test.fixme`, `nth(`, `waitForTimeout` ni selectores por clase CSS. Al final, `undeploy`, y comprobar que no quedan puertos ocupados y que `docs/` no ha cambiado.

- [✅] **Actualizar la wiki** con el skill `k-wiki`: las páginas de la fase 4 de la tabla «Documentación» de [tareas.md](tareas.md#documentación). Al ser la última fase, repasar que toda la wiki dice lo mismo que el código y que `index.md` lista todas las páginas.
