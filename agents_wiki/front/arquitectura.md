---
description: "Cómo está hecho el frontend: carpetas, marco común, rutas, peticiones, tipos del contrato, listados con filtros, búsqueda y páginas, diálogos, Signal Forms, selección de municipio y pruebas"
---

# Arquitectura del frontend

## Carpetas

Dentro de `/frontend/src/app/`, con la estructura de [la página de DIW](https://logongas.es/doku.php?id=clase:daw:diw:angular-estructura-carpetas) (ADR-01 de [ADR.md](ADR.md)):

| Carpeta | Qué tiene |
|---|---|
| `api/` | Los servicios que llaman al backend y sus modelos: una carpeta por controller. En `views/`, los modelos que son de varios |
| `shared/ui/` | Componentes y servicios visuales que desconocen el negocio |
| `shared/common/` | Lo propio de esta aplicación que no es una funcionalidad, como el marco común de las páginas |
| `features/<funcionalidad>/` | Una funcionalidad, en singular. En `paginas/`, las páginas y sus rutas; en `componentes/`, los componentes de negocio |

- **`shared/ui/` no importa nada de `api/` ni de `features/`.** Por eso `mf-autocompletado` declara su propio tipo, `Opcion`.
- **`api/` no importa nada de las otras carpetas.**
- **Una funcionalidad puede usar los `componentes/` de otra, pero no sus `paginas/`.** `mf-selector-municipio` se queda en `features/territorio/` aunque lo usen otras.
- `core/` no existe. Se crea cuando haya algo que poner dentro.
- El prefijo de los selectores es `mf`, incluida la raíz `<mf-app>`. Una página creada por el router carece de selector.
- El idioma (`es-ES`) y la moneda (el euro) están puestos en `app.config.ts`: los pipes `date` y `currency` no necesitan que se les diga.

Los estilos están en [Estilos](estilos.md).

## Rutas

`app.routes.ts` tiene una sola ruta, la del marco (`MainLayout`), y cada funcionalidad es hija suya.

Para añadir una:

1. Crear `features/<funcionalidad>/paginas/<funcionalidad>.routes.ts`, con un `loadComponent` y un `title` («… - Mestral Fusta») por página.
2. Añadirla en `app.routes.ts` como hija del marco, con `loadChildren`.

**Todo se carga así, en diferido.** Si no, el paquete inicial supera el aviso de 500 kB de `angular.json`. Ese límite no se sube: si sale el aviso, se busca qué se está cargando de más.

No hay ruta `**`: una dirección que no existe no enseña ninguna página.

### Marco de las páginas

El marco vive en `shared/common/main-layout/`. Usa `l-pagina` para ocupar al menos la altura de la ventana, con la cabecera (`mf-cabecera`), el cuerpo que contiene la navegación lateral y `main`, y el pie a todo el ancho, debajo también de la navegación. La navegación mide 200 px en escritorio y pasa encima del contenido por debajo del punto de ruptura `desktop` (768 px). El cuerpo crece y deja el pie al fondo. En el pie, los dos extremos se alinean por su línea base y se distribuyen en varias líneas si falta espacio.

**Todas las páginas reciben el contenedor `l-contenido` de `MainLayout`**, que envuelve el `router-outlet` dentro de `main`. Tiene un ancho máximo de 1120 px y se centra en esa región, con el contenido alineado a la izquierda. Cada página coloca directamente su cabecera sobre el fondo, seguida de las tarjetas correspondientes (ADR-06). Las reglas de composición, navegación y listados están en [Estilos](estilos.md#composición-de-las-páginas).

Para los enlaces del marco se usan `RouterLink` y `RouterLinkActive`, con `ariaCurrentWhenActive="page"` y coincidencia exacta del path. Se ignoran parámetros de búsqueda, parámetros matriciales y fragmento al marcar el enlace activo. La página inicial redirige a `/territorios/comunidades` y la selección de municipio está en `/territorios`. `MainLayout` conserva solo el parámetro `municipio` al volver a pulsar «Elegir municipio» desde esa misma página. Los enlaces entre páginas llevan los parámetros propios de su destino.

Al cambiar de página, si el foco se ha perdido con el elemento que lo tenía, como un enlace del contenido, `MainLayout` lo lleva a `main`. No lo hace en la primera página ni cuando el foco sigue en su sitio, como en un enlace de la navegación.

## Tipos del contrato

Los modelos no se escriben a mano (ADR-02). `npm run api:tipos` genera `api/esquema.d.ts` a partir del [contrato](../comun/api.md), y cada `.model.ts` es un alias de uno de sus tipos.

- `esquema.d.ts` está en git y no se edita. `deploy` lo vuelve a generar; si sale cambiado, se commitea con el contrato.
- El `overrides` de `package.json` está porque `openapi-typescript` pide TypeScript 5. Se quita cuando admita el 6. No se instala con `--legacy-peer-deps`, que taparía otros conflictos.

## Peticiones

Para las lecturas, un servicio de `api/` devuelve un `httpResource`, con la URL montada con `apiUrl()`. `MunicipioApi` es el ejemplo de una petición que depende de un dato: lo recibe como signal y, si está vacío, no pide nada. Una lista que solo hace falta a veces recibe un signal booleano, como `getComunidades(hacenFalta)`. Para las mutaciones, el servicio usa `HttpClient` y devuelve el Observable correspondiente. El formulario puede esperar su resultado con `firstValueFrom`, como hacen los formularios de territorios.

- **El valor se lee con `hasValue()` delante, en un `computed`**: si la petición ha fallado, leer `value()` lanza una excepción.
- **No se usa `defaultValue`**: `hasValue()` sería cierto antes de que llegaran los datos, y no se distinguiría una lista vacía de una que aún no ha llegado.
- **El signal que recibe el servicio es un `computed` con solo ese dato**, no el objeto entero del formulario. Con el objeto, elegir un municipio volvería a pedir la lista y vaciaría el campo un momento.

### Cuando falla

`mensajesError(recurso.error())` da los textos para el usuario:

| Qué ha pasado | Texto |
|---|---|
| Un `ProblemDetail` | Sus `errors` o, si no tiene, su `detail` |
| No hay conexión, o un 5xx sin JSON, que es el del proxy cuando el backend está parado | «No se ha podido conectar con el servidor» |
| Cualquier otra cosa | «Ha ocurrido un error inesperado» |

«Reintentar» llama a `reload()`. Mientras se repite la petición, `error()` conserva el error anterior: para quitar el mensaje hay que mirar también `isLoading()`.

`problemaConflicto(error)` de `api/api.ts` reconoce el 409 estructurado (ver [API](../comun/api.md#el-mensaje-del-409)). Los formularios de mantenimiento lo utilizan para identificar un campo duplicado o descubrir dependientes. Los demás errores de escritura se presentan mediante `mensajesError(error)`.

## Listados

La página de un listado coloca su cabecera con título y botón de alta sobre el fondo. `mf-tarjeta-tabla`, componente de `shared/ui/componentes/tarjeta-tabla/`, aplica `c-panel` y recibe su tabla mediante un `ng-template` con contenido semántico (`table`, `thead`, encabezados y celdas). La página conserva su estado de consulta, búsqueda, filtros y operaciones. La tarjeta presenta carga, errores, reintento y estado vacío a partir de los datos que le entrega la página.

- La clase `c-tabla` define los estilos de tabla. Un botón de nombre `c-tabla__accion` abre la edición con teclado y la fila interactiva `c-tabla__fila--interactiva` permite seleccionarla mediante clic. El disparador recibe el foco antes de abrir el diálogo para restaurarlo al cerrar. Los botones y enlaces dentro de la fila detienen la propagación del clic y gestionan su propia acción. Si la fila desaparece al guardar, trasladar o borrar, el foco pasa al botón de alta, como en `TerritorioProvincias`.
- Cuando hace falta buscador, la tarjeta recibe `busqueda` y `etiquetaBusqueda` y emite `busquedaChange`. El padre aplica ese valor a la consulta. También puede proporcionar `filtros` con identificador y etiqueta y recibe `quitarFiltro` para retirar uno.
- `paginacion` admite número de página, tamaño, total y cantidad real de elementos de la página. `paginaChange` emite el número solicitado. La tarjeta presenta el intervalo con separadores españoles y deshabilita los controles cuando alcanza los extremos o durante carga o error. Si el botón pulsado queda deshabilitado, el foco pasa al otro.
- `cargando` es para cuando aún no hay nada que enseñar, y `actualizando`, para cuando se siguen viendo las filas anteriores mientras llegan las nuevas. Entonces la paginación no responde, pero tampoco se deshabilita, para que el botón pulsado conserve el foco.
- Un recuento con listado de destino es un `mf-enlace-recuento`, de `features/territorio/componentes/`, que pone el filtro en `queryParams`. Su `aria-label` dice adónde lleva («3 provincias de Comunitat Valenciana»), porque la cifra sola no lo explica. Un recuento sin destino es solo un número. Su aspecto está en [Estilos](estilos.md#listados).
- Al terminar el formulario, el resultado del diálogo hace que la página llame a `reload()`. Durante la recarga conserva las filas disponibles y las sigue identificando por su código, para mantener el contexto y el foco de sus acciones.

### Filtros en la URL

El filtro de un listado se guarda en la URL, no en el componente. Así se puede enlazar y se conserva al recargar, al guardar y al ir atrás o adelante. El ejemplo más sencillo es `TerritorioProvincias`, con `?comunidad=<código>`; `TerritorioMunicipios` admite `comunidad` y `provincia` a la vez:

- El código sale de `queryParamMap` en un `computed`, que es el signal que recibe el servicio. Al cambiar de filtro cambia la petición, el recurso pierde su valor y se ve la carga, nunca las filas del filtro anterior.
- La etiqueta del filtro es el nombre natural. Sale de la lista completa de comunidades o de provincias, que solo se pide si hay filtro, para tenerlo también cuando el listado está vacío. El código se enseña solo si no se puede saber el nombre.
- La ✕ navega a la misma ruta sin su parámetro. Como desaparece con el filtro, antes se lleva el foco al botón de alta.

### Buscar y paginar en el servidor

`TerritorioMunicipios` guarda también en la URL la búsqueda y la página: `?busqueda=peña&provincia=46&pagina=2`. Buscar y paginar los hace [el backend](../back/arquitectura.md#buscar-y-paginar); el navegador nunca tiene la lista entera.

- **Se busca 300 ms después de la última tecla**, para no hacer una petición por letra. Lo escrito que aún no está en la URL se guarda aparte, en `sinAplicar`. Vaciar el buscador se aplica al momento.
- **Quitar un filtro o cambiar de página añade una entrada al historial; buscar sustituye la que hay.** Si no, ir atrás recorrería lo escrito trozo a trozo.
- Cambiar la búsqueda o un filtro vuelve a la primera página, y cada uno conserva los demás.
- **Si se navega desde fuera de la página, como al ir atrás, manda la URL** y se olvida lo que se estaba escribiendo. La página reconoce sus propias navegaciones por el `info` que les pone.
- Al buscar o cambiar de página se siguen viendo las filas anteriores (`actualizando`), para que no parpadee. Al cambiar de filtro se ve la carga, porque esas filas serían de otro territorio.
- **Una página que no existe se corrige en la URL**, sin añadir al historial: una mal escrita pasa a la primera y una posterior a la última, a la última. Así, al borrar el único municipio de la última página se ve la anterior.
- No hace falta descartar a mano las respuestas atrasadas: al cambiar la URL, `httpResource` cancela la petición anterior.

## Formularios

Todos usan Signal Forms (ADR-03). El componente crea el formulario con `form()`, lo enlaza con `<form [formRoot]>` y cada campo con `[formField]`. Un componente que hace de campo implementa `FormValueControl`.

**Los errores de validación solo se muestran al intentar enviar el formulario.** El usuario ve los errores de todos los campos independientes inválidos y el foco va al primero. En el selector de municipio se muestra el error del primer campo habilitado e inválido, porque los campos dependen unos de otros. En cuanto se corrige un campo, desaparece su error. El estado de visibilidad se mantiene separado de `touched`, que representa la interacción con el campo y puede seguir activo entre envíos.

Se utiliza `submission.onInvalid` para decidir qué error enseñar en cada intento. Los campos conservan sus validadores y el estado de validez aun cuando sus mensajes estén ocultos. Al reiniciar el formulario se limpia también la visibilidad de los errores. Los errores de carga del servidor siguen anunciándose al ocurrir.

### Formularios pequeños en diálogo

Los formularios pequeños se abren en `MatDialog` y los grandes ocupan una página (ADR-07). Cada formulario de negocio es un componente independiente. `FormularioComunidad`, `FormularioProvincia` y `FormularioMunicipio`, en `features/territorio/componentes/`, muestran el código editable en alta y como dato fijo al editar, el nombre natural y sus validaciones. Los dos últimos añaden el [territorio al que pertenecen](#elegir-el-territorio-padre). Se abren desde la página con las `OPCIONES_DIALOGO_FORMULARIO` de `shared/ui/componentes/marco-dialogo/` y los datos de la entidad en `MAT_DIALOG_DATA`.

El marco común `mf-marco-dialogo` recibe el título, el modo, el nombre de la entidad, los datos iniciales y los actuales, y las posibles dependencias. El formulario va en el contenido proyectado. El marco compara los valores escalares del formulario para detectar modificaciones y conserva montados los campos mientras muestra sus vistas de confirmación.

- Guardar emite la acción que recibe el formulario, que llama a `submit(campos)` y usa `submission.action` para la petición válida. `submission.onInvalid` muestra todos los errores locales y enfoca el primer campo inválido. Para un campo Material se utiliza `ErrorStateMatcher` con el mensaje visible decidido por ese intento.
- La acción de envío puede devolver un error de Signal Forms con `fieldTree`, `kind` y `message`. Un 409 de unicidad se asocia de esa forma al campo indicado por el servidor, y Signal Forms lo retira al cambiar su valor. La excepción es el nombre de [un municipio](#el-código-de-un-municipio). El resto de fallos se muestra con `mensajesError()` en el marco del diálogo, también en la confirmación de borrado.
- `MarcoDialogo.ejecutar()` mantiene el estado pendiente mientras espera guardar o borrar, deshabilita las acciones y libera el estado al terminar. El formulario decide cómo presentar los errores y cierra con `cerrar(resultado)` tras el éxito.
- Cancelar, Esc y el fondo siguen la misma lógica de cierre. Si hay modificaciones se muestra la vista «Tienes cambios sin guardar». «Seguir editando» recupera los valores. El CDK envía Esc a la superposición superior, de modo que el autocompletado abierto recibe primero esa tecla.
- Borrar muestra la confirmación en el diálogo, y el botón Borrar de esa vista emite la baja. Con dependientes conocidos se muestra el bloqueo directamente. Si el servidor devuelve un 409 de dependencias, el formulario actualiza esos datos y llama a `mostrarBloqueo()`. El bloqueo dice cuántos dependientes impiden el borrado y tiene el botón Volver.
- Si los dependientes tienen listado, `BloqueoBorrado.destino` añade un enlace a él, como en `FormularioComunidad` y `FormularioProvincia`. Con cambios sin guardar, el marco pide confirmar el descarte y navega solo al confirmarlo; «Seguir editando» olvida el destino. Con Ctrl u otro modificador el navegador abre el enlace aparte y el diálogo sigue igual.
- El título accesible cambia con la vista y recibe el foco al pasar a una confirmación o volver a editar. La configuración de Material restaura el foco al cerrar y mantiene la navegación de teclado dentro del diálogo.

El formulario comunica un resultado `guardado` o `borrado` a quien lo abrió. La página recarga el recurso y el formulario utiliza el servicio `Avisos.exito()` después de cerrar para mostrar un snackbar con el mensaje de resultado. El aspecto del diálogo y el aviso está en [Estilos](estilos.md#diálogos-y-avisos).

#### Elegir el territorio padre

`FormularioProvincia` elige la comunidad con [`mf-autocompletado`](#elegir-de-otra-lista-mf-autocompletado) y la lista completa de `getComunidades()`, y `FormularioMunicipio`, la provincia con la de `getProvinciasConRecuento()`, que trae también su comunidad. Si la carga falla, el error y «Reintentar» salen junto al campo sin perder lo escrito.

El autocompletado obliga a ajustar los datos con los que el marco detecta cambios, `estadoInicial` y `estadoActual`:

- Con un texto que no es de la lista el valor es `''`, igual que en un alta sin tocar. Se distingue por el error `noEstaEnLaLista` del campo, que se añade como un dato más: ese texto cuenta como un cambio.
- Si la lista tiene una sola opción, el campo la elige solo. En el alta, esa opción forma parte del estado inicial: no es un cambio del usuario.

#### El código de un municipio

`FormularioMunicipio` separa el código en la provincia y un sufijo de tres cifras, que es lo único que se escribe. El prefijo se ve fijo delante del campo y va también en su nombre accesible («Código, empieza por 46»), porque Material no lo lee.

- Mientras el municipio conserva su provincia, el código es un dato fijo y no se envía. Al elegir otra, el sufijo se vacía y es obligatorio; al volver a la suya, recupera el que tenía, y el formulario deja de contar como modificado.
- La comunidad se enseña como dato fijo y sale de la provincia elegida.
- **El 409 de nombre repetido no se devuelve como error del envío**, como en los otros formularios, sino que se recuerda junto con su provincia en `nombreRepetido` y lo comprueba un `validate`. El nombre solo es único en su provincia: un error del envío seguiría puesto al elegir otra e impediría guardar. El de código sí se devuelve, sobre el sufijo.

### Elegir un municipio: `mf-selector-municipio`

Son los tres desplegables encadenados: comunidad autónoma, provincia y municipio ([cómo se elige](../dominio/territorios.md#cómo-se-elige-un-municipio)). Para el formulario es un solo campo, y su valor es **solo el código del municipio**. Hace él las peticiones y enseña sus errores, con «Reintentar», que repite todas las que han fallado sin perder lo elegido. La explicación común de la búsqueda y la selección encadenada está asociada con `aria-describedby` a la región `role="group"` llamada «Selección de municipio». La página puede proporcionar el identificador de su descripción mediante `descripcionId`; el selector genera su propia descripción cuando se usa sin ese dato. Los errores de carga se anuncian mediante `role="alert"`.

```ts
private readonly datos = signal({ municipio: '' });
protected readonly campos = form(this.datos, (ruta) => required(ruta.municipio), {
  submission: {
    action: () => this.guardar(),
    onInvalid: () => this.selector()?.mostrarErrores(),
  },
});
private readonly selector = viewChild(SelectorMunicipio);
```

```html
<form class="c-panel g--max-width-500" [formRoot]="campos">
  <mf-selector-municipio [formField]="campos.municipio" />
  <div class="l-extremo l-extremo--acciones g--margin-top-4">
    <div class="l-extremo__derecha l-acciones">
      <button class="c-boton c-boton--funcion-normal c-boton--importancia-terciaria" type="button" (click)="cancelar()">Cancelar</button>
      <button class="c-boton c-boton--funcion-normal c-boton--importancia-primaria" type="submit">Aceptar</button>
    </div>
  </div>
</form>
```

- **El `required` lo pone el formulario.** Sin él, se enviaría sin municipio. No hace falta darle un mensaje: los errores los escribe el componente.
- **Después de enviar bien, y si la página sigue abierta, `campos.municipio().reset()`.** El valor aceptado pasa a ser el valor de partida del formulario.
- **Para volver a un valor anterior o vaciarlo, `campos.municipio().reset(valor)`**, no `set`. Con la provincia elegida y sin municipio, el valor ya es `''`: poner otra vez `''` no cambiaría nada.
- **El municipio elegido** lo da `elegido()`, con `viewChild(SelectorMunicipio)`. Es un `MunicipioElegido`: `{codigo, nombre, provincia, comunidad}`, con los nombres naturales que proporciona el backend. Sale de las listas ya cargadas, sin peticiones nuevas. Es `undefined` hasta que se saben el municipio y su provincia, y `comunidad` es `undefined` si ha fallado su lista.
- **Un código que no existe se quita solo**: el servidor responde 400 o 404, el valor pasa a `''` y los tres campos quedan vacíos, sin error ni «Reintentar».
- **Cada envío inválido llama a `mostrarErrores()`** mediante `onInvalid`. El selector guarda el primer campo habilitado e inválido en `campoConError` y pasa `mostrarError` explícitamente a los autocompletados. Limpia esa referencia al corregir o desactivar el campo, al vaciar los campos dependientes y al reiniciar el selector. Así ningún campo empieza a mostrar su error por el mero hecho de activarse o perder el foco.
- `campos.municipio().focusBoundControl()` lleva el foco al primero de los tres que falta, y al recibirlo se abre su lista.

`TerritorioElegir` (en `features/territorio/paginas/territorio-elegir/`) es un ejemplo completo, con aceptar, cancelar y limpiar. Para limpiar hace falta quitar el municipio de la URL y también `campos.municipio().reset('')`: si la URL no tenía municipio, no cambia y los campos no se vaciarían. El resultado aceptado permanece en una tarjeta independiente con `role="status"`, que presenta el nombre del municipio y debajo la provincia y la comunidad, separadas por «·», y contiene un estado vacío cuando no hay un municipio aceptado. Las acciones siguen las [reglas de botones](estilos.md#botones) y solo Aceptar tiene `type="submit"`.

Si hay que cambiar el componente:

- **La comunidad de un valor puesto desde fuera se le pregunta al servidor**, con `getMunicipio()`. El código del municipio dice su provincia, en las dos primeras cifras, pero no su comunidad. Hasta que llega la respuesta los tres campos se ven vacíos, aunque el valor se conserva. Si mientras tanto el usuario elige una comunidad, vale la suya.
- **`comunidadDeLaProvincia` distingue una comunidad que aún no se sabe de una que el usuario ha borrado.** En los dos casos `comunidad` está vacía. Mientras se busca, las dos lo están y no se toca nada; si el usuario la borra o la cambia, dejan de coincidir, y entonces se vacían la provincia y el municipio.
- **Recuerda la comunidad de todos los municipios que se han visto elegidos**, en `comunidadesVistas`, porque `reset()` vuelve a sacar los tres campos del código. Sin ella se vaciarían un momento y se repetiría la búsqueda. Recordar solo la del último no basta: pasaría igual al elegir otro y cancelar.

### Elegir de otra lista: `mf-autocompletado`

Es el único componente para elegir de una lista del servidor (ADR-04). Su valor es el código de la opción, o `''`. Las listas de territorios conservan el orden recibido de la API y muestran sus nombres naturales.

```html
<mf-autocompletado
  [formField]="campos.comunidad"
  [opciones]="comunidades()"
  etiqueta="Comunidad autónoma"
  placeholder="Ej. Comunitat Valenciana"
  mensajeNoEstaEnLaLista="Elige una comunidad autónoma de la lista"
  [cargando]="comunidadesCargando()"
/>
```

- **Filtra sin mayúsculas ni tildes, pero la ñ no se convierte en n** ([cómo se busca](../dominio/territorios.md#cómo-se-elige-un-municipio)), igual que compara la base de datos con `utf8mb4_uca1400_spanish_ai_ci` ([Datos](../back/datos.md#convenciones-de-las-tablas)). Por eso `normalizar()` no quita todas las marcas de `normalize('NFD')`: deja la virgulilla detrás de una n y vuelve a juntarlas en una sola letra. Separadas, un texto acabado en «n» encontraría también la ñ. Lo que se compare con texto en el navegador sigue esta misma regla.
- `opciones` (una lista de `{codigo, nombre}`), `etiqueta` y `mensajeNoEstaEnLaLista` son obligatorias. `cargando` es opcional (por defecto `false`), al igual que `placeholder` (por defecto vacío). El ejemplo aparece al enfocar un campo vacío y se mantiene la etiqueta flotante de Material. Lo demás lo pone `[formField]`.
- El campo usa `appearance="outline"`, la lupa decorativa común (`mf-lupa`) con `matIconPrefix` y 12 px de separación interior al inicio (`--mf-sys-padding-3`), y `subscriptSizing="fixed"`. El espacio reservado bajo el campo muestra «Cargando…» durante la carga y un error de validación cuando corresponde. El mensaje de error se oculta mientras carga o se escribe. «Cargando…» es una pista de Material.
- **Con un texto que no es de la lista, el valor es `''` y el campo no es válido**, aunque no sea obligatorio. Para borrar ese texto desde fuera hace falta `reset('')`: `set('')` no cambia nada.
- **Si la lista tiene una sola opción, la elige sola**, cuando el campo está vacío y activo.
- **Con la lista vacía conserva el código**, porque entiende que se está cargando, y enseña el nombre cuando llega. Por eso se le pasa `[]` mientras carga o si falla, y `cargando` con el `isLoading()` de la petición.
- Un código que no está en la lista se conserva como valor inválido. El input opcional `mostrarError` permite al formulario controlar explícitamente cuándo se muestra su mensaje. Cuando se omite, el autocompletado usa `touched`; en los formularios se proporciona la visibilidad decidida por el envío.
- Si la lista depende de otro campo, al cambiar ese otro hay que llamar a `reset('')`. `SelectorMunicipio` lo hace en un `effect` por cada campo del que depende otro.

## Tests

Van junto a lo que prueban (`.spec.ts`), con Vitest y jsdom. Los componentes de Material se manejan con sus harness. Los botones propios son elementos nativos y se prueban con su texto, tipo y eventos de clic.

- **Las peticiones se simulan** con `provideHttpClientTesting()`, y `http.verify()` en el `afterEach` comprueba que no ha salido ninguna de más.
- **`whenStable()` espera a las peticiones pendientes, y los harness lo llaman.** Si hay una sin responder, el test se queda esperando. Primero se lanza con `TestBed.tick()` y se responde con `expectOne(url).flush(datos)`; después se usan los harness.
- Si un clic hace salir una petición, se da sobre el elemento, no con el harness. `selector-municipio.spec.ts` tiene hechas las funciones para esto.
- En las pruebas de comportamiento de una página, se monta su componente directamente con el router de pruebas. Para comprobar las rutas reales de carga diferida, `app.spec.ts` importa sus módulos durante la preparación de la suite y ejercita la navegación real. Así la carga de las dependencias no consume el tiempo de ejecución de una prueba de interacción.
- **jsdom no sirve para todo**: salir de un autocompletado con un clic fuera falla en el test aunque en el navegador funcione, y el aspecto no se puede comprobar. Lo primero va en un [e2e](../comun/tests.md#escribir-un-e2e); el aspecto se mira en un navegador.
