# Comunidad de una provincia Test Plan

## Application Overview

La Región de Murcia tiene una sola provincia, con varios municipios. En la página `/territorios`, al elegir la comunidad, la provincia se elige sola y solo falta el municipio. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-007-comunidad-de-una-provincia

**File:** `tests/e2e/territorios/t-007-comunidad-de-una-provincia.spec.ts`

**Steps:**
  1. Abrir `/territorios`
    - expect: los tres campos están vacíos
  2. Escribir «region de murcia» en «Comunidad autónoma» y pulsar la opción «Región de Murcia»
    - expect: «Comunidad autónoma» tiene «Región de Murcia»
    - expect: «Provincia» tiene «Murcia», sin haberlo tocado
    - expect: «Municipio» está activado y vacío
  3. Escribir «yecla» en «Municipio», pulsar la opción «Yecla» y el botón «Aceptar»
    - expect: la URL es `/territorios?municipio=30043` y se ve «Municipio elegido», «Yecla» y «Murcia · Región de Murcia»
  4. Recargar la página
    - expect: la URL es la misma y se ve «Municipio elegido», «Yecla» y «Murcia · Región de Murcia»
    - expect: los campos tienen «Región de Murcia», «Murcia» y «Yecla»

**Notes:**
  - «Murcia» es una provincia, un municipio y parte del nombre de la comunidad: cada campo se comprueba por su etiqueta, y las opciones se buscan con `exact: true`.
  - Que el municipio también se elige solo si es el único lo comprueba `t-005-ceuta-elige-su-municipio`.
