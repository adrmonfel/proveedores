---
description: "Cómo se organizan los estilos: las seis carpetas, los tokens --mlt-sys-*, cómo se cambia un color o la letra, cómo se personaliza Material y cómo se añade un layout o un global"
---

# Estilos

Los estilos comunes están en `/frontend/src/styles/`, y `/frontend/src/styles.scss` los junta (ADR-01 de [ADR.md](ADR.md)).

| Carpeta | Qué tiene |
|---|---|
| `s01_utilities` | Las variables, con **los valores de todo el sistema de diseño**, y los mixins. No genera CSS |
| `s02_vendor` | La personalización de Material |
| `s03_base` | Los tokens `--mlt-sys-*`, que salen de las variables, y los estilos de `body` |
| `s04_components` | Componentes que son solo CSS, con clases `c-`. Aún no hay ninguno |
| `s05_layouts` | Formas de colocar el contenido que son solo CSS, con clases `l-` |
| `s06_global` | Modificadores, con clases `g--`. Aún no hay ninguno |

Lo que tiene HTML es un componente de Angular, con su `.scss` al lado.

## Los tokens

En cualquier estilo se usan los tokens `--mlt-sys-*`, nunca un color, un tamaño de letra o un espacio escrito a mano.

| Token | Escala |
|---|---|
| `--mlt-sys-color-<gama>-<n>` | Del 1, el más oscuro, al 9, el más claro |
| `--mlt-sys-font-size-<n>` | Del 1 al 11 |
| `--mlt-sys-padding-<n>` | Del 0 al 10, de 4 en 4 píxeles: el 4 son 16px |
| `--mlt-sys-border-radius-<n>` | Del 1 al 6. El 6 es redondo del todo |
| `--mlt-sys-box-shadow-<n>` | Del 0, sin sombra, al 5 |
| `--mlt-sys-font-default` | La letra |

- **Las gamas son de dos clases.** Unas dicen el color (`azul`, `rojo`, `gris`…) y otras, para qué se usa: `principal`, `alternativo`, `destacado` y `peligroso`. Estas apuntan a una de las primeras. Si el color tiene un significado, se usa la segunda clase: un error es `peligroso-4`, no `rojo-4`.
- **No hay escala de márgenes**: se usa la de `padding`.
- **No hay breakpoints**: el contenido se recoloca solo, con `flex-wrap` o `grid` con `auto-fit`.
- **Solo hay tema claro.**

## Cambiar el aspecto

Se cambia en `s01_utilities/_variables.scss`, y llega a nuestros estilos y a Material:

- **Un color**: su tono, en `$colores`.
- **El color de un uso**, por ejemplo el principal: la gama a la que apunta, en `$colores-semanticos`. Una gama nueva se añade antes a `$colores`, con sus nueve tonos.
- **La letra**: `$familia-sans`, y el enlace que la descarga, en `/frontend/src/index.html`.

La paleta que recibe `mat.theme` en `styles.scss` no cambia nada: los colores se ponen encima.

## Material

Se personaliza en `s02_vendor/material/`, de dos formas. Las clases internas de Material (`.mat-mdc-…`) no se tocan.

- **Para todos sus componentes**: `_sistema.scss` da a los tokens de Material (`--mat-sys-*`) los valores de los nuestros. Lo aplica `mat.theme-overrides`, que tiene que ir justo detrás de `mat.theme`.
- **Para uno**: un fichero por componente, con su mixin `mat.<componente>-overrides`.

Al usar por primera vez un componente de Material:

1. Crear su fichero en `s02_vendor/material/`, como `_toolbar.scss`, con los valores en tokens `--mlt-sys-*`.
2. Añadirlo con `@forward` en `s02_vendor/_index.scss`.

Los tokens que admite un componente están en `_m3-<componente>.scss`, en su carpeta de `node_modules/@angular/material`.

La sombra del panel del autocompletado se deja sin personalizar a propósito: Material le pone una fija, que no es ninguna de las de nuestra escala.

## Añadir un layout o un global

1. Crear su fichero en `s05_layouts` o en `s06_global`: uno por layout o por tipo de modificador.
2. Añadirlo con `@forward` en el `_index.scss` de su carpeta.

Ya hay dos layouts: `l-pagina`, para el contenido de una página, y `l-acciones`, para los botones de un formulario.
