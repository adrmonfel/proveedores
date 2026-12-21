# Cambiar de provincia Test Plan

## Application Overview

En la página `/territorios`, el municipio depende de la provincia. Al elegir otra de la misma comunidad, la comunidad se conserva, el municipio que había se vacía y la lista pasa a ser la de la nueva provincia. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-004-cambiar-de-provincia

**File:** `tests/e2e/territorios/t-004-cambiar-de-provincia.spec.ts`

**Steps:**
  1. Abrir `/territorios`, elegir «Comunitat Valenciana» y «Valencia/València», escribir «alb» en «Municipio» y pulsar la opción «Albaida»
    - expect: «Municipio» tiene «Albaida»
  2. Pulsar «Provincia» y, en la lista, la opción «Alicante/Alacant»
    - expect: «Provincia» tiene «Alicante/Alacant», y «Municipio» está vacío y activado
    - expect: «Comunidad autónoma» sigue teniendo «Comunitat Valenciana»
    - expect: no se ve ningún error
  3. Pulsar «Aceptar»
    - expect: se ve «Elige un municipio de la lista» y la URL sigue siendo `/territorios`
  4. Pulsar «Municipio»
    - expect: la lista tiene los 141 municipios de Alicante, con «Albatera» y sin «Albaida»
  5. Escribir «alb» en «Municipio»
    - expect: la lista solo tiene la opción «Albatera»
  6. Pulsar la opción «Albatera» y el botón «Aceptar»
    - expect: la URL es `/territorios?municipio=03005` y se ve «Municipio elegido», «Albatera» y «Alicante/Alacant · Comunitat Valenciana»
    - expect: «Comunidad autónoma» y «Provincia» siguen teniendo «Comunitat Valenciana» y «Alicante/Alacant»

**Notes:**
  - En el paso 2 se pulsa la opción sin escribir. Al escribir, la provincia queda sin elegir y el municipio se vacía ya entonces; así se pasa directamente de una provincia a otra.
  - El paso 3 comprueba que el municipio se ha vaciado de verdad. Un código que no es de la nueva lista también se vería como un campo vacío, pero «Aceptar» lo guardaría.
  - «alb» encaja con 11 municipios de Valencia y con uno de Alicante. Por eso la lista del paso 5, entera, comprueba que no queda ninguno de la provincia anterior.
