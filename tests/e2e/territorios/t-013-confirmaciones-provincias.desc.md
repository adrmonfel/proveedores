# Confirmaciones de provincias Test Plan

## Application Overview

El formulario de provincias se abre sobre su listado. Cancelar, Esc o pulsar fuera cierran un formulario intacto. Los cambios, también los de la comunidad autónoma, requieren confirmación de descarte. Si la provincia tiene municipios, Borrar muestra su bloqueo sin enviar una baja.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-013-confirmaciones-provincias

**File:** `tests/e2e/territorios/t-013-confirmaciones-provincias.spec.ts`

**Steps:**
  1. Abrir `/territorios/provincias`, pulsar la comunidad autónoma en la fila de Castellón/Castelló y pulsar Esc sin editar
    - expect: se abre su edición, con código 12, nombre natural y Comunitat Valenciana; Esc cierra y devuelve el foco al nombre de la fila
  2. Abrir otra vez y pulsar fuera del diálogo sin editar
    - expect: se cierra sin confirmación
  3. Abrir, escribir «arag» en la comunidad autónoma, elegir «Aragón» y pulsar «Cancelar»
    - expect: se muestra «Tienes cambios sin guardar» en el mismo diálogo y «Seguir editando» recupera la comunidad elegida
  4. Escribir «mur» en la comunidad autónoma y pulsar Esc dos veces
    - expect: el primer Esc cierra solo la lista de opciones; el segundo pide confirmar el descarte
  5. Pulsar «Seguir editando», elegir «Aragón» y pulsar fuera del diálogo
    - expect: también pide confirmar el descarte, y «Seguir editando» conserva la comunidad elegida
  6. Pulsar «Borrar»
    - expect: aparece «No se puede borrar» y el mensaje dice que tiene 135 municipios, con el enlace «Ver los municipios de Castellón/Castelló»; «Volver» recupera lo elegido
  7. Pulsar «Cancelar» y «Descartar cambios»
    - expect: el diálogo se cierra y la fila conserva Comunitat Valenciana y sus 135 municipios, también al recargar

**Notes:**
  - El recuento de municipios es un enlace y no abre la fila: por eso se pulsa otra celda. Los dos enlaces a los municipios se recorren en t-016-municipios-de-un-territorio.
  - Se realiza en un viewport de escritorio de 1280 × 800. Pulsar fuera es un clic en un punto visible del fondo oscurecido que queda fuera del diálogo centrado.
  - No se guarda ningún cambio en los datos oficiales. El bloqueo conocido de dependencias no emite una petición deliberadamente inválida.
