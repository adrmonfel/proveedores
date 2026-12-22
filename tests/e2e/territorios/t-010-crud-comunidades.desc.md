# Mantenimiento de comunidades autónomas Test Plan

## Application Overview

La página inicial `/territorios/comunidades` permite mantener las comunidades autónomas. La tabla muestra los nombres naturales, ordenados por su forma INE, y los recuentos de provincias y municipios. El código solo se ve en el formulario. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-010-crud-comunidades

**File:** `tests/e2e/territorios/t-010-crud-comunidades.spec.ts`

**Steps:**
  1. Abrir la aplicación y comprobar el listado
    - expect: la URL es `/territorios/comunidades`, su enlace está activo y la tabla tiene las columnas Nombre, Provincias y Municipios
    - expect: contiene las 19 comunidades; Comunitat Valenciana tiene 3 provincias y 542 municipios
    - expect: los dos recuentos de cada fila son enlaces: uno a las provincias de esa comunidad y otro a sus municipios
  2. Pulsar «Elegir municipio» y volver a «Comunidades autónomas»
    - expect: cada enlace activa su página y se conserva la navegación directa
  3. Pulsar «Nueva comunidad autónoma», escribir el código 95 y el nombre «La Peña MF E2E CRUD» y «Guardar»
    - expect: se cierra el diálogo, aparece la nueva fila con ambos recuentos a cero, y se ve «Comunidad autónoma guardada» con su icono
  4. Enfocar el botón con el nombre de la fila y pulsar Intro
    - expect: se abre «Editar comunidad autónoma», el código 95 es de solo lectura y el nombre se puede editar
  5. Cambiar el nombre a «La Pena MF E2E CRUD» y guardar
    - expect: se cierra el diálogo, la fila enseña el nombre nuevo y desaparece el anterior, y se anuncia el guardado
  6. Abrir la edición, pulsar «Borrar», cancelar y pulsar «Borrar» de nuevo
    - expect: la confirmación tiene título «¿Borrar La Pena MF E2E CRUD?» y dice «No se puede deshacer»; cancelar devuelve a la edición sin perder los valores
  7. Confirmar «Borrar»
    - expect: se cierra el diálogo, desaparece la fila y se ve «Comunidad autónoma borrada» con su icono

**Notes:**
  - Se localiza la tabla por su nombre accesible, las filas por su encabezado y las acciones por su texto.
  - El aviso visible contiene un icono de éxito y el texto; hay también un anuncio accesible con el mismo texto.
  - El código y los nombres son temporales y exclusivos. Si la prueba falla, se limpia la comunidad de prueba mediante la API al salir.
