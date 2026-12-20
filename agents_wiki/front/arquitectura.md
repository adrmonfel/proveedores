---
description: "Cómo está hecho el frontend: carpetas y quién importa a quién, rutas, peticiones con httpResource, tipos del contrato, formularios, cómo se usan los dos componentes para elegir de una lista y cómo se prueba"
---

# Arquitectura del frontend

## Carpetas

Dentro de `/frontend/src/app/`, con la estructura de [la página de DIW](https://logongas.es/doku.php?id=clase:daw:diw:angular-estructura-carpetas) (ADR-01 de [ADR.md](ADR.md)):

| Carpeta | Qué tiene |
|---|---|
| `api/` | Los servicios que llaman al backend y sus modelos: una carpeta por controller. En `views/`, los modelos que son de varios |
| `shared/ui/` | Componentes que no saben nada del negocio |
| `shared/common/` | Lo propio de esta aplicación que no es una funcionalidad: el marco de las páginas y `nombreNatural()`, con la que se escriben los nombres del INE en los textos ([El orden natural](../dominio/territorios.md#el-orden-natural)) |
| `features/<funcionalidad>/` | Una funcionalidad, en singular. En `paginas/`, las páginas y sus rutas; en `componentes/`, los componentes de negocio |

- **`shared/ui/` no importa nada de `api/` ni de `features/`.** Por eso `mlt-autocompletado` declara su propio tipo, `Opcion`.
- **`api/` no importa nada de las otras carpetas.**
- **Una funcionalidad puede usar los `componentes/` de otra, pero no sus `paginas/`.** `mlt-selector-municipio` se queda en `features/territorio/` aunque lo usen otras.
- `core/` no existe. Se crea cuando haya algo que poner dentro.
- El prefijo de los selectores es `mlt`. Una página no lleva selector, porque la crea el router.
- El idioma (`es-ES`) y la moneda (el euro) están puestos en `app.config.ts`: los pipes `date` y `currency` no necesitan que se les diga.

Los estilos están en [Estilos](estilos.md).

## Rutas

`app.routes.ts` tiene una sola ruta, la del marco (`MainLayout`), y cada funcionalidad es hija suya.

Para añadir una:

1. Crear `features/<funcionalidad>/paginas/<funcionalidad>.routes.ts`, con un `loadComponent` y un `title` («… - Mestral Fusta») por página.
2. Añadirla en `app.routes.ts` como hija del marco, con `loadChildren`.

**Todo se carga así, en diferido.** Si no, el paquete inicial supera el aviso de 500 kB de `angular.json`. Ese límite no se sube: si sale el aviso, se busca qué se está cargando de más.

No hay ruta `**`: una dirección que no existe no enseña ninguna página.

## Tipos del contrato

Los modelos no se escriben a mano (ADR-02). `npm run api:tipos` genera `api/esquema.d.ts` a partir del [contrato](../comun/api.md), y cada `.model.ts` es un alias de uno de sus tipos.

- `esquema.d.ts` está en git y no se edita. `deploy` lo vuelve a generar; si sale cambiado, se commitea con el contrato.
- El `overrides` de `package.json` está porque `openapi-typescript` pide TypeScript 5. Se quita cuando admita el 6. No se instala con `--legacy-peer-deps`, que taparía otros conflictos.

## Peticiones

Un servicio de `api/` devuelve un `httpResource`, con la URL montada con `apiUrl()`. `MunicipioApi` es el ejemplo de una petición que depende de un dato: lo recibe como signal y, si está vacío, no pide nada.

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

## Formularios

Todos usan Signal Forms (ADR-03). La página crea el formulario con `form()`, lo enlaza con `<form [formRoot]>` y cada campo con `[formField]`. Un componente que hace de campo implementa `FormValueControl`.

### Elegir un municipio: `mlt-selector-municipio`

Son los tres desplegables encadenados: comunidad autónoma, provincia y municipio ([cómo se elige](../dominio/territorios.md#cómo-se-elige-un-municipio)). Para el formulario es un solo campo, y su valor es **solo el código del municipio**. Hace él las peticiones y enseña sus errores, con «Reintentar», que repite todas las que han fallado sin perder lo elegido.

```ts
private readonly datos = signal({ municipio: '' });
protected readonly campos = form(this.datos, (ruta) => required(ruta.municipio), {
  submission: { action: () => this.guardar() },
});
```

```html
<form [formRoot]="campos">
  <mlt-selector-municipio [formField]="campos.municipio" />
  <button matButton="filled" type="submit">Guardar</button>
</form>
```

- **El `required` lo pone el formulario.** Sin él, se enviaría sin municipio. No hace falta darle un mensaje: los errores los escribe el componente.
- **Después de enviar bien, y si la página sigue abierta, `campos.municipio().reset()`.** Enviar marca el campo como tocado; sin esto, al cambiar de comunidad o de provincia saldría ya el error del campo que se vacía.
- **Para volver a un valor anterior o vaciarlo, `campos.municipio().reset(valor)`**, no `set`. Con la provincia elegida y sin municipio, el valor ya es `''`: poner otra vez `''` no cambiaría nada.
- **El municipio elegido** lo da `elegido()`, con `viewChild(SelectorMunicipio)`. Es un `MunicipioElegido`: `{codigo, nombre, provincia, comunidad}`, con los nombres tal como los da el INE (sin pasar por `nombreNatural()`). Sale de las listas ya cargadas, sin peticiones nuevas. Es `undefined` hasta que se saben el municipio y su provincia, y `comunidad` es `undefined` si ha fallado su lista.
- **Un código que no existe se quita solo**: el servidor responde 400 o 404, el valor pasa a `''` y los tres campos quedan vacíos, sin error ni «Reintentar».
- **Al enviar solo sale el error del primer campo que falta**, porque los siguientes están desactivados.
- **El campo del formulario no queda tocado al salir de los desplegables**, solo al enviar. Es a propósito: el componente no tiene `touch` porque, si ya estuviera tocado, al enviar no cambiaría nada y no sabría que tiene que enseñar los errores.
- `campos.municipio().focusBoundControl()` lleva el foco al primero de los tres que falta, y al recibirlo se abre su lista.

`TerritorioElegir` es un ejemplo completo, con aceptar, cancelar y limpiar. Para limpiar hace falta quitar el municipio de la URL y también `campos.municipio().reset('')`: si la URL no tenía municipio, no cambia y los campos no se vaciarían.

Si hay que cambiar el componente:

- **La comunidad de un valor puesto desde fuera se le pregunta al servidor**, con `getMunicipio()`. El código del municipio dice su provincia, en las dos primeras cifras, pero no su comunidad. Hasta que llega la respuesta los tres campos se ven vacíos, aunque el valor se conserva. Si mientras tanto el usuario elige una comunidad, vale la suya.
- **`comunidadDeLaProvincia` distingue una comunidad que aún no se sabe de una que el usuario ha borrado.** En los dos casos `comunidad` está vacía. Mientras se busca, las dos lo están y no se toca nada; si el usuario la borra o la cambia, dejan de coincidir, y entonces se vacían la provincia y el municipio.
- **Recuerda la comunidad de todos los municipios que se han visto elegidos**, en `comunidadesVistas`, porque `reset()` vuelve a sacar los tres campos del código. Sin ella se vaciarían un momento y se repetiría la búsqueda. Recordar solo la del último no basta: pasaría igual al elegir otro y cancelar.

### Elegir de otra lista: `mlt-autocompletado`

Es el único componente para elegir de una lista del servidor (ADR-04). Su valor es el código de la opción, o `''`.

```html
<mlt-autocompletado
  [formField]="campos.comunidad"
  [opciones]="comunidades()"
  etiqueta="Comunidad autónoma"
  mensajeNoEstaEnLaLista="Elige una comunidad autónoma de la lista"
  [cargando]="comunidadesCargando()"
/>
```

- **Filtra sin mayúsculas ni tildes, pero la ñ no se convierte en n** ([cómo se busca](../dominio/territorios.md#cómo-se-elige-un-municipio)), igual que compara la base de datos con `utf8mb4_uca1400_spanish_ai_ci` ([Datos](../back/datos.md#convenciones-de-las-tablas)). Por eso `normalizar()` no quita todas las marcas de `normalize('NFD')`: deja la virgulilla detrás de una n. Lo que se compare con texto en el navegador sigue esta misma regla.
- `opciones` (una lista de `{codigo, nombre}`), `etiqueta` y `mensajeNoEstaEnLaLista` son obligatorias. `cargando` es opcional (por defecto `false`). Lo demás lo pone `[formField]`.
- **La pista la pone el componente**, bajo el campo y también si está desactivado: «Escribe para buscar». Con `cargando`, en su lugar sale «Cargando…», que además va antes que el error: el error sale cuando acaba la carga. Ni la pista ni «Cargando…» son un `status` ni una opción.
- **Con un texto que no es de la lista, el valor es `''` y el campo no es válido**, aunque no sea obligatorio. Para borrar ese texto desde fuera hace falta `reset('')`: `set('')` no cambia nada.
- **Si la lista tiene una sola opción, la elige sola**, cuando el campo está vacío y activo.
- **Con la lista vacía conserva el código**, porque entiende que se está cargando, y enseña el nombre cuando llega. Por eso se le pasa `[]` mientras carga o si falla, y `cargando` con el `isLoading()` de la petición.
- Un código que no está en la lista no se quita: el campo no es válido, y el error sale cuando está tocado.
- Si la lista depende de otro campo, al cambiar ese otro hay que llamar a `reset('')`. `SelectorMunicipio` lo hace en un `effect` por cada campo del que depende otro.

## Tests

Van junto a lo que prueban (`.spec.ts`), con Vitest y jsdom. Los componentes de Material se manejan con sus harness.

- **Las peticiones se simulan** con `provideHttpClientTesting()`, y `http.verify()` en el `afterEach` comprueba que no ha salido ninguna de más.
- **`whenStable()` espera a las peticiones pendientes, y los harness lo llaman.** Si hay una sin responder, el test se queda esperando. Primero se lanza con `TestBed.tick()` y se responde con `expectOne(url).flush(datos)`; después se usan los harness.
- Si un clic hace salir una petición, se da sobre el elemento, no con el harness. `selector-municipio.spec.ts` tiene hechas las funciones para esto.
- **jsdom no sirve para todo**: salir de un autocompletado con un clic fuera falla en el test aunque en el navegador funcione, y el aspecto no se puede comprobar. Lo primero va en un [e2e](../comun/tests.md#escribir-un-e2e); el aspecto se mira en un navegador.
