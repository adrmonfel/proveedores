# Cancelar Test Plan

## Application Overview

«Cancelar», en la página `/territorios`, deshace lo que se ha elegido sin aceptar: los tres campos vuelven al último municipio aceptado, que es el de la URL, aunque lo elegido sea de otra comunidad. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-003-cancelar

**File:** `tests/e2e/territorios/t-003-cancelar.spec.ts`

**Steps:**
  1. Abrir `/territorios`, elegir «Comunitat Valenciana», «Valencia/València» y «València» y pulsar «Aceptar»
    - expect: la URL es `/territorios?municipio=46250` y se ve «Municipio elegido», «València» y «Valencia/València · Comunitat Valenciana»
  2. Elegir «Madrid, Comunidad de» en «Comunidad autónoma» y «Alcalá de Henares» en «Municipio», sin aceptar
    - expect: los campos tienen «Madrid, Comunidad de», «Madrid» y «Alcalá de Henares»
    - expect: se sigue viendo «Municipio elegido», «València» y «Valencia/València · Comunitat Valenciana»
  3. Pulsar «Cancelar»
    - expect: los campos vuelven a tener «Comunitat Valenciana», «Valencia/València» y «València»
    - expect: la URL sigue siendo `/territorios?municipio=46250` y se ve «Municipio elegido», «València» y «Valencia/València · Comunitat Valenciana»
  4. Recargar la página
    - expect: todo sigue igual que en el paso 3

**Notes:**
  - Cada opción se busca escribiendo una parte del nombre y pulsándola. «València» está dentro de «Valencia/València», así que hace falta `exact: true`.
  - En el paso 2 la provincia no se toca: Madrid es la única de su comunidad y se elige sola.
  - El municipio se acepta por la interfaz, no entrando con la URL ya puesta: así se prueba que vuelve a lo último aceptado y no a lo que había al entrar.
