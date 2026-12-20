---
description: Tareas, en cuatro fases, para hacer los desplegables de provincia y municipio y la base de arquitectura.
sources:
  - resource: diseno.md
---

# Tareas: elegir provincia y municipio, y base de arquitectura

Los pasos para construir lo que dice [el diseño](diseno.md), en cuatro fases. Es el issue #4.

## Intención

La del [diseño](diseno.md#intención). Esta parte añade el orden: cada fase deja la aplicación compilando, con sus tests en verde y arrancando con `./devops-desktop.sh deploy`, aunque falten las siguientes.

## Contexto

- Todo lo técnico (nombres, configuración, textos, reglas y avisos de la prueba de concepto) está en el diseño. Cada tarea dice qué apartado hay que leer; si una tarea y el diseño no coinciden, manda el diseño.
- **Hace falta Docker Desktop arrancado** en las cuatro fases. En el ordenador hay otros contenedores (`prueba_mariadb` y `prueba_mariadb2`, entre otros) que no son de este proyecto: no se tocan.
- Las órdenes de bash se lanzan con Git Bash.
- Los puertos de este worktree son 33104 (base de datos), 8104 (backend) y 4204 (frontend).
- Ninguna tarea hace commits: git, solo con las skills `do-git-*` y cuando lo pida el usuario.
- `docs/` no se modifica.

## Fases

1. [Fase 1 · Datos y arranque](tareas-001.md): la base de datos se crea y se carga sola, y `devops-desktop.sh` arranca y para la aplicación, que sigue enseñando la página del esqueleto.
2. [Fase 2 · API de territorios](tareas-002.md): los dos GET funcionan, con el módulo `territorios` completo y los tests que vigilan la arquitectura.
3. [Fase 3 · Frontend](tareas-003.md): la página `/territorios`, con los dos desplegables, sobre la estructura de carpetas y de estilos definitiva.
4. [Fase 4 · Tests de API y e2e](tareas-004.md): la carpeta `tests/`, con los tests que prueban la aplicación entera.

## Decisiones

Las del [diseño](diseno.md#decisiones). Aquí, además:

- **Cuatro fases, en este orden.** El usuario pidió las tareas por fases. Los datos y el arranque van primero porque sin ellos no se puede comprobar nada de lo demás.
- **`devops-desktop.sh` crece con cada fase.** En la 1 pregunta a `/api/hola`, porque `/api/provincias` aún no existe; en la 2 cambia a `/api/provincias` y se borra `HolaController`; en la 3 añade `npm run api:tipos`, y en la 4, el `npm ci` de `tests/`. Al acabar la 4 es el del diseño.

## Documentación

El contenido de cada página y el texto de los ADR están en [el diseño](diseno.md#documentación). Los ADR llevan los números del diseño desde el principio, aunque en un `ADR.md` falten los de una fase posterior.

| Fase | Páginas |
|---|---|
| 1 | `index.md`, `dominio/glosario.md`, `dominio/territorios.md`, `back/datos.md`, `back/ADR.md` (04), `comun/compilar-y-arrancar.md` y `comun/ADR.md` (03) |
| 2 | `back/arquitectura.md`, `back/ADR.md` (01, 02 y 03), `comun/api.md`, `comun/ADR.md` (01 y 02), `comun/compilar-y-arrancar.md` e `index.md` |
| 3 | `front/arquitectura.md`, `front/estilos.md`, `front/ADR.md` (01 a 04), `comun/compilar-y-arrancar.md`, `dominio/territorios.md` e `index.md` |
| 4 | `comun/tests.md`, `comun/ADR.md` (04), `comun/compilar-y-arrancar.md` e `index.md` |

## Dudas pendientes

Ninguna.

## Descartado

- **Crear `/api/provincias` ya en la fase 1**, para no pasar por `/api/hola`: juntaría los datos, el arranque y el backend en una sola fase demasiado grande.
- **Dejar todos los tests para el final**: cada fase lleva los suyos, para no construir sobre algo roto.

## Fuera de alcance

Lo mismo que en el [diseño](diseno.md#fuera-de-alcance).
