# Confirmaciones de municipios Test Plan

## Application Overview

El formulario de municipios se abre sobre su listado. Cancelar, Esc o pulsar fuera cierran un formulario intacto. Los cambios, también un traslado a medias, requieren confirmación de descarte. Al elegir otra provincia hay que escribir las tres últimas cifras del código, y al volver a la suya se recupera el que tenía. Un municipio no tiene nada que impida borrarlo.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-018-confirmaciones-municipios

**File:** `tests/e2e/territorios/t-018-confirmaciones-municipios.spec.ts`

**Steps:**
  1. Abrir `/territorios/municipios?provincia=12`, pulsar la provincia en la fila de Aín y pulsar Esc sin editar
    - expect: se abre su edición, con código 12002, Castellón/Castelló y Comunitat Valenciana; Esc cierra y devuelve el foco al nombre de la fila
  2. Abrir otra vez y pulsar fuera del diálogo sin editar
    - expect: se cierra sin confirmación
  3. Abrir, elegir la provincia «Teruel», volver a elegir «Castellón/Castelló» y pulsar «Cancelar»
    - expect: con Teruel hay que escribir el código, que empieza por 44, y la comunidad es Aragón
    - expect: con Castellón/Castelló vuelven el código 12002 de solo lectura y su comunidad, y se cierra sin confirmación porque no hay cambios
  4. Abrir, cambiar el nombre, elegir «Teruel», escribir 990 en el código y pulsar «Cancelar»
    - expect: se muestra «Tienes cambios sin guardar» en el mismo diálogo y «Seguir editando» recupera el nombre, la provincia y el código escritos
  5. Pulsar Esc y después fuera del diálogo
    - expect: también piden confirmar el descarte, y «Seguir editando» lo conserva todo
  6. Pulsar «Borrar» y «Cancelar»
    - expect: la confirmación «¿Borrar Aín?» lleva el nombre guardado, no el escrito, y «Cancelar» recupera lo escrito
  7. Pulsar «Cancelar» y «Descartar cambios»
    - expect: el diálogo se cierra y la fila conserva su nombre, su provincia y su comunidad, también al recargar

**Notes:**
  - Se realiza en un viewport de escritorio de 1280 × 800. Pulsar fuera es un clic en un punto visible del fondo oscurecido que queda fuera del diálogo centrado.
  - No se guarda ningún cambio en los datos oficiales. El alta, el traslado y la baja completos están en t-015-crud-municipios.
