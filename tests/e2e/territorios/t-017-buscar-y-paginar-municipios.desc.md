# Buscador y paginación de municipios Test Plan

## Application Overview

El listado `/territorios/municipios` enseña los municipios de 20 en 20, con el intervalo, el total y los botones «Anterior» y «Siguiente». Su buscador encuentra una parte del nombre natural, sin distinguir mayúsculas ni acentos y con la ñ como otra letra, y se combina con los filtros. La búsqueda, los filtros y la página están en la URL.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-017-buscar-y-paginar-municipios

**File:** `tests/e2e/territorios/t-017-buscar-y-paginar-municipios.spec.ts`

**Steps:**
  1. Abrir `/territorios/municipios?provincia=09` y escribir «villa» en «Buscar municipio»
    - expect: la URL es `/territorios/municipios?busqueda=villa&provincia=09`, se ve «1–20 de 40» y «Anterior» está deshabilitado
  2. Pulsar «Siguiente»
    - expect: la URL añade `&pagina=2`, se ve «21–40 de 40», «Siguiente» está deshabilitado y el foco pasa a «Anterior»
    - expect: ninguno de los 20 municipios estaba en la primera página
  3. Recargar, volver atrás e ir adelante en el navegador
    - expect: al recargar siguen la búsqueda y la segunda página; atrás vuelve a la primera, y adelante, a la segunda
  4. Cambiar la búsqueda a «vill»
    - expect: vuelve a la primera página, con «1–20 de 43»
  5. Cambiarla a «villal»
    - expect: salen sus seis municipios y los dos botones están deshabilitados
  6. Abrir `/territorios/municipios?comunidad=10` y buscar «pena»
    - expect: sale solo Penàguila
  7. Buscar «peña»
    - expect: el mensaje es «Ningún municipio coincide con «peña».», sin tabla ni paginación
  8. Pulsar «Borrar búsqueda»
    - expect: el buscador queda vacío y con el foco, sigue el filtro y se ven los 542 municipios de la comunidad
  9. Abrir `/territorios/municipios?comunidad=13`, buscar «LAS ROZAS» y pulsar la ✕ del filtro
    - expect: sale Las Rozas de Madrid y, sin el filtro, también Las Rozas de Valdearroyo: la búsqueda sigue puesta
  10. Buscar «las%rozas»
    - expect: no encuentra ninguno: el % no es un comodín
  11. Abrir `/territorios/municipios?provincia=09` y estrechar la ventana a 575 px
    - expect: desaparece la columna «Comunidad», que vuelve a 576 px

**Notes:**
  - No cambia ningún dato. No comprueba el total de municipios, porque t-015-crud-municipios crea uno y se pueden ejecutar a la vez; tampoco hace ninguna búsqueda en la que salga ese municipio.
  - La búsqueda empieza unos milisegundos después de escribir y mientras tanto se ve lo anterior: antes de leer las filas se espera al intervalo nuevo.
