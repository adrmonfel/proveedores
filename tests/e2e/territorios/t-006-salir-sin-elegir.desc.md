# Salir sin elegir Test Plan

## Application Overview

En la página `/territorios`, abrir la lista de un campo y pulsar fuera de él, sin escribir ni elegir nada, cierra la lista sin mostrar el error. El error solo aparece al pulsar «Aceptar». Pasa igual en «Comunidad autónoma», en «Provincia» y en «Municipio». La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-006-salir-sin-elegir

**File:** `tests/e2e/territorios/t-006-salir-sin-elegir.spec.ts`

**Steps:**
  1. Abrir `/territorios` y pulsar «Comunidad autónoma»
    - expect: se abre la lista, con «Andalucía», sin errores
  2. Pulsar fuera, en el título «Elegir un municipio»
    - expect: la lista se cierra, la comunidad sigue vacía y no se ve ningún error
  3. Pulsar «Aceptar»
    - expect: se ve solo el error de la comunidad
  4. Elegir «Comunitat Valenciana»
    - expect: desaparece el error y no se ve el de la provincia
  5. Pulsar «Provincia»
    - expect: se abre la lista, con «Alicante/Alacant», sin errores
  6. Pulsar fuera, en el título
    - expect: la lista se cierra, la provincia sigue vacía y el municipio desactivado, sin errores
  7. Pulsar «Aceptar»
    - expect: se ve solo el error de la provincia
  8. Elegir «Valencia/València»
    - expect: desaparece su error y no se ve el del municipio
  9. Pulsar «Municipio»
    - expect: se abre la lista, con «Ademuz», sin errores
  10. Pulsar fuera, en el título
    - expect: la lista se cierra, el municipio sigue vacío y no hay errores
  11. Pulsar «Aceptar»
    - expect: se ve solo el error del municipio

**Notes:**
  - Se sale con un clic de verdad, no con Tab ni quitando el foco: es el caso que no se puede comprobar en jsdom.
  - En el paso 1 se pulsa la etiqueta «Comunidad autónoma», que con el campo vacío ocupa su centro: Playwright no puede pulsar ahí el `combobox`, porque el clic lo recibe ella. Se busca con `exact: true`, porque el texto es parte del error.
  - Antes de pulsar fuera hay que esperar a que la lista esté abierta. Con ella cerrada se sale del campo por otro camino.
  - Se comprueba que no hay error con la lista cerrada, y que aparece solo al enviar.
  - Cada envío enseña únicamente el primer error pendiente.
