# Cambiar de comunidad Test Plan

## Application Overview

En la página `/territorios`, la provincia y el municipio dependen de la comunidad autónoma. Al elegir otra, los dos se vacían, la lista de provincias pasa a ser la de la nueva comunidad y no se puede aceptar hasta elegirlos. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-008-cambiar-de-comunidad

**File:** `tests/e2e/territorios/t-008-cambiar-de-comunidad.spec.ts`

**Steps:**
  1. Abrir `/territorios`, elegir «Comunitat Valenciana», «Valencia/València» y «València» y pulsar «Aceptar»
    - expect: la URL es `/territorios?municipio=46250` y se ve «Municipio elegido», «València» y «Valencia/València · Comunitat Valenciana»
  2. Pulsar «Comunidad autónoma» y, en la lista, la opción «Aragón»
    - expect: «Comunidad autónoma» tiene «Aragón»
    - expect: «Provincia» está vacío y activado, y «Municipio», vacío y desactivado
    - expect: no se ve el error de «Provincia»
  3. Pulsar «Aceptar»
    - expect: se ve «Elige una provincia de la lista»
    - expect: la URL sigue siendo `/territorios?municipio=46250`
  4. Pulsar «Provincia»
    - expect: la lista es «Huesca», «Teruel» y «Zaragoza»
  5. Recargar la página
    - expect: la URL sigue siendo `/territorios?municipio=46250`
    - expect: los campos vuelven a tener «Comunitat Valenciana», «Valencia/València» y «València»

**Notes:**
  - En el paso 2 se pulsa la opción sin escribir. Al escribir, la comunidad queda sin elegir y los otros dos se vacían ya entonces; así se pasa directamente de una comunidad a otra.
  - «Aceptar» se pulsa antes de abrir la lista de provincias, que lo taparía.
  - Un cambio de URL llega un poco después del clic, y comprobar enseguida que no ha cambiado podría no verlo. El paso 5 lo vuelve a comprobar tras recargar.
  - «València» está dentro de «Valencia/València»: para pulsar el municipio hace falta `exact: true`.
