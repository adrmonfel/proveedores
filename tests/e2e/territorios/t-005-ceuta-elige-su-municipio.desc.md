# Ceuta elige su municipio Test Plan

## Application Overview

Ceuta es una comunidad con una única provincia y un único municipio, y los tres se llaman igual. En la página `/territorios`, al elegir la comunidad, los otros dos se eligen solos y se puede aceptar sin tocarlos. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-005-ceuta-elige-su-municipio

**File:** `tests/e2e/territorios/t-005-ceuta-elige-su-municipio.spec.ts`

**Steps:**
  1. Abrir `/territorios`
    - expect: «Provincia» y «Municipio» están vacíos y desactivados
  2. Escribir «ceuta» en «Comunidad autónoma» y pulsar la opción «Ceuta»
    - expect: «Comunidad autónoma» tiene «Ceuta»
    - expect: «Provincia» y «Municipio» tienen «Ceuta» y están activados, sin haberlos tocado
  3. Pulsar «Aceptar»
    - expect: la URL es `/territorios?municipio=51001` y se ve «Municipio elegido», «Ceuta» y «Ceuta · Ceuta»
  4. Recargar la página
    - expect: la URL es la misma, los tres campos tienen «Ceuta» y se ve «Municipio elegido», «Ceuta» y «Ceuta · Ceuta»

**Notes:**
  - La comunidad, la provincia y el municipio se llaman igual: cada campo se comprueba por su etiqueta.
  - El código de la URL comprueba que se ha elegido el municipio, y no solo que se ve su nombre.
