# Texto que no está en la lista Test Plan

## Application Overview

El error principal de la página `/territorios`: escribir en «Comunidad autónoma», en «Provincia» o en «Municipio» un texto que no es de la lista y pulsar «Aceptar». Sale el error del campo, el texto se queda para poder corregirlo y no se guarda nada en la URL. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-002-texto-que-no-esta-en-la-lista

**File:** `tests/e2e/territorios/t-002-texto-que-no-esta-en-la-lista.spec.ts`

**Steps:**
  1. Abrir `/territorios`
    - expect: «Comunidad autónoma» está vacío y no se ve ningún error
  2. Escribir «Narnia» en «Comunidad autónoma» y pulsar «Aceptar»
    - expect: se ve «Elige una comunidad autónoma de la lista» y «Comunidad autónoma» sigue teniendo «Narnia»
    - expect: «Provincia» y «Municipio» están desactivados y no se ven sus errores
    - expect: la URL sigue siendo `/territorios`
  3. Escribir «valencia» en «Comunidad autónoma» y pulsar la opción «Comunitat Valenciana»
    - expect: ya no se ve «Elige una comunidad autónoma de la lista»
  4. Escribir «Narnia» en «Provincia»
    - expect: mientras se escribe no se ve «Elige una provincia de la lista»
  5. Pulsar «Aceptar»
    - expect: se ve «Elige una provincia de la lista» y «Provincia» sigue teniendo «Narnia»
    - expect: «Municipio» está desactivado y no se ve su error
    - expect: la URL sigue siendo `/territorios`
  6. Escribir «valencia» en «Provincia» y pulsar la opción «Valencia/València»
    - expect: ya no se ve «Elige una provincia de la lista»
  7. Escribir «Narnia» en «Municipio»
    - expect: mientras se escribe no se ve «Elige un municipio de la lista»
  8. Pulsar «Aceptar»
    - expect: se ve «Elige un municipio de la lista» y «Municipio» sigue teniendo «Narnia»
    - expect: la URL sigue siendo `/territorios` y no se ve ningún municipio elegido
  9. Recargar la página
    - expect: la URL sigue siendo `/territorios` y los tres campos están vacíos

**Notes:**
  - Solo sale el error del primer campo que falta: los siguientes están desactivados.
  - Tras los pasos 3 y 6 ya se ve el error del campo siguiente, porque se ha pulsado «Aceptar» antes. Por eso los pasos 4 y 7 comprueban que se quita al escribir: así el de los pasos 5 y 8 es el del texto «Narnia».
  - Un cambio de URL llega un poco después del clic, y comprobar enseguida que no ha cambiado podría no verlo. El paso 9 lo vuelve a comprobar tras recargar.
