---
description: Qué tests hay, cómo se ejecutan durante las correcciones y al terminar, y cómo se escriben los de API y e2e de Playwright
---

# Tests

Las órdenes para lanzarlos están en `/AGENTS.md`.

| Tests | Dónde van | Qué necesitan | Qué prueban |
|---|---|---|---|
| Backend | `/backend/src/test/`, en el paquete de lo que prueban | Solo Java: ni Docker ni base de datos | Cada clase por separado, los controllers con `@WebMvcTest`, la arquitectura, el SQL que carga los datos y la migración Java, con una conexión simulada |
| Frontend | Junto a lo que prueban, en un `.spec.ts` | Solo sus paquetes: simulan las peticiones | Los servicios, los componentes y las páginas |
| API | `/tests/api/` | La aplicación arrancada | Lo que depende de la base de datos real: que la migración se ha ejecutado, las consultas de los `DaoImpl`, que ningún test del backend ejecuta, el orden de las listas y los errores |
| e2e | `/tests/e2e/<funcionalidad>/` | La aplicación arrancada y Chromium | Lo que hace el usuario, en un navegador de verdad |

- El porqué de este reparto es el ADR-04 de [ADR.md](ADR.md).
- `deploy` lanza los del backend al compilar: si uno falla, no arranca nada. Entre ellos está `SinClaudeMdTest`, que falla si hay un `CLAUDE.md` en el repositorio.
- Cómo se escriben los del backend está en su [arquitectura](../back/arquitectura.md#los-tests-que-lo-vigilan), y los del frontend, en la [suya](../front/arquitectura.md#tests).

## Ejecutar los tests durante una corrección

- Mientras se corrige, se ejecutan solo las pruebas de las partes afectadas. En frontend se seleccionan los `.spec.ts` pertinentes con `--include`; en Playwright se pasan los nombres de los ficheros de prueba. Por ejemplo, desde `frontend/`, `VITEST_MAX_WORKERS=2 npx ng test --watch=false --include=src/app/app.spec.ts`, y desde `tests/`, `npm run test:e2e -- t-001-elegir-municipio.spec.ts`.
- Una vez completada la corrección, se ejecuta la batería completa una sola vez: backend, frontend, API y e2e. Si se usa `deploy` para arrancar la versión que se va a probar, sus tests del backend ya cuentan como la ejecución de esa suite.
- En la máquina de desarrollo actual, el frontend se ejecuta con dos trabajadores de Vitest mediante `VITEST_MAX_WORKERS=2 npx ng test --watch=false` desde Git Bash, en `frontend/`. Con más trabajadores, la preparación de jsdom y Angular compite por los recursos y puede agotar el tiempo de pruebas que pasan con menor concurrencia. Es un ajuste local de ejecución, mediante una variable de entorno, y la configuración del proyecto permite el paralelismo habitual.
- Si una investigación no identifica la causa en un intento, se detiene y se informa del problema, de los resultados obtenidos y de lo que falta por averiguar.

## La carpeta `tests/`

Los de API y los e2e usan Playwright. Son los proyectos `api` y `e2e` de `/tests/playwright.config.ts`.

- **No arrancan la aplicación**: antes hay que hacer [`deploy`](compilar-y-arrancar.md).
- **Van al puerto del frontend**, el del `.env` del worktree o el 4200. Los de API también, a través de su proxy.
- **Chromium se instala una vez en cada ordenador**: `npx playwright install chromium`, en `tests/`.
- Los de API importan `test` y `expect` de `@playwright/test`. No consultan la base de datos: solo miran lo que responde la API.
- **Las pruebas de API que cambian territorios van en `/tests/api/territorios.spec.ts`, con las que comprueban los totales oficiales.** Playwright ejecuta en serie las de un mismo fichero; en otro, cambiarían los datos mientras se cuentan. La última del fichero comprueba que no ha quedado nada cambiado.
- **Cada prueba borra lo que crea**, los hijos antes que los padres, y usa códigos libres y nombres propios.

## Escribir un e2e

Cada test son dos ficheros con el mismo nombre, `t-NNN-<qué prueba>`: el `.desc.md`, con los pasos, lo que se espera en cada uno y los avisos, y el `.spec.ts`, con un `test.step` por paso. `t-001-elegir-municipio` sirve de ejemplo.

1. **Recorrer la página** con el skill `playwright-cli` y apuntar los roles y los nombres que se ven. No se sacan del código.
2. **Escribir el `.desc.md`**, y con él, el `.spec.ts`.
3. **Verlo fallar**: romper en la aplicación lo que comprueba, lanzarlo y dejarla como estaba. Un test que no falla entonces no comprueba nada.

Reglas:

- **`test` y `expect` se importan de `e2e/_support/test`**, no de `@playwright/test`. Así el test falla también si el navegador da un `console.error`, un error sin capturar o una respuesta 5xx.
- **Los elementos se buscan, en este orden, con** `getByRole`, `getByLabel`, `getByText` y `getByTestId`. Nunca por una clase CSS ni con `nth()`.
- **Las esperas las hacen las aserciones** (`await expect(…)`), nunca `waitForTimeout`.
- **Si la aplicación está mal, se arregla la aplicación.** Los espacios sobrantes al principio o al final de un texto que presenta la aplicación son también defectos de la aplicación. Se corrige el texto que genera la plantilla o el componente y se conserva la aserción exacta. No se usa `test.skip` ni `test.fixme`, ni se quita o se relaja una aserción.
- Cada test abre la página y no depende de otro.
- **Los municipios solo los cambia `t-015-crud-municipios`.** Los e2e se ejecutan a la vez, así que los demás no comprueban el total de 8.132 ni los recuentos de Soria y Teruel, que son las provincias que usa.
- **Los datos creados se borran en `test.afterEach`**, no en un `finally`: si se agota el tiempo del test, el `finally` ya no puede hacer peticiones y los datos se quedan. El ejemplo es `t-012-crud-provincias`.

### Lo que conviene saber

- **Un 4xx también hace fallar el test**, porque Chromium lo escribe en la consola como error. Los 4xx se prueban en los de API, y cómo los enseña la pantalla, en los del frontend.
- **La lista abierta de un autocompletado tapa los botones de debajo.** Antes de pulsarlos hay que elegir una opción o pulsar fuera, por ejemplo en el título.
- **En un diálogo se espera a su foco inicial antes de escribir en un autocompletado**, con `toBeFocused()` sobre el primer campo editable. El diálogo pone ese foco al terminar de abrirse y, si ya se está escribiendo, cierra la lista.
- **La lista se filtra unos milisegundos después de escribir.** Se comprueba entera con `toHaveText([…])`, que espera, y no leyéndola una vez. El buscador de un listado tarda algo más y mientras tanto se ven las filas anteriores: antes de leerlas se espera al intervalo nuevo («1–20 de 40»).
- **Un enlace dentro de una fila puede esconder que el clic también abre la fila.** Si la página de destino ya se ha cargado, la navegación termina antes de que el clic llegue a la fila, y el test pasa aunque el fallo exista. Se recarga antes de pulsarlo, como en `t-016-municipios-de-un-territorio`.
- **Dos avisos seguidos se ven a la vez un momento.** Antes de volver a guardar se espera a que desaparezca el primero, con `toBeHidden()`.
- **Un nombre encaja también si es parte de otro**: «València» está en «Valencia/València», y «Murcia» y «Madrid», en el nombre de su comunidad. Para encontrar solo el que se busca hace falta `exact: true`.
- **Con el campo vacío, su etiqueta puede recibir el clic.** La de «Comunidad autónoma» es tan larga que ocupa el centro del campo, y Playwright no puede pulsar el `combobox`. Se pulsa la etiqueta, con `getByText` y `exact: true`, como en `t-006-salir-sin-elegir`. Con `fill()` no pasa. El ejemplo del campo aparece al enfocar, por lo que se localiza el combobox por su etiqueta de Material.
- **Los botones propios son botones nativos.** Las acciones se localizan con `getByRole("button", { name: "Aceptar" })` (o «Cancelar», «Limpiar» y «Reintentar»). El grupo de campos tiene el nombre «Selección de municipio» y el enlace de navegación se llama «Elegir municipio». El enlace activo expone `aria-current="page"` incluso con un municipio en la URL.
- **La validación se prueba por intentos de envío.** Se comprueba que al salir de un campo sin elegir y al activar un campo dependiente aún no hay error, que Aceptar muestra el primer error y que corregirlo lo elimina hasta el siguiente envío. `t-006-salir-sin-elegir` recorre esta secuencia con clics reales.
- **Que la URL no ha cambiado se comprueba otra vez tras recargar**: cambia un poco después del clic, y mirarla enseguida podría no verlo.
- **Lo que jsdom no puede probar va en un e2e**, como salir de un campo con un clic fuera (`t-006-salir-sin-elegir`).
