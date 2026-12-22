---
description: "Sistema de diseño, tokens, jerarquía visual, tarjetas y listados, formularios, diálogos y avisos, marco de páginas y personalización de Material"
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

### Sombras

**Cada elemento lleva la sombra de su nivel**: cuanto más por encima de la página está, mayor es. Es la escala de los apuntes de DIW.

| Nivel | Elemento |
|---|---|
| `--mf-sys-box-shadow-1` | Botones primarios |
| `--mf-sys-box-shadow-2` | Tarjetas |
| `--mf-sys-box-shadow-3` | Menús desplegables, como la lista del autocompletado |
| `--mf-sys-box-shadow-4` | Avisos |
| `--mf-sys-box-shadow-5` | Modales |

**Un valor que no está en el sistema no se usa**: no se escriben sombras propias en un componente. La excepción es la sombra hundida del botón pulsado, porque la escala solo tiene sombras hacia fuera.

El aviso de éxito (`MatSnackBar`) lleva la de nivel 3 y no la de nivel 4: Material la tiene fija en su CSS y `mat.snack-bar-overrides` no tiene un token para cambiarla.

### Significados y defaults

Las gamas semánticas se declaran en `$colores-semanticos`, cada una con nueve tonos.

| Significado | Gama |
|---|---|
| principal | lima |
| alternativo | neutros-calidos |
| peligroso | rojo |
| exito | verde-bosque |
| aviso | amarillo |

Los alias de `$colores-uso` cubren el fondo, superficies, texto, borde, foco, marca, cabecera y sombra. El tema claro utiliza el lima 4 de marca, el neutro cálido 8 (grafito) para el texto general y la cabecera, y superficies claras. El lema y el logotipo usan Manrope. La gama de éxito usa verde bosque. Los avisos de éxito usan fondo grafito, texto blanco e icono verde.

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
| Primaria | `c-boton--importancia-primaria` | Fondo tono 4, texto grafito, borde transparente y [sombra](#sombras) de nivel 1. Al pasar el ratón, fondo tono 3. Al pulsar, tono 4 y sombra interior. La función peligrosa usa fondo peligroso 7 (#b52222), texto blanco y peligroso 8 al pasar el ratón. |
| Secundaria | `c-boton--importancia-secundaria` | Fondo transparente, borde tono 7 y texto tono 8. |
| Terciaria | `c-boton--importancia-terciaria` | Fondo y borde transparentes, texto tono 8. |

Los botones planos subrayan el texto al pasar el ratón o al pulsar. Todos tienen radio de 6 px, texto de 14 px e indicador visible de foco de teclado. El atributo nativo `disabled` reduce la opacidad y evita los cambios de hover y pulsación. La elección de tonos sostiene los contrastes de texto de 4,5:1 y de bordes visibles y foco de 3:1 sobre las superficies claras.

Las acciones de un formulario se sitúan en el borde inferior de su `c-panel` o de su diálogo, siguiendo la jerarquía de *Refactoring UI* (págs. 60–62) y el ejemplo «Pagar / Cancelar» de los apuntes de botones de DIW. Se distribuyen con `l-extremo--acciones` y `l-acciones`:

- A la izquierda, las acciones destructivas como Limpiar y Borrar durante la edición, de función peligrosa e importancia terciaria.
- A la derecha, Cancelar de función normal e importancia terciaria y, al final, Guardar o Aceptar de función normal e importancia primaria.
- La confirmación de borrado usa Borrar de función peligrosa e importancia primaria. La de descarte usa Descartar cambios con esa misma jerarquía y Seguir editando de función normal e importancia terciaria.
- Reintentar una carga es una acción normal secundaria junto al error de carga.

El formulario de `/frontend/src/app/features/territorio/paginas/territorio-elegir/territorio-elegir.html` sirve de ejemplo.

## Composición de las páginas

El fondo de la página es la superficie base. Los elementos que requieren agrupación o elevación se colocan en tarjetas independientes, de forma que el contraste y el espacio establezcan la jerarquía (ADR-06 de [ADR.md](ADR.md)).

- Todas las páginas reciben `l-contenido` del marco común. El ancho máximo limita el conjunto, que queda centrado dentro de `main`. La cabecera (título y descripción) y los elementos del contenido se alinean a la izquierda; la cabecera se coloca sobre el fondo, fuera de las tarjetas. **El texto de apoyo bajo el título va en el color de texto secundario** (`--mf-sem-color-texto-secundario`), para que no compita con él.
- Los formularios y los resultados se agrupan en `c-panel` (`s04_components/_c-panel.scss`), con superficie blanca, radio de la escala y sombra de nivel 2. El formulario de elección de municipio mide como máximo 500 px. Las tarjetas se sitúan en columnas cuando caben sus anchos previstos y se apilan cuando falta espacio, con el formulario primero.
- Los listados usan el mismo contenedor, con la tabla, las herramientas y la paginación cuando corresponda dentro de una única tarjeta. La cabecera, con el título, su [frase](#listados) y el botón primario de alta, se coloca sobre el fondo, fuera de la tarjeta y con el botón a la derecha.
- Un dato elegido se presenta mediante jerarquía tipográfica: valor grande y en negrita con texto grafito, información complementaria en neutro 6 y, si hace falta, un rótulo pequeño encima. Se evita el formato «etiqueta: valor». Los colores de estado se reservan para comunicar estados reales, como errores y éxitos. La tarjeta de resultado del selector tiene un estado vacío con icono local decorativo y un texto que indica qué falta y cómo completarlo. Los listados anuncian su estado vacío con un mensaje y permiten borrar la búsqueda cuando explica la ausencia de resultados. Si el resultado cambia dinámicamente, se anuncia mediante `role="status"`.

La referencia visual es *Refactoring UI*, en particular «You don't have to fill the whole screen», «Thinking in columns», «Labels are a last resort» y «Don't overlook empty states». La pantalla de territorios (`territorio-elegir.html` y `territorio-elegir.scss`, en su carpeta de página) muestra las reglas aplicadas.

### Listados

**Cada listado lleva bajo el título una frase que dice qué se puede pulsar y para qué**, como «Pulsa una provincia para editarla, o su número para ver sus municipios.». Usa `cabecera-pagina__descripcion`.

La tarjeta común `mf-tarjeta-tabla` usa `c-panel` y agrupa la tabla con sus herramientas. `s04_components/_c-tabla.scss` proporciona la clase `c-tabla` para una tabla semántica. Los encabezados llevan una superficie neutra clara y un peso intermedio. El nombre principal usa grafito y peso 500 (`c-tabla__nombre` o `c-tabla__accion`), y las celdas secundarias llevan el color de texto secundario. Las filas tienen separadores suaves y una fila interactiva (`c-tabla__fila--interactiva`) usa superficie media (#dedfd7) bajo el puntero o con foco de teclado. La cabecera usa superficie baja (#f0f0e8).

**La fila se resalta por el foco solo si es de teclado**, con `:has(:focus-visible)` y no con `:focus-within`: al cerrar un diálogo con el ratón, el foco vuelve al botón de su fila y con `:focus-within` se quedaría resaltada.

Los recuentos se alinean a la derecha. Los que enlazan a otro listado son un `mf-enlace-recuento`, de `features/territorio/componentes/enlace-recuento/`:

- El número va en grafito y peso 500, sin subrayar, con una flecha `›` detrás. La flecha es decorativa: se pone con CSS y texto alternativo vacío, para que no la lean los lectores de pantalla.
- **Se subraya solo al pasar el ratón o con el foco de teclado.** Entonces sale también un aviso emergente que dice adónde lleva: «Ver las 8 provincias de Andalucía».
- Su relleno agranda la zona de clic sin mover la cifra.

La cabecera y los recuentos de las páginas de territorios comparten `territorio-listado.scss`, en `features/territorio/paginas/`.

En móvil se reduce el relleno de las celdas (8 px a los lados por debajo de `desktop` y 4 px por debajo de `tablet`, en `--mf-tabla-padding-horizontal`) y los nombres ocupan varias líneas sin partir palabras:

- Una columna que se puede deducir de otra se oculta por debajo de `tablet` (576 px) con `c-tabla__columna--prescindible`, en su encabezado y en sus celdas. Es lo que hace la comunidad en Municipios: se deduce de la provincia y se ve en el formulario.
- Las celdas usan `overflow-wrap: break-word`, no `anywhere`: con `anywhere` la columna se estrecha por debajo de su palabra más larga y la parte.
- En los nombres con variantes, un `<wbr>` detrás de cada barra permite cambiar de línea entre ellas («Alicante/» y «Alacant»). Los separa `variantes()`, de `features/territorio/paginas/variantes.ts`, como en `territorio-municipios.html`.
- Si ni así cabe, la tabla se desplaza en horizontal dentro de su región y la página no. Las tres de territorios caben a 360 px; a 320 px, las de Comunidades autónomas y Provincias ya se desplazan.

Cuando hay filtros, se muestran como elementos visibles que se pueden retirar individualmente con una ✕. La paginación, cuando se proporciona, se sitúa debajo de la tabla con el intervalo y los botones Anterior y Siguiente. Se adapta el conjunto a la anchura disponible.

El buscador, con su [lupa](#formularios-y-textos), va encima de la tabla, con los filtros a su lado, que pasan a otra línea si no caben. Mientras llega otra búsqueda u otra página, las filas anteriores se atenúan, pero solo a partir de 300 ms: con una respuesta rápida no se nota ningún cambio.

### Navegación lateral

La barra usa un fondo propio de neutro cálido 2 (`--mf-sem-color-superficie-baja`). La diferencia con el tono del contenido delimita las dos regiones sin líneas ni bordes perimetrales. La opción activa ocupa toda la anchura de la barra, con fondo blanco, un borde de acento izquierdo de 3 px en lima 7, icono del mismo tono y texto grafito en negrita. El texto del título de la sección se alinea con el texto de las opciones. Las filas son rectas y llegan a los extremos de la barra.

Se aplica «Use fewer borders» y «Add color with accent borders» de *Refactoring UI*. El ejemplo vigente está en `/frontend/src/app/shared/common/main-layout/main-layout.scss`.

## Formularios y textos

Los campos se agrupan con el layout común `l-formulario` de `s05_layouts/_l-formulario.scss`, con 16 px de separación. El error de un campo queda visualmente más cerca de su campo que del siguiente. Al enviar se muestran todos los errores de los campos independientes y se enfoca el primero inválido. Los datos fijos se presentan como texto con su rótulo, en un `dl` con `c-dato-fijo`, y el foco inicial va al primer campo editable. El error de carga de una lista del formulario y su botón Reintentar van en `c-carga-fallida`.

**Todo campo en el que se busca lleva la lupa delante**: `<mf-lupa matIconPrefix />`, de `shared/ui/componentes/lupa/`. La tienen el autocompletado y el buscador de los listados.

**Las comillas de los textos de la aplicación son siempre las angulares («»)**, nunca las rectas ni las inglesas: «Ningún municipio coincide con «peña».».

Los títulos, botones y etiquetas se escriben sin punto final. Las frases que se leen como mensajes, incluidos los errores de campo, los textos explicativos y los avisos, llevan punto final. Se conserva la puntuación propia de preguntas y de mensajes de carga con puntos suspensivos.

## Diálogos y avisos

Los formularios pequeños se abren encima del listado en un `MatDialog` con marco común (ADR-07). En escritorio la superficie es blanca, de unos 500 px de ancho, con radio y elevación de nivel 5. El fondo se oscurece y se difumina ligeramente. Por debajo de `desktop` el diálogo ocupa toda la pantalla y las acciones quedan en su borde inferior. El contenido tiene desplazamiento propio si necesita más altura. Se deja espacio por encima de los campos outline para que la etiqueta flotante se lea completa. **Se abre sin animación** (`enterAnimationDuration: '0ms'`): Material mide la lupa de los campos mientras el diálogo crece y pondría la etiqueta encima de ella. Los formularios que van dentro del marco usan como estilo `formulario-dialogo.scss`, de `features/territorio/componentes/`, que les hace ocupar el alto del diálogo.

Las confirmaciones de borrado, bloqueo y descarte sustituyen la parte visible del formulario dentro de la misma superficie. El título indica la nueva acción, con tamaño de 20 px y peso 600. El foco programático del título anuncia la vista sin dibujar un anillo sobre él. Cada vista explica qué pasa y qué puede hacer el usuario. El pie mantiene las reglas de jerarquía de botones. El marco ofrece un enlace a dependientes cuando existe su destino y el texto de bloqueo indica el recuento.

Cuando una escritura termina correctamente, `Avisos.exito()` muestra un snackbar breve (3 segundos) abajo, centrado respecto a la zona de contenido y a toda la pantalla en móvil. Su fondo grafito (el de la cabecera), texto blanco e icono de confirmación verde comunican el éxito. El mensaje se anuncia también de forma accesible. Los estilos utilizan los tokens de éxito y el override público de `MatSnackBar`.

## Material

En `s02_vendor/material/_sistema.scss` se asignan las referencias de los tokens de Material (`--mat-sys-*`). Se aplica `mat.theme-overrides` justo detrás de `mat.theme` en `styles.scss`. Los colores primary y tertiary se sirven de la gama principal, secondary se sirve de la alternativa y error de peligroso 8. Se ajustan también radios, tipografía y niveles de elevación. La paleta requerida por `mat.theme` da paso a estos valores.

Cada personalización adicional se declara mediante el mixin público de Material en su fichero. Los campos outline usan `mat.form-field-overrides` con borde neutro cálido 5, foco y texto oscuros y el radio por defecto. El panel del autocompletado usa `mat.autocomplete-overrides` con superficie clara y elevación de nivel 3, y `mat.option-overrides` distingue selección, hover y foco. `mat.strong-focus-indicators` añade un indicador visible de foco. `s02_vendor/material/_dialogo.scss` usa `mat.dialog-overrides` para el marco, el tamaño adaptable y la elevación del diálogo, y define su fondo. `s02_vendor/material/_snackbar.scss` usa `mat.snack-bar-overrides` para el aviso de éxito, y `_tooltip.scss`, `mat.tooltip-overrides` para el emergente.

Hay una sola regla sobre una clase interna de Material, en `_form-field.scss`: un radio inapreciable en el tramo del contorno que lleva la etiqueta. Sin él, con la página escalada, como en el modo dispositivo del navegador, asoma una rayita bajo ese tramo. Ningún token lo evita.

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
