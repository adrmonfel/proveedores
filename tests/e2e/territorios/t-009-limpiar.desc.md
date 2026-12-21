# Limpiar Test Plan

## Application Overview

«Limpiar», en la página `/territorios`, deja la página como recién abierta: los tres campos vacíos, la provincia y el municipio desactivados, con el estado vacío en la tarjeta de resultado y sin `municipio` en la URL. Después, «Cancelar» ya no recupera el municipio que se había aceptado. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-009-limpiar

**File:** `tests/e2e/territorios/t-009-limpiar.spec.ts`

**Steps:**
  1. Abrir `/territorios`, elegir «Comunitat Valenciana», «Valencia/València» y «València» y pulsar «Aceptar»
    - expect: la URL es `/territorios?municipio=46250` y se ve «Municipio elegido», «València» y «Valencia/València · Comunitat Valenciana»
  2. Pulsar «Limpiar»
    - expect: los tres campos están vacíos, y «Provincia» y «Municipio» desactivados
    - expect: el `status` muestra «Aún no has elegido ningún municipio» y las instrucciones
    - expect: la URL es `/territorios`
  3. Elegir «Comunitat Valenciana», «Valencia/València» y «Gandia», sin aceptar, y pulsar «Cancelar»
    - expect: la página queda igual que en el paso 2
  4. Recargar la página
    - expect: la página sigue igual que en el paso 2

**Notes:**
  - Cada opción se busca escribiendo una parte del nombre y pulsándola. «València» está dentro de «Valencia/València», así que hace falta `exact: true`.
  - El paso 3 va antes de recargar porque recargar ya olvida lo aceptado: así se prueba que «Cancelar» no recupera nada.
  - La URL se comprueba con `toHaveURL`, que espera: cambia un poco después del clic.
