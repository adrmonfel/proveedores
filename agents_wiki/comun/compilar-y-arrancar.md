---
description: Qué hace cada orden de devops-desktop.sh, qué puertos usa cada worktree, qué se puede poner en el .env, dónde están los logs y qué dice el único README
---

# Compilar y arrancar

La aplicación se arranca y se para siempre con `/devops-desktop.sh`, nunca lanzando el backend o el frontend por su cuenta (ADR-03 de [ADR.md](ADR.md)). Hacen falta Docker arrancado, Java 25 y Node; en Windows, se lanza desde Git Bash.

## El README

Solo hay un README, `/README.md`. Dice qué es el proyecto, qué hace falta (Docker, Java 25, Node y, en Windows, Git Bash), que se arranca con `./devops-desktop.sh deploy` y remite a `/AGENTS.md` y a `/agents_wiki/index.md`.

- **Los ficheros de ayuda que dejan los generadores se borran**: el `README.md` de `ng new` y el `HELP.md` de Spring Initializr. Hablan de la herramienta, no del proyecto, y el de Angular dice que se arranque con `ng serve`.
- **Ningún README contradice cómo se arranca**: si uno dice otra forma de hacerlo que no sea `devops-desktop.sh`, se corrige o se borra.

## Órdenes

| Orden | Qué hace |
|---|---|
| `deploy` | Para el backend y el frontend si estaban arrancados, levanta la base de datos, compila el backend con sus tests, genera los tipos del contrato para el frontend, arranca los dos y da la URL. Se vuelve a lanzar para ver un cambio del backend |
| `undeploy` | Para los tres servidores. Los datos se quedan en `tmp/db` |
| `status` | Dice con ✓ o ✗ si responde cada servidor |
| `log` | Enseña las últimas 100 líneas del log del backend y termina |
| `delete-db` | Vacía `tmp/db`. Antes hay que hacer `undeploy`. El siguiente `deploy` crea la base de datos otra vez |

- `deploy` instala los paquetes del frontend y los de los [tests](tests.md), con `npm ci`, solo si falta el `node_modules` de `frontend/` o el de `tests/`. Si cambia un `package.json`, se instalan a mano.
- `deploy` vuelve a generar `frontend/src/app/api/esquema.d.ts` ([Tipos del contrato](../front/arquitectura.md#tipos-del-contrato)). Si sale como modificado en git, es que el contrato ha cambiado.
- El primer `deploy` con la base de datos vacía tarda más, porque carga los municipios: el backend puede necesitar alrededor de un minuto. El script espera hasta dos.
- `deploy` y `status` dan por bueno el backend cuando responde `/api/comunidades`, que lee de la base de datos. Si ella falla, el backend también sale con ✗.

## El `.env` y los puertos

Cada worktree tiene su `.env` en la raíz, que no se guarda en git, y su base de datos en `tmp/db`. Así puede haber varios arrancados a la vez.

Si no hay `.env` y la rama es `issue_N_…`, `deploy` lo crea con los puertos de ese issue. Uno que ya existe no se toca. En una rama sin número no se crea y valen los puertos por defecto.

| Variable | En la rama del issue N | Por defecto |
|---|---|---|
| `DB_PORT` | 33100 + N | 3306 |
| `BACKEND_PORT` | 8100 + N | 8080 |
| `FRONTEND_PORT` | 4200 + N | 4200 |
| `DB_USER` y `DB_PASSWORD` | No se escriben en el `.env` | `proveedores` |

- El script exporta las variables, y de ahí las leen el backend (`application.properties`) y el proxy que pasa `/api` del frontend al backend (`frontend/proxy.conf.mjs`). Playwright lee el `.env` por su cuenta, en `tests/playwright.config.ts`.
- `DB_USER` y `DB_PASSWORD` se pueden añadir a mano. MariaDB solo los usa al crear la base de datos: para cambiarlos después hace falta `undeploy`, `delete-db` y `deploy`.

## Si algo falla

- **Logs**: `tmp/back.log`, `tmp/front.log` y, para la base de datos, `docker compose logs db`.
- **Consultar la base de datos**: `docker compose exec db mariadb -uproveedores -pproveedores proveedores`.
- **«No se pueden generar los tipos del contrato»**: o `openapi.yaml` tiene un error, o `node_modules` es de antes de añadir `openapi-typescript`. Lo segundo se arregla con `npm ci` en `frontend/`.
- **«El puerto … lo usa otro programa»**: el script para los procesos por su puerto y, en Windows, solo si son `java.exe` o `node.exe`. Hay que cerrar ese programa o cambiar el puerto en el `.env`.
- **Linux**: la parte del script que para los procesos (`lsof` y `kill`) no se ha probado. Los scripts (`devops-desktop.sh`, `backend/mvnw`) se guardan en git con permiso de ejecución (`git add --chmod=+x`).
