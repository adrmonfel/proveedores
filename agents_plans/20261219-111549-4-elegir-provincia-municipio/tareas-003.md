---
description: Estructura definitiva del frontend, autocompletado genérico, componente de provincia y municipio y página de muestra.
---

# Fase 3 · Frontend

Al acabar, en `/territorios` se eligen la provincia y el municipio con los dos desplegables encadenados, sobre la estructura de carpetas y de estilos que seguirá toda la aplicación.

El diseño de todo está en «6. Frontend», y los avisos de la prueba de concepto, en «Lo que se ha probado»: hay que leer los dos antes de cada tarea. Cada tarea deja `npx ng test --watch=false` y `npx ng build` sin errores. Los paquetes se instalan con `npm install`.

- [✅] **Estilos.** Crear `src/styles/`, con sus seis carpetas, y reescribir `styles.scss`, según el diseño y las páginas de DIW que cita: los `@use` al principio, `mat.theme` y, justo detrás, `mat.theme-overrides`. Los tokens `--mlt-sys-*` salen de las variables de `s01_utilities` y toman los valores de la paleta azure actual. En `s02_vendor/material/` van `_sistema.scss` y un fichero por componente de Material que se use; si una tarea posterior usa otro, añade el suyo. Hecho si `npx ng build` termina bien, si el aspecto sigue siendo el de antes y si cambiar un color en `_variables.scss` se ve en la aplicación.

- [✅] **Tipos del contrato.** Instalar `openapi-typescript` como dependencia de desarrollo, con el `overrides` del diseño y sin `--legacy-peer-deps`. Añadir el script `api:tipos`, generar `src/app/api/esquema.d.ts` y hacer que `deploy` lo lance antes de arrancar el frontend, después del `npm ci`. Añadir a `AGENTS.md` la línea de `api:tipos`. Hecho si `npm ci` funciona desde cero, si `npm approve-scripts --allow-scripts-pending` no deja nada pendiente y si `deploy` vuelve a generar el fichero sin dejar cambios en git.

- [✅] **Servicios de `api/`.** Crear `api.ts` (`API_BASE_URL`, `apiUrl()` y `mensajesError()`), `provincia/`, `municipio/` y `views/problema.model.ts`, con los `.model.ts` como alias de los tipos generados. Tests de los dos servicios y de `mensajesError()`: con `errors`, solo con `detail` y con el servidor caído. `MunicipioApi` no pide nada sin provincia.

- [✅] **Raíz y marco.** Cambiar el prefijo a `mlt` y `app-root` a `mlt-app`, dejar `app.html` solo con el `router-outlet`, poner el idioma y la moneda en `app.config.ts`, y crear `shared/common/main-layout/` y `shared/common/cabecera/`, con «Mestral Fusta» y sin menú. `app.routes.ts` carga el marco. Hecho si la aplicación enseña la cabecera y sus tests pasan.

- [✅] **`mlt-autocompletado`.** El componente genérico, en `shared/ui/componentes/autocompletado/`, con las entradas y el comportamiento del diseño. Escribir los tests de «7. Tests» del diseño: filtro sin mayúsculas ni tildes, opción única elegida sola, error con un texto que no está en la lista, que guarda el código y no el nombre, y que al abrirlo con algo elegido sale la lista entera. Además: el error no sale mientras se escribe, aunque ninguna opción encaje, y un código puesto antes de que llegue la lista enseña su nombre al llegar. Hecho si pasan y si el componente no importa nada de `api/` ni menciona provincias.

- [✅] **`mlt-provincia-municipio`.** El componente de negocio, en `features/territorio/componentes/provincia-municipio/`, según el diseño. Tests: municipio desactivado sin provincia, vacío al cambiarla, valor inicial `46250` que rellena los dos campos, Ceuta con su municipio elegido solo, una sola petición de municipios por provincia, los mensajes de error, y «Reintentar», que repite la petición sin perder la provincia. Al probarlo hay que contar con que `whenStable()` espera a que terminen las peticiones pendientes.

- [✅] **Página `/territorios`.** Crear `features/territorio/paginas/territorio.routes.ts` y `territorio-elegir/`, con carga diferida, y hacer que la ruta vacía lleve a ella. «Aceptar», «Cancelar» y la recarga funcionan como en el diseño, también con un municipio de la URL que no existe. Tests de la página: aceptar con los dos elegidos, aceptar con algo sin elegir, cancelar con y sin algo aceptado, y entrar con un municipio en la URL.

- [✅] **Comprobar que todo funciona.** `./mvnw test`, `npx ng test --watch=false` y `npx ng build` pasan, y el build no supera el aviso de 500 kB; si lo supera, se dice y no se sube el límite. Después, `deploy` y recorrer `/territorios` en el navegador con `playwright-cli`: buscar «valencia», elegir València, aceptar y recargar; cambiar de provincia; elegir Ceuta; escribir un texto que no está en la lista; salir con un clic fuera dejando el campo vacío; cancelar; y parar solo el backend para ver el mensaje y «Reintentar». En la consola solo puede haber los errores de esa última prueba.

- [✅] **Actualizar la wiki** con el skill `k-wiki`: las páginas de la fase 3 de la tabla «Documentación» de [tareas.md](tareas.md#documentación). `front/arquitectura.md` cuenta también cómo se usan los dos componentes en un formulario nuevo.
