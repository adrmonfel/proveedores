# Confirmaciones de comunidades autónomas Test Plan

## Application Overview

El formulario de comunidades autónomas se abre sobre su listado. Cancelar, Esc o pulsar fuera cierran un formulario intacto. Los cambios requieren confirmación de descarte. Si la comunidad tiene provincias, Borrar muestra su bloqueo sin enviar una baja.

## Test Scenarios

### 1. Territorios

**File:** `tests/e2e/territorios/t-011-confirmaciones-comunidades.spec.ts`

**Steps:**
  1. Abrir el listado, pulsar la celda de municipios de Comunitat Valenciana por fuera del número y pulsar Esc sin editar
    - expect: se abre la edición de la comunidad, con código 10 y nombre natural; Esc cierra y devuelve el foco al nombre de la fila
  2. Abrir otra vez y pulsar fuera del diálogo sin editar
    - expect: se cierra sin confirmación; el foco vuelve al nombre de la fila, pero la fila no se queda resaltada
  3. Salir del nombre con el tabulador y volver con Mayús+Tab
    - expect: la fila se resalta, porque el foco es de teclado
  4. Abrir, modificar el nombre sin guardar y pulsar «Cancelar»
    - expect: se muestra «Tienes cambios sin guardar» en el mismo diálogo y «Seguir editando» recupera lo escrito
  5. Pulsar Esc y después «Seguir editando»; pulsar fuera y volver a seguir editando
    - expect: ambos intentos muestran la confirmación y conservan el nombre modificado al regresar al formulario
  6. Pulsar «Borrar»
    - expect: aparece «No se puede borrar» y el mensaje «Comunitat Valenciana no se puede borrar porque tiene 3 provincias», con el enlace «Ver las provincias de Comunitat Valenciana»; «Volver» recupera lo escrito
  7. Pulsar «Cancelar» y «Descartar cambios»
    - expect: el diálogo se cierra, se conserva la fila original con sus recuentos y no se ha guardado el nombre modificado

**Notes:**
  - Se realiza en un viewport de escritorio de 1280 × 800. Pulsar fuera es un clic en un punto visible del fondo oscurecido que queda fuera del diálogo centrado.
  - Los dos recuentos son enlaces y no abren la fila: por eso se pulsa la celda a la izquierda del número. Los enlaces a las provincias se recorren en t-014-provincias-de-una-comunidad, y los de los municipios, en t-016-municipios-de-un-territorio.
  - No se guarda ningún cambio en los datos oficiales. El bloqueo conocido de dependencias no emite una petición deliberadamente inválida.
