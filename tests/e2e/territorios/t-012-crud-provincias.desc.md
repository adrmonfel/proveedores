# Mantenimiento de provincias Test Plan

## Application Overview

La página `/territorios/provincias` permite mantener las provincias. La tabla muestra los nombres naturales, ordenados por su forma INE, la comunidad autónoma de cada una y su recuento de municipios. Con `?comunidad=<código>` enseña solo las de esa comunidad. El código solo se ve en el formulario. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-012-crud-provincias

**File:** `tests/e2e/territorios/t-012-crud-provincias.spec.ts`

**Steps:**
  1. Abrir la aplicación y pulsar «Provincias» en la navegación
    - expect: la URL es `/territorios/provincias`, su enlace es el único activo y la tabla tiene las columnas Nombre, Comunidad y Municipios
    - expect: contiene las 52 provincias, sin filtros; Castellón/Castelló es de Comunitat Valenciana y tiene 135 municipios
    - expect: el recuento de cada fila es un enlace a los municipios de esa provincia
  2. Pulsar «Nueva provincia» y «Guardar» sin rellenar nada
    - expect: se ven los errores de los tres campos y el foco va a «Código»
  3. Escribir el código 95 y el nombre «La Peña MF E2E Provincia», elegir «La Rioja» y «Guardar»
    - expect: se cierra el diálogo, aparece la nueva fila con La Rioja y 0 municipios, y se ve «Provincia guardada.» con su icono
  4. Abrir `/territorios/provincias?comunidad=17`, enfocar el botón con el nombre de la fila y pulsar Intro
    - expect: la tabla tiene solo La Rioja y la provincia nueva
    - expect: se abre «Editar provincia», el código 95 es de solo lectura, y el nombre y la comunidad son los guardados
  5. Cambiar el nombre a «La Pena MF E2E Provincia» y guardar
    - expect: la fila enseña el nombre nuevo, desaparece el anterior, se anuncia el guardado y el filtro sigue puesto
  6. Abrir la edición, cambiar la comunidad a «Cantabria» y guardar
    - expect: la fila deja de verse en el filtro de La Rioja, que sigue puesto, y el foco pasa a «Nueva provincia»
  7. Ir a «Comunidades autónomas» y pulsar el recuento de provincias de Cantabria
    - expect: Cantabria tiene 2 provincias y La Rioja 1
    - expect: el listado filtrado por Cantabria contiene la provincia trasladada, con esa comunidad
  8. Abrir la edición, pulsar «Borrar», cancelar y pulsar «Borrar» de nuevo
    - expect: la confirmación tiene título «¿Borrar La Pena MF E2E Provincia?» y avisa de que no se puede deshacer; cancelar devuelve a la edición sin perder los valores
  9. Confirmar «Borrar»
    - expect: se cierra el diálogo, desaparece la fila, se ve «Provincia borrada.» con su icono y el filtro sigue puesto

**Notes:**
  - Es el único e2e que cambia provincias, y por eso puede comprobar el total de 52. Usa La Rioja y Cantabria, cuyos recuentos no comprueba ningún otro.
  - El código y los nombres son temporales y exclusivos. Si la prueba falla, se limpia la provincia de prueba mediante la API al salir, también si agota su tiempo.
  - Antes de escribir en «Comunidad autónoma» se espera a que «Nombre» tenga el foco: el diálogo se lo da al terminar de abrirse y cerraría la lista de opciones.
  - El aviso visible contiene un icono de éxito y el texto; hay también un anuncio accesible con el mismo texto.
