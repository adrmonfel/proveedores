# Mantenimiento de municipios Test Plan

## Application Overview

La página `/territorios/municipios` permite mantener los municipios. La tabla muestra, de 20 en 20, los nombres naturales ordenados por su forma INE, con la provincia y la comunidad autónoma de cada uno, y tiene un buscador. El código solo se ve en el formulario: son las dos cifras de la provincia y tres más, y solo cambia si el municipio pasa a otra provincia. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-015-crud-municipios

**File:** `tests/e2e/territorios/t-015-crud-municipios.spec.ts`

**Steps:**
  1. Abrir la aplicación y pulsar «Municipios» en la navegación
    - expect: la URL es `/territorios/municipios`, su enlace es el único activo y la tabla tiene las columnas Nombre, Provincia y Comunidad
    - expect: se ven 20 municipios, sin filtros, y «1–20 de 8.132»
  2. Pulsar «Nuevo municipio» y «Guardar» sin rellenar nada
    - expect: se ven los errores del nombre y de la provincia, el código está deshabilitado y el foco va a «Nombre»
  3. Escribir el nombre «Las Peñas MF E2E Municipio», elegir «Soria», escribir 99 en el código y «Guardar»
    - expect: se ven Castilla y León y el prefijo 42, y el código pide tres cifras
  4. Escribir 990 en el código y «Guardar»
    - expect: se cierra el diálogo, se ve «Municipio guardado.» con su icono y el total es 8.133
  5. Buscar «las peñas mf e2e», enfocar el botón con el nombre de la fila y pulsar Intro
    - expect: sale solo el municipio nuevo, de Soria y Castilla y León, con «1–1 de 1»
    - expect: se abre «Editar municipio», el código 42990 es de solo lectura, y el nombre y la provincia son los guardados
  6. Cambiar el nombre a «Las Penas MF E2E Municipio» y guardar
    - expect: se anuncia el guardado y la búsqueda, que sigue puesta, ya no lo encuentra; el foco pasa a «Nuevo municipio»
  7. Buscar «las penas mf e2e», abrir el municipio, elegir «Teruel» y «Guardar»
    - expect: la comunidad pasa a ser Aragón, el prefijo, 44, y el resto del código se vacía y es obligatorio
  8. Escribir 990 en el código y «Guardar»
    - expect: se anuncia el guardado, la fila es de Teruel y Aragón, y al abrirla el código es 44990
  9. Ir a «Provincias» y pulsar el recuento de municipios de Teruel
    - expect: Soria tiene 183 municipios y Teruel 237
    - expect: el listado filtrado por Teruel empieza en «1–20 de 237»
  10. Buscar «las penas mf e2e», abrir el municipio, pulsar «Borrar», cancelar y pulsar «Borrar» de nuevo
    - expect: la confirmación tiene título «¿Borrar Las Penas MF E2E Municipio?» y avisa de que no se puede deshacer; cancelar devuelve a la edición sin perder los valores
  11. Confirmar «Borrar»
    - expect: se cierra el diálogo, se ve «Municipio borrado.» con su icono y la búsqueda ya no lo encuentra
  12. Pulsar «Borrar búsqueda» y quitar el filtro de Teruel
    - expect: Teruel vuelve a tener 236 municipios, y el total, a ser 8.132

**Notes:**
  - Es el único e2e que cambia municipios, y por eso puede comprobar el total de 8.132. Usa Soria y Teruel, cuyos recuentos no comprueba ningún otro.
  - Los códigos y los nombres son temporales y exclusivos. Si la prueba falla, se limpia el municipio de prueba mediante la API al salir, también si agota su tiempo y tanto si se había trasladado como si no.
  - Antes de escribir en «Provincia» se espera a que «Nombre» tenga el foco: el diálogo se lo da al terminar de abrirse y cerraría la lista de opciones.
  - Con la provincia elegida, el nombre accesible del campo del código incluye el prefijo: «Código, empieza por 42».
  - El aviso visible contiene un icono de éxito y el texto; hay también un anuncio accesible con el mismo texto.
  - Antes de volver a guardar se espera a que el aviso desaparezca: mientras uno sustituye a otro se ven los dos.
