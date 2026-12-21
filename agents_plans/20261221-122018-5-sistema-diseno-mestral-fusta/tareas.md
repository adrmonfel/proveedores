---
description: Sistema de diseño de Mestral Fusta, marco de navegación y aplicación a la pantalla de elección de un municipio.
---

# Issue #5 · Sistema de diseño de Mestral Fusta

Crear un sistema de diseño reutilizable basado en los ejercicios de DIW y aplicarlo a la página `/territorios`, que permite probar la elección de un municipio.

## Intención

Mestral Fusta vende materiales a fábricas de muebles. La aplicación necesita una identidad visual propia y una forma de mantenerla coherente a medida que se añadan pantallas. Actualmente usa una paleta azul y componentes de Material, con tokens de sistema que incluyen tanto los valores de la paleta como sus significados. La pantalla de muestra de territorios ya funciona y permite comprobar la integración del nuevo sistema con formularios, selección encadenada, navegación, carga y errores.

El resultado debe permitir cambiar los colores de un uso desde los tokens semánticos, reutilizar los componentes y los layouts, y mantener accesible la elección de un municipio. El sistema se prepara para poder introducir otro tema mediante los tokens semánticos. En esta issue se implementa únicamente el tema claro.

## Contexto

- `agents.config.json` sitúa la wiki en `agents_wiki/` y los planes en `agents_plans/`. Los planes de la issue #4 sobre la elección de municipio están aplicados. Este plan comienza un proyecto nuevo para la issue #5.
- `docs/requisitos-no-funcionales.txt` exige Angular y Angular Material. `docs/provincias-municipios.txt` describe los territorios. La decisión vigente de elegir también la comunidad autónoma se recoge en `agents_wiki/dominio/ADR.md` y `territorios.md`.
- La arquitectura, el uso de Signal Forms y las convenciones de estilos están en `agents_wiki/front/arquitectura.md`, `estilos.md` y `ADR.md`. Las pruebas del navegador están descritas en `agents_wiki/comun/tests.md`.
- `frontend/src/styles.scss` ya reúne las seis capas de estilos en el orden de DIW. En `frontend/src/styles/s01_utilities/_variables.scss` están los valores actuales. `s03_base/_system-tokens.scss` genera tanto la paleta como los colores semánticos con `--mlt-sys-*`. La paleta actual tiene el orden oscuro-claro, de modo que hay que revisar todas las referencias al cambiar a claro-oscuro. `s02_vendor/material/_sistema.scss` traduce los tokens del proyecto a los de Angular Material.
- `frontend/src/app/shared/common/main-layout/` contiene el marco con el `router-outlet`; `shared/common/cabecera/` contiene la `mat-toolbar`. `app.routes.ts` carga el marco y sus rutas hijas de forma diferida, con la redirección de `/` a `/territorios`.
- `frontend/src/app/features/territorio/paginas/territorio-elegir/` contiene el formulario de muestra y las acciones Aceptar, Cancelar y Limpiar. `features/territorio/componentes/selector-municipio/` encadena los tres autocompletados, gestiona los errores de carga y permite reintentar. `shared/ui/componentes/autocompletado/` envuelve el campo y la lista de Material; filtra por nombre, valida la opción elegida y elige automáticamente la única opción disponible.
- La página conserva el municipio aceptado en `?municipio=...`, permite recuperar la selección aceptada al cancelar y borra todo al limpiar. Los tests del frontend y `tests/e2e/territorios/` cubren estos comportamientos. El resultado aceptado se anuncia mediante `role="status"`.

### Fuentes de los ejercicios (solo lectura)

Las rutas de esta tabla son relativas a `C:/Users/adri_/Documents/2º DAW/Interfaces/`. Durante la implementación se consultan los originales sin modificarlos.

| Fuente | Qué se toma |
|---|---|
| `13-componentes/src/styles/` | Las seis capas en el orden correcto, `_variables.scss`, `_semanticos.scss`, `_system-tokens.scss`, `_system-tokens-semanticos.scss` y los seis ficheros `g--` completos |
| `14-ejercicio4/src/styles/s05_components/_c-boton.scss` | Las variantes de función e importancia, los tokens de diseño del componente y el estado privado |
| `14-ejercicio4/src/styles/s06_layouts/_l-extremo.scss` | La distribución en dos extremos y su modificador para acciones |
| `ejercicio-banco/src/styles/s06_layouts/_l-pagina.scss` y `s01_utilities/_semanticos.scss` | La estructura de cabecera, cuerpo que crece y pie, y el nombre semántico `exito` |

El ejercicio 13 contiene once gamas. Gris tiene doce tonos y negro siete; se conservan ambos completos, al igual que las demás gamas. Solo las gamas a las que apunta un semántico deben tener nueve tonos. Los bucles de tokens y globales recorren la longitud de cada gama.

## Diseño

### 1. Capas y tokens

Orden de importación en `frontend/src/styles.scss` y ficheros `_index.scss` de cada capa:

| Carpeta | Responsabilidad |
|---|---|
| `s01_utilities` | `_variables.scss` para valores, `_semanticos.scss` para significados y defaults, funciones y mixins |
| `s02_vendor` | Personalización de Material mediante sus mixins de tema y overrides |
| `s03_base` | `_system-tokens.scss`, `_system-tokens-semanticos.scss`, reset y tipografía |
| `s04_components` | Componentes CSS `c-`, en `_c-<nombre>.scss` |
| `s05_layouts` | Layouts `l-`, en `_l-<nombre>.scss` |
| `s06_global` | Modificadores `g--` completos, al final de las capas |

Tres niveles de tokens:

- `--mf-sys-*` contiene los valores generados mediante bucles desde las variables Sass. Las gamas se ordenan del claro al oscuro. Las escalas y familias de fuentes se generan con el patrón del ejercicio 13.
- `--mf-sem-*` expresa los significados y defaults. Los valores son referencias `var(--mf-sys-…)`. `_semanticos.scss` declara `$colores-semanticos` y `$defaults`, y `_system-tokens-semanticos.scss` genera las referencias. Los colores de los componentes, layouts y personalizaciones de Material deben pasar por tokens semánticos de gama o de uso. Para superficies, texto, fondo, estados, color de marca y otros usos específicos que necesiten una referencia propia, definir los alias semánticos necesarios. Toda decisión de tema claro reside en estas referencias, incluido `color-scheme` si se necesita; los consumidores no dependen de valores cromáticos fijos de sistema. En el futuro bastará cambiar las referencias semánticas para adaptar el tema.
- Los tokens propios de los componentes tienen prefijo `--mf-`, distinguiendo sus decisiones de diseño y el estado privado (patrón `privateState` del ejercicio 4). Las variantes y los estados actualizan esas propiedades; la regla base aplica los valores mediante `var()`.

El prefijo `mf` se usa en los tokens, selectores Angular, etiquetas HTML, tests y `angular.json`. La raíz será `<mf-app>`, y los selectores existentes serán `mf-cabecera`, `mf-autocompletado` y `mf-selector-municipio`. Las páginas creadas por el router siguen la convención vigente.

### 2. Paletas, escalas y tipografía

Copiar todas las gamas del ejercicio 13, con los valores y el orden exactos. Añadir estas tres gamas de nueve tonos, enumeradas del 1 al 9. El tono de marca de la lima es el 4 y el grafito es el tono 8 de los neutros cálidos.

| Gama | Tonos 1–9 |
|---|---|
| `lima` | `#f1f5dd #e6ecc0 #dce4a4 #d1db8e #b4c56c #8e9e4d #6a782e #4c582a #303923` |
| `neutros-calidos` | `#f5f5f1 #f0f0e8 #dedfd7 #bdc0b5 #80857a #5e635a #41463e #262b24 #1d211c` |
| `verde-bosque` | `#e6f4eb #b9ddc7 #70a987 #286342 #22563a #1c4931 #153a26 #102c1c #0a1e13` |

La gama propuesta de verde bosque se construye alrededor de `#286342` (tono 4, como la lima), con luminancia decreciente. La marca de éxito tiene un contraste de aproximadamente 6,51:1 sobre el neutro cálido 1.

| Semántico | Gama |
|---|---|
| `principal` | `lima` |
| `alternativo` | `neutros-calidos` |
| `peligroso` | `rojo` del ejercicio 13 |
| `exito` | `verde-bosque` |
| `aviso` | `amarillo` del ejercicio 13 |

Escalas del ejercicio 13, con su numeración exacta.

| Escala | Valores |
|---|---|
| Espaciados (`padding`, `margin`, `gap`), desde 0 | 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px |
| Fuente, desde 1 | 10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 40, 48 px |
| Tamaños (`size`, `width`), desde 0 | 0, 1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 256 px |
| Anchos por valor | 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600 px |
| Radios, desde 1 | 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64 px |
| Grosores de borde, desde 0 | 0, 1, 2, 3, 4, 6, 8 px |
| Interlineados, desde 1 | 1, 1.15, 1.25, 1.35, 1.5, 1.6, 1.75, 2 |
| Pesos de fuente, desde 1 | 100 a 900 de 100 en 100 |
| Espaciado de letras, desde 1 | 0, 0.25, 0.5, 1, 1.5, 2, 3 px |
| Opacidades, desde 1 | 0 a 1 de 0.1 en 0.1 |
| Duraciones, desde 1 | 0, 100, 150, 200, 300, 400, 500 ms |
| Z-index, desde 1 | 0, 1, 10, 100, 500 |
| Sombras, desde 0 | Conservar los seis niveles actuales de la aplicación, que consume Material |

Las familias de fuentes del ejercicio 13 se mantienen como patrón; `sans-serif` utiliza Manrope como primera opción. `$defaults` adopta el patrón del 13 (`font: sans-serif`, `font-size: 4`, `padding: 3`, `border-width: 1`, `border-radius: 4`, `duration: 3`). Los textos generales usan 16 px (`font-size-4`), los botones 14 px (`font-size-3`), los títulos 24 px (`font-size-8`) y el radio de los botones es 6 px (`border-radius-4`).

Instalar `@fontsource/manrope` mediante `npm install` en `frontend/`; importar la fuente local en `s03_base/_typography.scss`, con los pesos que se usen. Eliminar las referencias a Google Fonts, Material Icons y el preconnect de `src/index.html`.

### 3. Botones, estados y Material

El componente CSS `c-boton` combina los modificadores de función `--funcion-normal`, `--funcion-alternativa`, `--funcion-peligrosa` y los de importancia `--importancia-primaria`, `--importancia-secundaria`, `--importancia-terciaria`, conforme al ejercicio 4. La función selecciona los tokens semánticos principal, alternativo o peligroso. La importancia determina dónde se aplica el color. Los botones se implementan con elementos nativos `button`, conservando sus tipos y eventos.

| Importancia | Fondo | Borde | Texto | Sombra y estados |
|---|---|---|---|---|
| Primaria | Tono 4 | Sin borde visible | Grafito | Sombra inferior sutil. Hover fondo tono 3. Activo vuelve al tono 4, elimina la sombra exterior y aplica sombra interior para simular que se hunde. Sin degradado |
| Secundaria | Transparente | Tono 7 | Tono 8 | Plana |
| Terciaria | Transparente | Sin borde visible | Tono 8 | Plana |

El texto grafito sobre los tonos 4 de lima, neutros cálidos y rojo tiene un contraste aproximado de 9,79:1, 7,82:1 y 6,15:1. En hover se usa el tono 3 para conservar el contraste. El texto de las secundarias y terciarias usa el tono 8. Lima 7 logra 4,43:1 como borde sobre neutro 1 y lima 8 logra 7,02:1 como texto sobre esa superficie. Verificar 4,5:1 en textos y 3:1 en bordes visibles y estados de foco de los controles, en las superficies reales y para las nueve variantes. Las primarias se reconocen por su fondo, texto y relieve; llevan un indicador de foco visible al navegar con teclado, manteniendo el estilo sin borde acordado. Prever estados deshabilitados nativos que no reaccionen a hover o pulsación.

Los autocompletados y campos continúan siendo Angular Material. Actualizar `_sistema.scss` y los overrides de `form-field` y `autocomplete` usando tokens del sistema, con una revisión por significado y valor de todas las referencias anteriores. Conservar el patrón `mat.theme` seguido de `mat.theme-overrides` y los mixins públicos de overrides; no personalizar clases internas de Material.

- El color `tertiary` de Material apunta al principal, igual que hacía `destacado`. Para los colores de texto y los estados de foco de Material, elegir tonos semánticos que cumplan contraste. El tono 4 de lima se reserva como fondo del botón primario y color de marca del logotipo. Usar superficies neutras y texto grafito; en los campos, los estados de foco y texto deben cumplir el contraste sin recurrir al lima claro. Para los errores usar peligroso oscuro (7 u 8 según contraste). La lista desplegable y la opción seleccionada deben mantener contraste y distinguir sus estados.
- Los campos de la pantalla usan `appearance="outline"`, con borde neutro cálido 5 (3,46:1 sobre neutro 1). Revisar etiquetas, placeholder, lupa, error, foco, deshabilitado y opciones del panel. Mantener el radio según la escala y el default acordado. Revisar los tokens de Material por su valor efectivo al sustituir las escalas antiguas. Conservar los niveles de sombra actuales.
- Retirar las personalizaciones de toolbar y button que queden sin uso tras sustituir sus componentes. Mantener el resto de Angular Material y las capacidades de interacción y accesibilidad del autocompletado.

### 4. Marco y composición de la página

Usar `_l-pagina.scss` como en el banco, con altura mínima de ventana, cabecera y un cuerpo que crece. Colocar en dicho cuerpo la barra lateral y una columna de contenido con el pie al fondo. La columna utiliza su propio token de ancho máximo de contenido (60rem) y la navegación su token de ancho (200px). En pantalla estrecha se recolocan con la navegación encima del contenido, sin desbordamiento horizontal.

| Área | Diseño |
|---|---|
| Cabecera | Grafito. Logotipo tipográfico `mestralfusta` en lima, en Manrope, minúsculas, con `mestral` de mayor peso que `fusta` |
| Barra lateral | Fondo neutro cálido 2, título de sección «Territorios». Cada enlace es una fila de ancho completo con icono local y texto. Una sola opción por ahora, «Elegir municipio». La opción activa lleva fondo blanco, texto grafito en negrita y una barra fina en lima 7 en el borde izquierdo |
| Contenido | Ancho máximo 60rem, superficie clara, texto general de 16 px y título de 24 px. Mantener los tres campos en un layout que se recoloca en función del espacio disponible |
| Pie | Dentro de la columna del contenido, al fondo, claro y discreto, separado por una línea. Texto pequeño en neutro 6. Contiene `mestralfusta`, «Materiales para fábricas de muebles» y «© 2026 Mestral Fusta» |

El lima de marca se concentra en la cabecera y el botón primario. El indicador activo usa lima 7; los botones normales planos conservan sus tonos oscuros acordados. La barra lateral utiliza enlaces mediante `RouterLink`, `RouterLinkActive` y `ariaCurrentWhenActive="page"`. El enlace sigue activo con `?municipio=...` (coincidencia exacta del path e ignorando los parámetros). Al pulsarlo estando en la página, conserva los parámetros y el municipio aceptado.

Incorporar `_l-extremo.scss` del ejercicio 4 con sus tokens, áreas izquierda/derecha y modificador de acciones, haciendo que las áreas puedan pasar a otra línea si no caben. Usar este layout para las acciones del formulario. Si se mantiene `l-acciones` como layout de agrupación de botones, renombrar su fichero a `_l-acciones.scss`.

### 5. Pantalla de elección de municipio

Mantener el título actual «Elegir un municipio». El componente que agrupa los tres campos incluye entre el título y los campos el enunciado:

> Busca por nombre y elige de la lista la comunidad autónoma, la provincia y el municipio, en ese orden. La provincia y el municipio se activan al elegir el campo anterior. Si solo hay una opción, se selecciona automáticamente.

Asociar este texto mediante `aria-describedby` al grupo de los tres campos, con una identificación accesible del grupo y un identificador de descripción único por instancia. Conservar las etiquetas de Material. La etiqueta permanece en su posición normal dentro de un campo vacío y se eleva al enfocarlo, mostrando entonces el texto de ejemplo en el campo. Los ejemplos se pasan al autocompletado reutilizable mediante un input opcional de placeholder y se ajustan a los nombres de las listas: `Ej. Comunitat Valenciana`, `Ej. Valencia/València`, `Ej. València`. No constituyen valores del formulario.

Incluir una lupa decorativa local como prefijo de cada campo (`matIconPrefix`, con la directiva de Material correspondiente). La lupa no es un botón, no recibe foco, se oculta del árbol de accesibilidad y tiene el color semántico apropiado. Los iconos del marco también son locales, con etiquetas visibles en los enlaces. Quitar las tres pistas «Escribe para buscar». Mantener el espacio reservado bajo cada campo para evitar saltos de altura. En ese espacio solo se muestra «Cargando…» mientras carga o el error de validación cuando corresponde. Se conservan el mensaje de error de carga con `role="alert"`, el resultado aceptado con `role="status"` y los comportamientos existentes de carga, error y reintento.

Distribución y variantes de los botones:

| Botón | Función | Importancia | Posición |
|---|---|---|---|
| Limpiar | Peligrosa | Terciaria | Izquierda |
| Cancelar | Normal | Secundaria | Derecha, antes de Aceptar |
| Aceptar | Normal | Primaria | Derecha, al final |
| Reintentar | Normal | Secundaria | Junto al error de carga, en su área correspondiente |

El error de carga usa el semántico peligroso en tono oscuro y con contraste suficiente. La distribución, las lupas y el texto introductorio deben conservar el comportamiento de Signal Forms, la validación del primer campo ausente, el filtrado por nombre, la selección automática, la gestión de foco, las peticiones dependientes y el estado persistido en la URL.

## Tareas

- [✅] **Migrar el sistema de tokens y el prefijo.** En `frontend/src/styles/s01_utilities/` adoptar las paletas, escalas y fuentes del ejercicio 13 con las adiciones y defaults del diseño. Conservar las longitudes reales de gris y negro y las seis sombras actuales. Crear los dos generadores de `s03_base/` y sus forwards. Migrar todas las referencias del frontend y tests a `mf`, desde `angular.json` y `src/index.html` hasta los selectores, las plantillas y los estilos. Revisar cada índice de tono (cambia su orden) y escala (cambian valores y numeración), ajustar los consumidores a los valores correspondientes y pasar los colores de uso por semánticos. La CSS compilada contiene los tres niveles definidos, con `--mf-sys-*` para valores y `--mf-sem-*` para significados, y ninguna referencia activa al prefijo antiguo.
- [✅] **Instalar la tipografía y adaptar Material.** Instalar `@fontsource/manrope` con npm y actualizar el lockfile. Importar únicamente los pesos necesarios desde `_typography.scss`; eliminar las cargas de Google y fijar texto general y títulos con los tokens del diseño. En `s02_vendor/material/` mapear los `--mat-sys-*`, incluido `tertiary` al principal, las fuentes, radios y elevaciones, y los overrides de form-field/autocomplete. Probar los colores de fondo, etiquetas, iconos, panel y opciones de Material con el nuevo tema. Conservar los presupuestos de compilación de Angular.
- [✅] **Completar los modificadores globales y los layouts.** Adaptar íntegramente `_g--color.scss` (texto, fondo y borde para paleta y semánticos), `_g--text.scss` (fuente, tamaño, peso, interlineado y espaciado de letras), `_g--margin.scss` y `_g--padding.scss` (completo, horizontal, vertical y lados), `_g--width.scss` (ancho/mínimo/máximo por valor), `_g--overflow.scss` (`g--overflow-auto`) y su índice desde el 13. Mantener `!important` y la última capa. Crear `_l-pagina.scss` y `_l-extremo.scss` con las estructuras y comportamiento descritos. Adaptar el layout de contenido y los layouts existentes al nombre de fichero acordado y a los nuevos tokens.
- [✅] **Implementar `c-boton`.** Crear `_c-boton.scss` en `s04_components` y exportarlo. Implementar los tokens públicos y el estado privado con las tres funciones, las tres importancias y sus interacciones según el diseño. Probar las nueve combinaciones, foco de teclado, hover, activo y deshabilitado en una prueba de estilos o vista temporal fuera del código entregado. Los botones conservan el radio de 6 px, el texto de 14 px y los contrastes acordados.
- [✅] **Construir el marco y la navegación.** Adaptar `shared/common/cabecera/` y `main-layout/` con la cabecera, lateral y pie del diseño. Usar los layouts y tokens propios, mantener la carga diferida y las rutas vigentes. Añadir el enlace a `/territorios`, su icono local, el estado activo con `aria-current="page"` también cuando existe un municipio en la URL y la preservación de parámetros. Ajustar los tests de `app`, `cabecera` y `main-layout` al logotipo, las regiones semánticas y la navegación. Verificar que tanto la vista ancha como la estrecha cumplen la distribución y que el pie queda al fondo.
- [✅] **Aplicar el diseño a la selección de municipio y adaptar sus tests.** Modificar `territorio-elegir.html`, `selector-municipio.html`, `selector-municipio.scss` y el autocompletado reutilizable con el enunciado, su asociación al grupo, los placeholders, lupas de prefijo y los estados de carga y error descritos. Sustituir `matButton` por `c-boton`, quitar sus imports y los overrides de `button` y `toolbar` ya innecesarios. Revisar que los tipos `submit` y `button`, los callbacks y los `role` de mensajes se conservan. Ajustar `autocompletado.spec.ts` (pistas, ejemplo, carga, error y semántica), `selector-municipio.spec.ts` (grupo y ausencia de pistas normales) y `territorio-elegir.spec.ts` (botón nativo en lugar de `MatButtonHarness`), conservando el resto de las aserciones y su sincronización con peticiones pendientes. Adaptar los e2e que dependan del aspecto anterior sin perder sus comprobaciones funcionales.
- [✅] **Verificar el resultado integrado.** Desde `frontend/`, ejecutar `npx ng build` y `npx ng test --watch=false`. Arrancar con `./devops-desktop.sh deploy` según `AGENTS.md` y, desde `tests/`, ejecutar `npm run test:api` y `npm run test:e2e`. Recorrer `/territorios` y el inicio en el navegador (usar `playwright-cli` según la wiki si se modifican pruebas e2e). Comprobar navegación y foco por teclado, selección, filtros, selección automática, carga, fallo y reintento, Aceptar/Cancelar/Limpiar y restauración por URL. Comprobar diseño de escritorio y móvil, logotipo, pie al fondo, orden de acciones, ausencia de saltos por las pistas y ejemplos visibles al entrar en un campo; comprobar regiones, grupo descrito y enlace activo con y sin parámetros. Medir los contrastes de texto (4,5:1), bordes de controles y foco (3:1), junto con los estados de botones y Material. Confirmar que no hay peticiones de fuentes o iconos a Google, que las paletas y globales compilados respetan las longitudes de sus gamas, que los semánticos apuntan a tokens de sistema y que los colores de los consumidores se pueden cambiar modificando únicamente esas referencias. Comprobar que no quedan referencias activas `mlt` y que se mantienen los presupuestos de `angular.json`.
- [✅] **Actualizar la wiki** siguiendo `k-wiki` y la sección Documentación de este plan, después de comprobar el código resultante.

## Decisiones

- El sistema toma las convenciones de DIW de los tres ejercicios, con el orden del 13 y tres niveles diferenciados de tokens. Los componentes y Material consumen colores semánticos para poder cambiar el tema de forma centralizada. Candidata a ADR en `agents_wiki/front/ADR.md`.
- El gris conserva doce tonos y el negro siete. Todas las gamas apuntadas por un semántico tienen nueve y los generadores recorren la longitud real de cada gama. La lima y los neutros cálidos son las gamas de marca; el verde bosque se construye con el tono 4 indicado.
- Manrope se empaqueta localmente. Los tamaños, radios y demás escalas siguen los valores acordados del ejercicio 13; se conservan las sombras existentes para Material.
- El aspecto de los botones se controla mediante función e importancia, con estados privados. El contraste e interacción justifican los diferentes tonos para fondo, borde y texto. Los componentes de selección de Material se mantienen, personalizados mediante los overrides públicos. Candidata a ADR en `agents_wiki/front/ADR.md`.
- La primaria carece de borde visible, utiliza sombra inferior y cambia a tono 3 en hover. En activo retorna a tono 4 con sombra interior. Las secundarias y terciarias son planas y usan los tonos oscuros especificados.
- La cabecera grafito con logotipo lima y las demás áreas claras definen la identidad del marco. El lateral es navegación semántica con opción activa identificada y preserva el municipio al pulsar el enlace actual. Limpiar sigue siendo quien elimina la selección.
- Los campos outline conservan el comportamiento normal de etiqueta flotante y un espacio reservado para carga y error. El texto de ejemplo aparece al enfocar, con una lupa de prefijo. Un solo enunciado asociado al grupo explica la selección encadenada y automática en sustitución de las pistas repetidas.
- Las acciones quedan en los dos extremos del formulario con Limpiar a la izquierda, Cancelar y Aceptar a la derecha y Aceptar al final.

## Documentación

Al implementar, actualizar estas páginas en función del resultado real del código.

- `agents_wiki/front/estilos.md` — Reescribir la organización de las seis capas, los tres niveles de tokens, las nuevas escalas y dirección de las gamas, la forma de aplicar significados y defaults, la fuente local, añadir componentes y layouts, las variantes de `c-boton`, los `g--` y los overrides de Material. Explicar cómo cambiar las referencias semánticas para otro tema, manteniendo documentado el tema claro implementado.
- `agents_wiki/front/arquitectura.md` — Actualizar el prefijo Angular, el marco de las páginas, la navegación activa que conserva parámetros, los ejemplos de formulario con botones propios, el input de ejemplo del autocompletado, la explicación accesible del grupo y los estados de carga y error.
- `agents_wiki/front/ADR.md` — Actualizar el ADR-01 y las referencias al selector del ADR-04. Añadir la decisión del sistema de tokens y de los botones propios, según el texto propuesto a continuación, adaptándolo si es necesario al código finalmente aplicado.
- `agents_wiki/comun/tests.md` — Revisar las instrucciones de pruebas e2e sobre las etiquetas de Material y las acciones del formulario si cambia cómo se interactúa con ellas.
- `agents_wiki/index.md` — Actualizar las descripciones y el resumen del frontend que resulten afectados.

Texto propuesto para el ADR-01, manteniendo su número y las convenciones de carpetas:

### ADR-01 · La estructura y los estilos son los de las páginas de DIW

**Contexto:** hay que saber dónde va cada cosa y cambiar el aspecto sin tocar cada pantalla.

**Decisión:** las carpetas de «Angular: Estructura de carpetas» y las seis de estilos de «Sistema de diseño: Estructura de carpetas», con los modificadores globales al final. Material se personaliza con `mat.theme-overrides` y los overrides públicos de cada componente, con tokens del sistema de Mestral Fusta.

**Alternativas descartadas:** modificar las clases internas de Material porque cambian entre versiones y pueden romper el estilo. Organizar las carpetas por tipo de fichero porque repartiría cada funcionalidad.

**Consecuencias:** `shared/ui` no importa de `api/`. Los valores de la paleta se definen en `_variables.scss`, los significados en `_semanticos.scss` y las personalizaciones de Material en `s02_vendor`.

Texto propuesto para el siguiente ADR libre:

### ADR-05 · Los tokens distinguen valores, significados y estado de cada componente

**Contexto:** el sistema de diseño necesita una identidad común, variantes reutilizables y la posibilidad de cambiar los colores del tema desde un único nivel.

**Decisión:** `--mf-sys-*` representa los valores, `--mf-sem-*` sus significados y los componentes declaran sus tokens propios y estado privado. Los botones usan un componente CSS propio con funciones e importancias. Los campos y el autocompletado utilizan Angular Material personalizado con los tokens semánticos.

**Alternativas descartadas:** generar los colores semánticos con el mismo prefijo que los valores de sistema, vincular los colores de uso directamente a la paleta y estilizar los botones con los componentes Material. La separación permite adaptar los significados y el componente propio permite expresar los nueve tipos de botón con estados y contrastes definidos por el diseño.

**Consecuencias:** los colores de uso de la aplicación dependen de los tokens semánticos, y los modificadores de `c-boton` cambian su estado privado. Los colores de Material se adaptan desde su capa de personalización. Solo existe el tema claro; otro tema podrá asignar las referencias semánticas correspondientes.

## Descartado

- Colocar `s04_global` por delante de componentes y layouts, como en los ejercicios 14 y banco. Se sigue el orden del 13, con los modificadores `g--` al final.
- Mantener los significados con el prefijo de sistema `--mlt-sys-*` y las referencias al prefijo antiguo.
- Reducir o ampliar las gamas gris y negro a nueve tonos. Sus valores originales se conservan.
- Usar blanco como texto de las primarias. Sobre el lima de marca tiene contraste insuficiente. Oscurecer el fondo primario a tono 5 en hover también incumple el contraste en alternativa y peligrosa.
- Añadir borde visible a la primaria, usar botones en píldora, degradados y sombras en secundarias o terciarias. Se usa el diseño de botones decidido.
- Cargar fuentes o iconos desde Google. Los recursos son locales al proyecto.
- Conservar la `mat-toolbar` como cabecera o representar la navegación mediante botones. El marco tiene cabecera propia y enlaces.
- Poner la cabecera y el pie en grafito, emplear fondo lima para la opción activa, hacer la etiqueta siempre flotante, colocar la lupa como sufijo o hacer dinámico el espacio inferior de los campos. Se eligen las alternativas descritas en el diseño.
- Repetir «Escribe para buscar» debajo de cada uno de los campos. Se utiliza un único enunciado, ejemplos dentro de los campos al enfocarlos e iconos de lupa.

## Fuera de alcance

- Los listados de comunidades autónomas, provincias y municipios y sus operaciones CRUD.
- La implementación del modo oscuro.
- El isotipo del logotipo.
- Un componente reutilizable de mensajes de estado.
- Cualquier funcionalidad o diseño de tienda online.
