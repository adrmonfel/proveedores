# Salir sin elegir Test Plan

## Application Overview

En la página `/territorios`, abrir la lista de un campo y pulsar fuera de él, sin escribir ni elegir nada, deja a la vista el error del campo. Pasa igual en «Comunidad autónoma», en «Provincia» y en «Municipio». La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-006-salir-sin-elegir

**File:** `tests/e2e/territorios/t-006-salir-sin-elegir.spec.ts`

**Steps:**
  1. Abrir `/territorios` y pulsar «Comunidad autónoma»
    - expect: se abre la lista, con «Andalucía»
    - expect: no se ve ningún error
  2. Pulsar fuera, en el título «Elegir un municipio»
    - expect: la lista se cierra y «Comunidad autónoma» sigue vacío
    - expect: se ve «Elige una comunidad autónoma de la lista»
    - expect: no se ven los errores de «Provincia» ni de «Municipio», que están desactivados
  3. Escribir «valencia» en «Comunidad autónoma» y pulsar la opción «Comunitat Valenciana»
    - expect: ya no se ve «Elige una comunidad autónoma de la lista», ni tampoco el error de «Provincia»
  4. Pulsar «Provincia»
    - expect: se abre la lista, con «Alicante/Alacant», y no se ve su error
  5. Pulsar fuera, en el título «Elegir un municipio»
    - expect: la lista se cierra y «Provincia» sigue vacío
    - expect: se ve «Elige una provincia de la lista»
    - expect: no se ve el error de «Municipio», que está desactivado
  6. Escribir «valencia» en «Provincia» y pulsar la opción «Valencia/València»
    - expect: ya no se ve «Elige una provincia de la lista», ni tampoco el error de «Municipio»
  7. Pulsar «Municipio»
    - expect: se abre la lista, con «Ademuz», y no se ve su error
  8. Pulsar fuera, en el título «Elegir un municipio»
    - expect: la lista se cierra y «Municipio» sigue vacío
    - expect: se ve «Elige un municipio de la lista»

**Notes:**
  - Se sale con un clic de verdad, no con Tab ni quitando el foco: es el caso que no se puede comprobar en jsdom.
  - En el paso 1 se pulsa la etiqueta «Comunidad autónoma», que con el campo vacío ocupa su centro: Playwright no puede pulsar ahí el `combobox`, porque el clic lo recibe ella. Se busca con `exact: true`, porque el texto es parte del error.
  - Antes de pulsar fuera hay que esperar a que la lista esté abierta. Con ella cerrada se sale del campo por otro camino.
  - El error se comprueba con la lista ya cerrada, para ver que sigue ahí después de salir.
  - No se pulsa «Aceptar», que también enseña los errores.
