---
description: "Por qué se siguen las carpetas y estilos de DIW, el contrato de tipos, Signal Forms, un único autocompletado, los tokens, las tarjetas independientes y los formularios pequeños en diálogo"
---

# Decisiones del frontend

## ADR-01 · La estructura y los estilos son los de las páginas de DIW

**Contexto:** hay que saber dónde va cada cosa y cambiar el aspecto sin tocar cada pantalla.
**Decisión:** las carpetas de «Angular: Estructura de carpetas» y las seis de estilos de «Sistema de diseño: Estructura de carpetas», con los modificadores globales al final. Material se personaliza con `mat.theme-overrides` y los overrides públicos de cada componente, con tokens del sistema de Mestral Fusta.
**Alternativas descartadas:** modificar las clases internas de Material porque cambian entre versiones y pueden romper el estilo. Organizar las carpetas por tipo de fichero porque repartiría cada funcionalidad.
**Consecuencias:** `shared/ui` no importa de `api/`. Los valores de la paleta se definen en `_variables.scss`, los significados en `_semanticos.scss` y las personalizaciones de Material en `s02_vendor`. La única excepción a no tocar clases internas es el arreglo del contorno de los campos, para el que no hay token ([Estilos](estilos.md#material)).

## ADR-02 · Los modelos son alias de los tipos generados del contrato

**Contexto:** si los modelos se escriben a mano, dejan de coincidir con la API sin que nada avise.
**Decisión:** `npm run api:tipos` genera `esquema.d.ts` con `openapi-typescript`, y cada `.model.ts` es un alias de uno de sus tipos.
**Alternativas descartadas:** modelos escritos a mano, por lo dicho en el contexto. Generar también los servicios: no devolverían `httpResource`.
**Consecuencias:** `esquema.d.ts` se guarda en git y no se edita. `deploy` lo vuelve a generar; sin `deploy`, se hace con `npm run api:tipos`. `package.json` lleva un `overrides` mientras `openapi-typescript` no admita TypeScript 6.

## ADR-03 · Los formularios usan Signal Forms

**Contexto:** Angular tiene tres formas de hacer formularios, y mezclarlas complica cada pantalla.
**Decisión:** Signal Forms. El estado y las lecturas del frontend usan signals (`httpResource`). Es lo que recomienda Angular para proyectos nuevos desde la versión 22 y lo que haría la skill oficial de Angular del kit. Con los tipos del contrato, si cambia un campo, el formulario deja de compilar.
**Alternativas descartadas:** `ngModel`: las reglas quedan repartidas por el HTML y los nombres de los campos son textos que nadie comprueba. Formularios reactivos: usan Observables, con lo que habría dos formas de reactividad, y la estructura del `FormGroup` se escribe aparte.
**Consecuencias:** un componente que hace de campo implementa `FormValueControl`. La visibilidad de los errores depende del intento de envío y de la corrección del campo. Se gestiona desde `submission.onInvalid`, porque el estado `touched` también cambia al perder el foco y no identifica cada intento de envío.

## ADR-04 · Elegir de una lista del servidor se hace con un único autocompletado

**Contexto:** hay provincias con más de 300 municipios, y lo que se guarda tiene que ser un código que exista.
**Decisión:** `mf-autocompletado` envuelve `mat-autocomplete`, recibe una lista de `{codigo, nombre}` y devuelve el código. Filtra en el navegador, sin mayúsculas ni tildes (la ñ sí cuenta: no es una n), y da un error si el texto no es de la lista.
**Alternativas descartadas:** `mat-select`: no se puede buscar escribiendo una parte del nombre. `requireSelection` de Material: borra el texto sin explicar nada. Filtrar en el servidor: una petición por tecla para listas que caben de sobra en el navegador.
**Consecuencias:** los tres desplegables de territorios, y cualquier otro que haga falta, usan este componente sin cambiarlo.

## ADR-05 · Los tokens distinguen valores, significados y estado de cada componente

**Contexto:** el sistema de diseño necesita una identidad común, variantes reutilizables y la posibilidad de cambiar los colores del tema desde un único nivel.
**Decisión:** `--mf-sys-*` representa los valores, `--mf-sem-*` sus significados y los componentes declaran sus tokens propios y estado privado. Los botones usan un componente CSS propio con funciones e importancias. Los campos y el autocompletado utilizan Angular Material personalizado con los tokens semánticos.
**Alternativas descartadas:** generar los colores semánticos con el mismo prefijo que los valores de sistema, vincular los colores de uso directamente a la paleta y estilizar los botones con los componentes Material. La separación permite adaptar los significados y el componente propio permite expresar los nueve tipos de botón con estados y contrastes definidos por el diseño.
**Consecuencias:** los colores de uso de la aplicación dependen de los tokens semánticos, y los modificadores de `c-boton` cambian su estado privado. Los colores de Material se adaptan desde su capa de personalización. Solo existe el tema claro. Otro tema podrá asignar las referencias semánticas correspondientes.

## ADR-06 · Las páginas comparten un contenedor sobre el fondo y tarjetas independientes

**Contexto:** las páginas necesitan una jerarquía visual coherente que funcione en pantallas anchas y estrechas, con formularios, resultados y listados.
**Decisión:** el marco centra un contenedor de ancho máximo dentro de su región de contenido. Los títulos y las descripciones se sitúan sobre el fondo, y cada bloque de contenido que requiere agrupación se representa mediante su propia tarjeta. La barra lateral se distingue por su tono de fondo y la opción activa por un acento de color. Se siguen los criterios de *Refactoring UI* sobre anchura, columnas, jerarquía, estados vacíos y bordes, y las convenciones de DIW.
**Alternativas descartadas:** una superficie que envuelva toda la página, porque añade un nivel de elevación sin información; extender los formularios a todo el ancho, porque dificulta la lectura; separar la barra lateral mediante líneas, porque la diferencia de tono basta para distinguirla.
**Consecuencias:** el marco aplica `l-contenido` a cada página. Los formularios, resultados y listados siguen las reglas de composición, acciones y estados vacíos de [Estilos](estilos.md#composición-de-las-páginas).


## ADR-07 · Los formularios pequeños se abren en modal y los grandes en página

**Contexto:** los mantenimientos de territorios tienen pocos campos y se consultan desde listados. Los formularios con más contenido necesitan el espacio de una página.

**Decisión:** los formularios pequeños se abren en un `MatDialog` con marco común y un componente específico de cada formulario. Los grandes se presentan en una página. Las confirmaciones de borrado y descarte sustituyen la vista dentro del diálogo.

**Alternativas descartadas:** una página para cada formulario pequeño, porque obliga a abandonar el listado al editar. Abrir otro diálogo para confirmar, porque superpone ventanas y dificulta conservar el contexto de la edición.

**Consecuencias:** el diálogo comparte título, contenido, acciones y tratamiento adaptable. Los cambios sin guardar requieren confirmación antes de cerrar o navegar. Los formularios de página y de diálogo siguen la jerarquía de acciones del sistema de diseño.
