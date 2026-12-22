# Elegir un municipio Test Plan

## Application Overview

Camino principal de la página `/territorios`, accesible desde la navegación lateral de la aplicación. Se busca la comunidad autónoma escribiendo una parte de su nombre, después la provincia y después el municipio, y «Aceptar» guarda el municipio en la URL. Al recargar, los tres campos se rellenan desde ella. La aplicación no tiene login.

## Test Scenarios

### 1. Territorios

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. t-001-elegir-municipio

**File:** `tests/e2e/territorios/t-001-elegir-municipio.spec.ts`

**Steps:**
  1. Abrir la aplicación y pulsar «Elegir municipio»
    - expect: la URL es `/territorios`
    - expect: los campos «Comunidad autónoma», «Provincia» y «Municipio» están vacíos, y solo el primero, activado
    - expect: no se ve ningún municipio elegido
  2. Escribir «valencia» en «Comunidad autónoma»
    - expect: la lista solo tiene la opción «Comunitat Valenciana»
  3. Pulsar la opción «Comunitat Valenciana»
    - expect: «Comunidad autónoma» tiene «Comunitat Valenciana»
    - expect: «Provincia» está activado y vacío, y «Municipio» sigue desactivado
  4. Escribir «valencia» en «Provincia»
    - expect: la lista solo tiene la opción «Valencia/València»
  5. Pulsar la opción «Valencia/València»
    - expect: «Provincia» tiene «Valencia/València», y «Municipio» está activado y vacío
  6. Escribir «valencia» en «Municipio»
    - expect: la lista solo tiene la opción «València»
  7. Pulsar la opción «València» y el botón «Aceptar»
    - expect: la URL es `/territorios?municipio=46250`
    - expect: se ve «Municipio elegido», «València» y «Valencia/València · Comunitat Valenciana»
  8. Recargar la página
    - expect: la URL es la misma
    - expect: los campos tienen «Comunitat Valenciana», «Valencia/València» y «València»
    - expect: se ve «Municipio elegido», «València» y «Valencia/València · Comunitat Valenciana»

**Notes:**
  - Los campos son `combobox`, y su nombre es la etiqueta. Las opciones son `option`.
  - «València» está dentro de «Valencia/València»: para pulsar el municipio hace falta `exact: true`.
  - La lista se filtra unos milisegundos después de escribir. La aserción tiene que esperar (`toHaveText` con la lista entera), no leerla una vez.
  - La tarjeta de resultado es un `status`. Existe siempre y muestra el estado vacío cuando no hay municipio aceptado.
  - El código de la URL no dice la comunidad: al recargar se le pregunta al servidor.
