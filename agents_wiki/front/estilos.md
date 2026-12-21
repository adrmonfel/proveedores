---
description: Sistema de diseño, tokens, jerarquía visual, tarjetas y acciones de formulario, contenedor de páginas, barra lateral, globales y personalización de Material
---

# Estilos

Los estilos comunes están en `/frontend/src/styles/`. Los reúne `/frontend/src/styles.scss` siguiendo este orden (ADR-01 de [ADR.md](ADR.md)).

| Carpeta | Qué tiene |
|---|---|
| `s01_utilities` | `_variables.scss` con los valores del sistema de diseño, `_semanticos.scss` con sus significados y defaults, funciones y mixins. |
| `s02_vendor` | La personalización de Angular Material. |
| `s03_base` | Los generadores `_system-tokens.scss` y `_system-tokens-semanticos.scss`, el reset y la tipografía. |
| `s04_components` | Componentes que son solo CSS, con clases `c-` y ficheros `_c-<nombre>.scss`. |
| `s05_layouts` | Formas de colocar el contenido, con clases `l-` y ficheros `_l-<nombre>.scss`. |
| `s06_global` | Modificadores con clases `g--` y declaraciones `!important`, al final de las capas. |

Los componentes de Angular tienen su plantilla y su `.scss` al lado del fichero TypeScript.

## Los tokens

Hay tres niveles (ADR-05).

- `--mf-sys-*` son los valores del sistema. Se generan con bucles a partir de `_variables.scss`. Cada gama de colores va del tono 1, el más claro, al más oscuro. Los generadores recorren su longitud real, incluidos los doce tonos de gris y los siete de negro.
- `--mf-sem-*` expresa los significados y defaults. Las gamas y los colores de uso apuntan a valores del sistema con `var()`, al igual que los defaults de las escalas. Los estilos de la aplicación y los colores de Material consumen estos significados, por ejemplo `--mf-sem-color-peligroso-8` para un error o `--mf-sem-color-fondo` para el fondo.
- Los componentes y layouts pueden declarar sus propias propiedades con el prefijo `--mf-` seguido de su nombre, como `--mf-boton-font-size` o `--mf-l-contenido-max-width`. Las variantes de los componentes cambian sus tokens de estado privado, identificados con `privateState`, y la regla base utiliza sus valores con `var()`.

### Escalas de sistema

El nombre de cada escala se añade al prefijo `--mf-sys-` y a continuación su índice.

| Escala | Índices | Valores |
|---|---|---|
| `color-<gama>` | Desde 1 | Tonos de claro a oscuro, según la gama |
| `padding`, `margin`, `gap` | 0–12 | 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px |
| `font-size` | 1–12 | 10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 40, 48 px |
| `size`, `width` | 0–12 | 0, 1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 256 px |
| `width` por valor | 100, 150…600, 1120 | Anchura en px de 100 a 600, de 50 en 50, más 1120 |
| `border-radius` | 1–13 | 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64 px |
| `border-width` | 0–6 | 0, 1, 2, 3, 4, 6, 8 px |
| `line-height` | 1–8 | 1, 1.15, 1.25, 1.35, 1.5, 1.6, 1.75, 2 |
| `font-weight` | 1–9 | 100 a 900 de 100 en 100 |
| `letter-spacing` | 1–7 | 0, 0.25, 0.5, 1, 1.5, 2, 3 px |
| `opacity` | 1–11 | 0 a 1 de 0.1 en 0.1 |
| `duration` | 1–7 | 0, 100, 150, 200, 300, 400, 500 ms |
| `z-index` | 1–5 | 0, 1, 10, 100, 500 |
| `box-shadow` | 0–5 | Los seis niveles de elevación de Material |

Las familias son `--mf-sys-font-sans-serif`, `--mf-sys-font-serif` y `--mf-sys-font-monospace`.

Los puntos de ruptura Sass se declaran en `$breakpoints` de `_variables.scss`: `tablet` (576 px), `desktop` (768 px) y `fulldesktop` (992 px). Los layouts de columnas se adaptan al espacio disponible dentro de su contenedor. Si hace falta otro punto de ruptura, se añade al mapa común.

### Significados y defaults

Las gamas semánticas se declaran en `$colores-semanticos`, cada una con nueve tonos.

| Significado | Gama |
|---|---|
| principal | lima |
| alternativo | neutros-calidos |
| peligroso | rojo |
| exito | verde-bosque |
| aviso | amarillo |

Los alias de `$colores-uso` cubren el fondo, superficies, texto, borde, foco, marca, cabecera y sombra. El tema claro utiliza el lima 4 de marca, el neutro cálido 8 (grafito) para el texto general y la cabecera, y superficies claras. El lema y el logotipo usan Manrope. El estado de éxito usa verde bosque 4.

`$defaults` define seis referencias semánticas, que se generan como `--mf-sem-font`, `--mf-sem-font-size`, `--mf-sem-padding`, `--mf-sem-border-width`, `--mf-sem-border-radius` y `--mf-sem-duration`. Sus valores en el tema claro son sans-serif, 16 px, 12 px, 1 px, 6 px y 150 ms.

### Cambiar el aspecto

- Para cambiar un valor de la paleta o escala se edita `_variables.scss`.
- Para cambiar el color asociado a un significado se edita `_semanticos.scss`, con `$colores-semanticos` o `$colores-uso`. Los consumidores reciben los valores a través de sus referencias a los tokens semánticos.
- Para otro tema se prepararían otras referencias semánticas, incluido `--mf-sem-color-scheme`. El tema implementado es claro.
- Para cambiar la fuente se edita `$fuentes` en `_variables.scss` y sus importaciones en `s03_base/_typography.scss`. Manrope se empaqueta localmente mediante `@fontsource/manrope` con los pesos latinos 400, 500, 600 y 700. Las páginas usan 16 px para texto general y 24 px para el título principal.

## Botones

El componente CSS `c-boton`, en `s04_components/_c-boton.scss`, se aplica a botones nativos. Se combinan una función y una importancia. Por defecto es normal y primaria.

```html
<button class="c-boton c-boton--funcion-normal c-boton--importancia-primaria" type="submit">
  Aceptar
</button>
```

| Función | Modificador | Gama semántica |
|---|---|---|
| Normal | `c-boton--funcion-normal` | principal |
| Alternativa | `c-boton--funcion-alternativa` | alternativo |
| Peligrosa | `c-boton--funcion-peligrosa` | peligroso |

| Importancia | Modificador | Aspecto |
|---|---|---|
| Primaria | `c-boton--importancia-primaria` | Fondo tono 4, texto grafito, borde transparente y sombra sutil. Al pasar el ratón, fondo tono 3. Al pulsar, tono 4 y sombra interior. |
| Secundaria | `c-boton--importancia-secundaria` | Fondo transparente, borde tono 7 y texto tono 8. |
| Terciaria | `c-boton--importancia-terciaria` | Fondo y borde transparentes, texto tono 8. |

Los botones planos subrayan el texto al pasar el ratón o al pulsar. Todos tienen radio de 6 px, texto de 14 px e indicador visible de foco de teclado. El atributo nativo `disabled` reduce la opacidad y evita los cambios de hover y pulsación. La elección de tonos sostiene los contrastes de texto de 4,5:1 y de bordes visibles y foco de 3:1 sobre las superficies claras.

Las acciones de un formulario se sitúan dentro de su `c-panel`, al borde inferior, siguiendo la jerarquía de *Refactoring UI* (págs. 60–62) y el ejemplo «Pagar / Cancelar» de los apuntes de botones de DIW. Se distribuyen con `l-extremo--acciones` y `l-acciones`:

- A la izquierda, las acciones destructivas como Limpiar, de función peligrosa e importancia terciaria.
- A la derecha, Cancelar de función normal e importancia terciaria y, al final, Aceptar de función normal e importancia primaria.
- Reintentar una carga es una acción normal secundaria junto al error de carga.

El formulario de `/frontend/src/app/features/territorio/paginas/territorio-elegir/territorio-elegir.html` sirve de ejemplo.

## Composición de las páginas

El fondo de la página es la superficie base. Los elementos que requieren agrupación o elevación se colocan en tarjetas independientes, de forma que el contraste y el espacio establezcan la jerarquía (ADR-06 de [ADR.md](ADR.md)).

- Todas las páginas reciben `l-contenido` del marco común. El ancho máximo limita el conjunto, que queda centrado dentro de `main`. La cabecera (título y descripción) y los elementos del contenido se alinean a la izquierda; la cabecera se coloca sobre el fondo, fuera de las tarjetas.
- Los formularios y los resultados se agrupan en `c-panel` (`s04_components/_c-panel.scss`), con superficie blanca, radio de la escala y sombra de nivel 2. El formulario de elección de municipio mide como máximo 500 px. Las tarjetas se sitúan en columnas cuando caben sus anchos previstos y se apilan cuando falta espacio, con el formulario primero.
- Los futuros listados usarán el mismo contenedor, con la tabla y su paginación dentro de una única tarjeta.
- Un dato elegido se presenta mediante jerarquía tipográfica: valor grande y en negrita con texto grafito, información complementaria en neutro 6 y, si hace falta, un rótulo pequeño encima. Se evita el formato «etiqueta: valor». Los colores de estado se reservan para comunicar estados reales, como errores y éxitos. La tarjeta tendrá un estado vacío reconocible, con icono local decorativo y un texto que indique qué falta y cómo completarlo. Si el resultado cambia dinámicamente, se anuncia mediante `role="status"`.

La referencia visual es *Refactoring UI*, en particular «You don't have to fill the whole screen», «Thinking in columns», «Labels are a last resort» y «Don't overlook empty states». La pantalla de territorios (`territorio-elegir.html` y `territorio-elegir.scss`, en su carpeta de página) muestra las reglas aplicadas.

### Navegación lateral

La barra usa un fondo propio de neutro cálido 2 (`--mf-sem-color-superficie-baja`). La diferencia con el tono del contenido delimita las dos regiones sin líneas ni bordes perimetrales. La opción activa ocupa toda la anchura de la barra, con fondo blanco, un borde de acento izquierdo de 3 px en lima 7, icono del mismo tono y texto grafito en negrita. El texto del título de la sección se alinea con el texto de las opciones. Las filas son rectas y llegan a los extremos de la barra.

Se aplica «Use fewer borders» y «Add color with accent borders» de *Refactoring UI*. El ejemplo vigente está en `/frontend/src/app/shared/common/main-layout/main-layout.scss`.

## Material

En `s02_vendor/material/_sistema.scss` se asignan las referencias de los tokens de Material (`--mat-sys-*`). Se aplica `mat.theme-overrides` justo detrás de `mat.theme` en `styles.scss`. Los colores primary y tertiary se sirven de la gama principal, secondary se sirve de la alternativa y error de peligroso 8. Se ajustan también radios, tipografía y niveles de elevación. La paleta requerida por `mat.theme` da paso a estos valores.

Cada personalización adicional se declara mediante el mixin público de Material en su fichero. Los campos outline usan `mat.form-field-overrides` con borde neutro cálido 5, foco y texto oscuros y el radio por defecto. El panel del autocompletado usa `mat.autocomplete-overrides` con superficie clara y elevación de nivel 2, y `mat.option-overrides` distingue selección, hover y foco. `mat.strong-focus-indicators` añade un indicador visible de foco.

Para personalizar otro componente se añade su fichero en `s02_vendor/material/` y se exporta con `@forward` desde `s02_vendor/_index.scss`. Los tokens admitidos están en `_m3-<componente>.scss`, en la carpeta correspondiente de `node_modules/@angular/material`. Se utilizan los mixins públicos y colores semánticos.

## Layouts y globales

Se añade un fichero `_c-<nombre>.scss` en `s04_components` o `_l-<nombre>.scss` en `s05_layouts` para cada componente CSS o layout, con su `@forward` en el índice de la carpeta.

- `l-pagina` apila la cabecera y el cuerpo (`l-pagina__area-cuerpo`) a lo alto de la ventana.
- `l-contenido` centra el contenedor común de página, con relleno y ancho máximo de `--mf-sys-width-1120`, configurable mediante `--mf-l-contenido-max-width`. El marco lo aplica a todas sus rutas hijas.
- `l-extremo` distribuye `l-extremo__izquierda` y `l-extremo__derecha` en extremos opuestos. Las áreas pasan a otra línea si falta espacio. `l-extremo--acciones` las centra en vertical.
- `l-acciones` coloca botones juntos y deja que se reorganicen en varias líneas.

Los modificadores en `s06_global` se generan desde las mismas escalas. Por ejemplo, `g--margin-top-4` añade 16 px de margen superior y `g--color-exito-4` usa el tono de éxito. Las clases disponibles siguen estos patrones.

| Clases | Uso |
|---|---|
| `g--color-<gama>-<n>`, `g--background-color-<gama>-<n>`, `g--border-color-<gama>-<n>` | Texto, fondo y borde de todas las gamas de valores y semánticas |
| `g--font-<familia>`, `g--font-size-<n>`, `g--font-weight-<n>`, `g--line-height-<n>`, `g--letter-spacing-<n>` | Tipografía |
| `g--margin-<n>`, `g--padding-<n>` | Espaciado, con variantes `horizontal`, `vertical`, `top`, `bottom`, `left` y `right` antes del índice |
| `g--width-<valor>`, `g--min-width-<valor>`, `g--max-width-<valor>` | Ancho por valor en px |
| `g--overflow-auto` | Desbordamiento automático |

Para añadir un grupo de modificadores se crea `_g--<nombre>.scss` y se exporta desde el índice de `s06_global`. Se utilizan los tokens del sistema, los semánticos para colores de uso y `!important` para sobreescribir los estilos de componentes y layouts.
