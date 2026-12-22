# Provincias de una comunidad autónoma Test Plan

## Application Overview

Desde el listado de comunidades autónomas se llega a las provincias de una de ellas por dos enlaces: el recuento de su fila y el de la vista que bloquea su borrado. Los dos abren `/territorios/provincias?comunidad=<código>`. El filtro se ve encima de la tabla, con el nombre de la comunidad y una ✕ que lo retira.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-014-provincias-de-una-comunidad

**File:** `tests/e2e/territorios/t-014-provincias-de-una-comunidad.spec.ts`

**Steps:**
  1. Abrir `/territorios/comunidades` y pulsar el recuento de provincias de Comunitat Valenciana
    - expect: la URL es `/territorios/provincias?comunidad=10`, está activo el enlace «Provincias» y no se abre ningún diálogo
    - expect: se ve el filtro «Comunitat Valenciana» y solo sus tres provincias
  2. Recargar la página
    - expect: siguen el filtro y las tres provincias
  3. Pulsar la ✕ del filtro
    - expect: la URL es `/territorios/provincias`, el filtro desaparece, se ven también las demás provincias y el foco pasa a «Nueva provincia»
  4. Volver atrás en el navegador, y atrás otra vez
    - expect: primero vuelve el filtro con sus tres provincias y después el listado de comunidades autónomas
  5. Abrir Comunitat Valenciana, pulsar «Borrar» y el enlace «Ver las provincias de Comunitat Valenciana»
    - expect: sin cambios que perder, se cierra el diálogo y se ven sus provincias filtradas
  6. Volver atrás, abrir Comunitat Valenciana, cambiar el nombre, pulsar «Borrar» y el mismo enlace
    - expect: se pide confirmar el descarte sin salir de la página; «Seguir editando» conserva el nombre escrito
  7. Pulsar «Cancelar» y «Descartar cambios»
    - expect: el diálogo se cierra sin ir a las provincias: el destino pendiente se ha olvidado al seguir editando
  8. Repetir el cambio, «Borrar» y el enlace, y pulsar «Descartar cambios»
    - expect: se cierra el diálogo y se ven las provincias filtradas
  9. Volver a «Comunidades autónomas»
    - expect: la comunidad conserva su nombre y sus recuentos
  10. Estrechar la ventana a 375 px y recorrer Comunidades autónomas, Provincias y Municipios
    - expect: las tres tablas caben en su tarjeta sin desplazamiento horizontal

**Notes:**
  - No cambia ningún dato. No comprueba el total de provincias, porque t-012-crud-provincias crea una y se pueden ejecutar a la vez.
