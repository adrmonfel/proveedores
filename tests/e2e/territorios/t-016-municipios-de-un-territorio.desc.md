# Municipios de una comunidad autónoma o de una provincia Test Plan

## Application Overview

A los municipios de un territorio se llega por tres enlaces: el recuento de cada fila de Comunidades autónomas, el de cada fila de Provincias y el de la vista que bloquea el borrado de una provincia. Abren `/territorios/municipios` con `?comunidad=<código>` o `?provincia=<código>`. Cada filtro se ve encima de la tabla, con el nombre del territorio y una ✕ que lo retira. Se pueden combinar los dos.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-016-municipios-de-un-territorio

**File:** `tests/e2e/territorios/t-016-municipios-de-un-territorio.spec.ts`

**Steps:**
  1. Abrir `/territorios/comunidades` y pulsar el recuento de municipios de Comunitat Valenciana
    - expect: la URL es `/territorios/municipios?comunidad=10`, está activo el enlace «Municipios» y no se abre ningún diálogo
    - expect: se ven el filtro «Comunitat Valenciana» y «1–20 de 542», y todas las filas son de esa comunidad
  2. Pulsar «Provincias» en la navegación
    - expect: el filtro no pasa a las provincias, que salen todas
  3. Recargar y pulsar el recuento de municipios de Castellón/Castelló
    - expect: no se abre ningún diálogo y la URL es `/territorios/municipios?provincia=12`, se ven el filtro «Castellón/Castelló» y «1–20 de 135», y todas las filas son de esa provincia
  4. Abrir `/territorios/municipios?comunidad=10&provincia=12` y recargar
    - expect: se ven los dos filtros y «1–20 de 135», también tras recargar
  5. Pulsar la ✕ de Castellón/Castelló
    - expect: queda solo el filtro de la comunidad, con sus 542 municipios, y el foco pasa a «Nuevo municipio»
  6. Volver atrás y pulsar la ✕ de Comunitat Valenciana
    - expect: vuelven los dos filtros y después queda solo el de la provincia, con sus 135 municipios
  7. Pulsar la ✕ que queda
    - expect: la URL es `/territorios/municipios`, no hay filtros y se ven municipios de otras provincias
  8. Abrir `/territorios/provincias`, abrir Castellón/Castelló, pulsar «Borrar» y «Volver»
    - expect: aparece «No se puede borrar», con el enlace a sus municipios, y «Volver» regresa a la edición
  9. Pulsar «Borrar» y el enlace «Ver los municipios de Castellón/Castelló»
    - expect: sin cambios que perder, se cierra el diálogo y se ven sus municipios filtrados
  10. Volver atrás, abrir Castellón/Castelló, cambiar el nombre, pulsar «Borrar» y el mismo enlace
    - expect: se pide confirmar el descarte sin salir de la página; «Seguir editando» conserva el nombre escrito
  11. Pulsar «Borrar», el enlace y «Descartar cambios»
    - expect: se cierra el diálogo y se ven los municipios filtrados
  12. Volver a «Provincias»
    - expect: la provincia conserva su nombre y sus 135 municipios

**Notes:**
  - Antes de pulsar el recuento de la provincia se recarga. Si la página de los municipios ya se ha cargado, la navegación termina antes de que el clic llegue a la fila, y la prueba no vería que también la abre.
  - No cambia ningún dato. No comprueba el total de municipios, porque t-015-crud-municipios crea uno y se pueden ejecutar a la vez.
