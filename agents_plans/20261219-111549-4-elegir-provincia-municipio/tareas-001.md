---
description: Base de datos MariaDB cargada con los datos del INE y devops-desktop.sh para arrancar y parar la aplicación.
---

# Fase 1 · Datos y arranque

Al acabar, `./devops-desktop.sh deploy` levanta MariaDB con las 19 comunidades, las 52 provincias y los 8.132 municipios, el backend y el frontend. La página sigue siendo la del esqueleto.

- [✅] **Preparar git.** En `.gitignore` de la raíz, añadir `tmp/` y `.env`, sin tocar el bloque de agent-kit. Crear `.gitattributes` en la raíz con `*.sh`, `*.sql` y `*.csv` como `text eol=lf`. Hecho si `git check-ignore tmp/x .env` nombra los dos y `git check-attr eol devops-desktop.sh` da `lf`.

- [✅] **Generar la migración.** Seguir «4. Datos» del diseño.
  - Crear `backend/datos-ine/` con `comunidades.csv` y `provincias.csv`, copiados tal cual de los bloques de `docs/provincias-municipios.txt`, y `municipios.csv`, sacado del zip cuya URL da el diseño. El zip no se guarda.
  - Escribir `generar-migracion.mjs`, en Node y sin paquetes, que escribe `backend/src/main/resources/db/migration/V1__crear_territorios.sql` con las tres tablas y un `INSERT` por línea.
  - Hecho si el fichero tiene 19, 52 y 8.132 `INSERT`, si «Asturias, Principado de» sale entero, si los 91 municipios con apóstrofo lo llevan doblado y si lanzar el script dos veces da el mismo fichero.

- [✅] **Configurar el backend y la base de datos.** Seguir «Dependencias», «4. Datos» y «5. Arranque» del diseño.
  - En `backend/pom.xml`, añadir `spring-boot-starter-data-jpa`, `spring-boot-starter-flyway`, `flyway-mysql` y `mariadb-java-client`. Las demás dependencias llegan en la fase 2.
  - Escribir `application.properties` como en el diseño, con `DB_USER` y `DB_PASSWORD`.
  - Crear `compose.yaml` en la raíz, con los mismos nombres de variable y los mismos valores por defecto.
  - Borrar `ProveedoresApplicationTests`, que necesita base de datos.
  - Hecho si `./mvnw clean package` termina bien sin ninguna base de datos arrancada y `docker compose config` enseña `proveedores` como usuario y contraseña sin `.env`, y los valores nuevos si se le pasan `DB_USER` y `DB_PASSWORD`.

- [✅] **Tests de la migración y de `CLAUDE.md`.** Escribir `MigracionTerritoriosTest` y `SinClaudeMdTest`, como en la tabla de «7. Tests» del diseño. El segundo busca desde la raíz del repositorio y no entra en `.git`, `node_modules`, `target` ni `tmp`. Hecho si pasan con `./mvnw test`, y si fallan al quitar una línea del SQL y al crear un `CLAUDE.md` en la raíz, respectivamente. Las dos pruebas se deshacen.

- [✅] **Proxy del frontend.** Cambiar `frontend/proxy.conf.json` por `proxy.conf.mjs`, que lee `BACKEND_PORT` y usa 8080 si no está, y cambiar `proxyConfig` en `angular.json`. Hecho si no queda ninguna referencia a `proxy.conf.json`. Que funciona se comprueba con `deploy`.

- [✅] **Escribir `devops-desktop.sh`.** En la raíz, con `deploy`, `undeploy`, `status`, `log` y `delete-db`, según «5. Arranque» del diseño y `clase:daw:daw-proyecto:tema04` (su URL está en el diseño), con las precondiciones y los mensajes del tema.
  - `deploy` crea el `.env` si no existe y la rama es `issue_N_…`, y no toca uno que ya exista.
  - En esta fase, el backend está listo cuando responde `/api/hola`. Todavía no se lanza `npm run api:tipos` ni se toca `tests/`.
  - El backend y el frontend se paran por puerto; en Windows, con `taskkill`. Las comprobaciones usan `localhost`.
  - Hecho si funciona todo esto: `deploy` crea el `.env` con 33104, 8104 y 4204 y da la URL; `status` da tres ✓; un segundo `deploy` vuelve a compilar y arrancar; `log` termina solo; `delete-db` se niega con la base de datos arrancada; `undeploy` deja tres ✗ y los puertos libres; `delete-db` deja `tmp/db` vacía; y una orden desconocida explica las que hay.

- [✅] **Actualizar `AGENTS.md`.** Según «8. AGENTS.md» del diseño: la primera línea sobre `agents.config.json` y «Órdenes» con `devops-desktop.sh`, `./mvnw test` y `npx ng test --watch=false`. Las líneas de `test:api`, `test:e2e` y `api:tipos` se añaden en las fases 3 y 4, cuando existan. La regla de npm, los límites y el resto no cambian.

- [✅] **Comprobar que todo funciona.** `./mvnw test` y `npx ng test --watch=false` pasan. Desde cero (`undeploy`, `delete-db` y `deploy`), `status` da tres ✓ y `http://localhost:4204` enseña «Mestral Fusta», que llega del backend por el proxy. Con `docker compose exec db mariadb`, las tablas tienen 19, 52 y 8.132 filas, y el 46250 es València, de la provincia 46. Es una comprobación a mano: no se escribe ningún test que consulte la base de datos.

- [✅] **Actualizar la wiki** con el skill `k-wiki`: las páginas de la fase 1 de la tabla «Documentación» de [tareas.md](tareas.md#documentación), con el contenido y los ADR del diseño. Cuentan solo lo que ya existe: en `comun/compilar-y-arrancar.md`, el script tal como queda en esta fase.
