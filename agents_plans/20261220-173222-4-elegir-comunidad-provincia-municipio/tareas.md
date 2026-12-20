---
description: Tareas para que el municipio se elija con tres desplegables encadenados (comunidad autónoma, provincia y municipio) en lugar de dos.
sources:
  - resource: ../20261219-111549-4-elegir-provincia-municipio/tareas.md
---

# Tareas: elegir la comunidad, la provincia y el municipio

Añadir la comunidad autónoma como primer desplegable, delante de los de provincia y municipio. Es un cambio de requisito del issue #4.

## Intención

El porqué de elegir un municipio de una lista es el del [diseño anterior](../20261219-111549-4-elegir-provincia-municipio/diseno.md#intención), que ya está aplicado y commiteado: hoy se eligen la provincia y el municipio, porque `docs/provincias-municipios.txt` dice «La comunidad autónoma no se elige».

Ahora se quieren tres desplegables. Es como lo han indicado los profesores.

Al acabar:

- Al principio solo está activa la comunidad. Al elegirla se cargan sus provincias, y al elegir la provincia, sus municipios.
- Cada desplegable está desactivado hasta elegir el anterior. Al cambiar uno se vacían los siguientes.
- Si una lista tiene una sola opción, se elige sola.
- El valor del componente sigue siendo solo el código del municipio, y con un valor inicial se rellenan los tres campos.

Se mantienen las decisiones y la arquitectura del plan anterior, y se cambia solo lo necesario.

## Contexto

### Cómo está ahora

- **API**: `GET /api/provincias` y `GET /api/provincias/{codigo}/municipios`. La primera la usan el componente, `devops-desktop.sh` (`URL_BACKEND`, para `deploy` y `status`), `tests/api/territorios.spec.ts` y `GlobalExceptionHandlerTest`.
- **Backend**: de la comunidad existen la tabla `comunidad_autonoma`, con sus 19 filas, `CodigoComunidad`, `InvalidCodigoComunidadException` y su test. `Provincia` lleva su `CodigoComunidad`, y `ProvinciaEntity`, la columna como texto (`comunidadAutonomaCodigo`). No hay más.
- **`MunicipioService.buscarPorCodigo`** ya devuelve un `Optional<MunicipioConProvincia>`, con la provincia y, dentro, el código de su comunidad. Lo usa `TerritoriosModuleImpl`.
- **Frontend**: `ProvinciaMunicipio`, en `features/territorio/componentes/provincia-municipio/`, solo lo usa la página de muestra `TerritorioElegir`.
- **`ArquitecturaArchTest` no se toca**: sus reglas van por paquete y por sufijo, y ya vigilan las clases nuevas.
- El `.scss` del componente tampoco: en el ancho de la página caben tres campos en una fila, y se recolocan solos.

### Datos que usan los tests

- Comunidades con una sola provincia: Asturias, Balears, Cantabria, Madrid, Murcia, Navarra, La Rioja, Ceuta y Melilla. Solo en Ceuta y Melilla hay también un único municipio.
- Comunitat Valenciana es la `10`, con las provincias `03`, `12` y `46`. Alicante/Alacant tiene 141 municipios y el único que contiene «alb» es Albatera (`03005`).
- Región de Murcia es la `14`, con la provincia `30` y 45 municipios, entre ellos Yecla (`30043`).
- Aragón es la `02`, con Huesca, Teruel y Zaragoza.
- Los códigos de comunidad y de provincia tienen los dos dos cifras y se repiten: `10` es Comunitat Valenciana y también Cáceres.

### Lo que se ha probado

Se probó el componente de tres campos en una copia del frontend, fuera del repositorio, con las peticiones simuladas. Pasaron todos los tests y el build. El backend y los e2e no se probaron. De ahí salen estos avisos:

- **El código del municipio no dice la comunidad.** Con un valor inicial, la comunidad llega después, al buscar el municipio en el servidor. El componente tiene que distinguir «aún no la sé» de «el usuario la ha borrado». Si solo mira que la comunidad esté vacía, o la vuelve a rellenar o vacía el valor inicial.
- **`reset()` vuelve a ejecutar `format`.** La página lo llama tras «Aceptar» y al cambiar la URL. Si entonces no se sabe la comunidad, los campos se vacían un momento y se repite la búsqueda. Se evita recordando la comunidad de cada municipio que ya se ha visto elegido. Recordar solo el último no basta: falla al elegir otro y cancelar.
- **`mlt-autocompletado` sirve sin cambios**, también para elegir sola la única provincia.
- **Al cambiar de comunidad, `httpResource` quita la lista anterior enseguida.** Pasar de Ceuta a Melilla no vuelve a elegir la provincia de Ceuta.

## Reglas para todas las tareas

- Los nombres, las anotaciones y los tipos de tests son los de provincia y municipio: cada clase nueva se hace mirando su hermana.
- Nada de `mlt-autocompletado` se modifica, tampoco cómo filtra.
- `docs/` y la carpeta del plan anterior no se modifican.
- Ninguna tarea hace commits: git, solo con las skills `do-git-*` y cuando lo pida el usuario.
- Las órdenes de bash se lanzan con Git Bash. Para `deploy` hace falta Docker arrancado. Los puertos de este worktree son 33104, 8104 y 4204.

## Tareas

- [✅] **Backend: listar las comunidades.**
  - En `openapi.yaml`, el tag `Comunidades`, `GET /api/comunidades` (`listarComunidades`, solo 200) y `ComunidadResponse`, con `codigo` y `nombre` obligatorios. Añadir el tag y el DTO a las listas del `pom.xml`.
  - La cadena completa, como la de provincia: `ComunidadController`, `ComunidadResponseMapper`, `ListarComunidadesUseCase`, `ComunidadService` y su `Impl`, `Comunidad` (record con `CodigoComunidad` y nombre), `ComunidadRepository` (`listar` y `existe`) y su `Impl`, `ComunidadEntityMapper`, `ComunidadDao` y su `Impl`, y `ComunidadEntity`, sobre la tabla `comunidad_autonoma`. La lista sale ordenada por nombre desde la consulta.
  - Tests: `ComunidadControllerTest`, `ComunidadServiceImplTest`, `ComunidadResponseMapperTest` y `ComunidadEntityMapperTest`. `CodigoComunidadTest` ya existe.
  - Hecho si `./mvnw clean package` pasa con la base de datos parada.

- [✅] **Backend: las provincias de una comunidad, y quitar `GET /api/provincias`.**
  - En el contrato, cambiar `/api/provincias` por `GET /api/comunidades/{codigo}/provincias`, con el tag `Provincias`, la misma `operationId` (`listarProvincias`) y 200, 400 y 404. El código lleva `pattern: '^[0-9]{2}$'` y `x-pattern-message: El código de comunidad autónoma son dos cifras`.
  - `ListarProvinciasUseCase.ejecutar(String comunidadCodigo)` crea el `CodigoComunidad` y llama a `ProvinciaService.listarPorComunidad(CodigoComunidad)`. El servicio comprueba con `ComunidadRepository.existe` y, si no está, lanza `ComunidadNotFoundException`: «No existe ninguna comunidad autónoma con el código 99». Es lo mismo que hace `MunicipioServiceImpl` con la provincia.
  - Repositorio y DAO: `listarPorComunidad` sustituye a `listar`. `ProvinciaRepository.existe` se queda, porque la usa `MunicipioServiceImpl`.
  - Tests: adaptar `ProvinciaControllerTest` (200, 400 con `errors` en español y 404) y `ProvinciaServiceImplTest` (también la comunidad que no existe). `GlobalExceptionHandlerTest` pasa a usar `ComunidadController` y `/api/comunidades`, con el mensaje «La comunidad tiene provincias».
  - Hecho si `./mvnw clean package` pasa y no queda ningún método ni test que liste todas las provincias.

- [✅] **Backend: buscar un municipio.**
  - En el contrato, `GET /api/municipios/{codigo}` (`buscarMunicipio`), con el tag `Municipios` y 200, 400 y 404. El código lleva `pattern: '^[0-9]{5}$'` y `x-pattern-message: El código de municipio son cinco cifras`.
  - Responde `MunicipioDetalleResponse`, con cuatro campos obligatorios, todos códigos salvo el nombre: `{"codigo": "46250", "nombre": "València", "provincia": "46", "comunidad": "10"}`. Añadirlo a `modelsToGenerate`.
  - `BuscarMunicipioUseCase` llama a `MunicipioService.buscarPorCodigo`, que no cambia, y si viene vacío lanza `MunicipioNotFoundException`: «No existe ningún municipio con el código 99999». La persistencia no se toca. El método nuevo del mapper va en `MunicipioResponseMapper`.
  - Tests: `BuscarMunicipioUseCaseTest`, con Mockito (existe y no existe), porque este caso de uso sí decide algo; en `MunicipioControllerTest`, 200, 400 y 404; y en `MunicipioResponseMapperTest`, los cuatro campos.
  - Hecho si `./mvnw clean package` pasa.

- [✅] **`devops-desktop.sh`.** `URL_BACKEND` pasa a `/api/comunidades`, que también lee de la base de datos. Hecho si no queda en el script ninguna mención a `/api/provincias`. Que funciona se comprueba con `deploy`, más abajo.

- [✅] **Frontend: tipos y servicios nuevos.**
  - Regenerar `esquema.d.ts` con `npm run api:tipos`.
  - Crear `api/comunidad/` con `comunidad.model.ts` (alias de `ComunidadResponse`) y `ComunidadApi.getComunidades()`. En `api/municipio/`, añadir `MunicipioDetalle` (alias de `MunicipioDetalleResponse`) y `MunicipioApi.getMunicipio(municipio: Signal<string>)`, que con `''` no pide nada.
  - Tests de los dos, como los de sus hermanos. `ProvinciaApi` se cambia en la tarea siguiente, con el componente que la usa.
  - Hecho si `npx ng test --watch=false` pasa.

- [✅] **Frontend: `mlt-selector-municipio` y la página.**
  - Renombrar la carpeta `provincia-municipio/` y sus ficheros a `selector-municipio/`, la clase a `SelectorMunicipio` y el selector a `mlt-selector-municipio`. Mover los ficheros sin git.
  - `ProvinciaApi.getProvincias(comunidad: Signal<string>)` pide `/api/comunidades/{codigo}/provincias`, y con `''`, nada. Adaptar su test.
  - Tres `mlt-autocompletado`: «Comunidad autónoma», «Provincia» y «Municipio», los tres obligatorios. El error del primero es «Elige una comunidad autónoma de la lista».
  - El estado interno y las reglas del componente están en [Cómo funciona el componente](#cómo-funciona-el-componente).
  - En la página, el `h1` es «Elegir un municipio» y el título de la pestaña, «Elegir un municipio - Mestral Fusta». Poner al día también los comentarios que hablan de dos campos.
  - Tests: los que están en [Tests del componente y de la página](#tests-del-componente-y-de-la-página). En `app.spec.ts`, la primera petición es `/api/comunidades` y cambia el título.
  - Hecho si pasan `npx ng test --watch=false` y `npx ng build`, sin el aviso de 500 kB, y si `autocompletado/` no ha cambiado.

- [✅] **Tests de API y e2e.** Con la aplicación arrancada con `deploy`. Los casos están en [Tests de API y e2e](#tests-de-api-y-e2e). Antes de escribir los e2e, recorrer la página con `playwright-cli` y usar solo los roles y los nombres que se vean. Cada `.spec.ts` cambia a la vez que su `.desc.md`. Hecho si pasan `npm run test:api` y `npm run test:e2e`, y si `t-007` y `t-008` se han visto fallar al romper en la aplicación lo que comprueban, que después se deja como estaba.

- [✅] **Comprobar que todo funciona, desde cero.**
  - `undeploy`, `delete-db` y `deploy`; `status` da tres ✓.
  - Pasan `./mvnw test`, `npx ng test --watch=false`, `npx ng build`, `npm run test:api` y `npm run test:e2e`, los dos últimos dos veces.
  - En el navegador, con `playwright-cli`: entrar en `/territorios?municipio=46250` y ver los tres campos rellenos; pulsar «Aceptar» y ver que no parpadean ni sale otra petición a `/api/municipios/46250`; entrar con `?municipio=99999` y ver los tres vacíos y sin error (el 404 sí sale en la consola); y parar solo el backend para ver el mensaje y «Reintentar».
  - Buscar en todo el repositorio, salvo `agents_plans/` y la wiki, que no quede `/api/provincias` sin código detrás ni ninguna mención a `provincia-municipio` o `ProvinciaMunicipio`.
  - `docs/`, `autocompletado/` y la carpeta del plan anterior no han cambiado. Al final, `undeploy`.

- [✅] **Actualizar la wiki** con el skill `k-wiki`, según [Documentación](#documentación).

### Cómo funciona el componente

Los códigos de los tres campos siguen en un `transformedValue` sobre `value`, con dos datos más:

```ts
const NINGUNO = {
  comunidad: '',
  provincia: '',
  municipio: '',
  /** El municipio puesto desde fuera del que aún no se sabe la comunidad. */
  buscado: '',
  /** La comunidad de la que es la provincia. Si no es la elegida, hay que vaciar lo demás. */
  comunidadDeLaProvincia: '',
};
```

- **`parse`** sigue dando solo el municipio.
- **`format`** se ejecuta cuando el valor viene de fuera o con `reset()`. Saca la provincia de las dos primeras cifras y mira la comunidad en un `Map` de municipios ya vistos. Si está, la pone en `comunidad` y en `comunidadDeLaProvincia`. Si no, las deja vacías y pone el municipio en `buscado`.
- **El `Map`** (código de municipio → código de comunidad) lo rellena un `effect` cada vez que hay un `elegido()`.
- **Búsqueda**: `getMunicipio()` recibe un `computed` con `buscado`. Al llegar la respuesta se ponen de una vez `comunidad` y `comunidadDeLaProvincia`, y `buscado` pasa a `''`.
- **Cambio de comunidad**: un `effect` compara `comunidad` con `comunidadDeLaProvincia`. Si son distintas, las iguala, quita `buscado` y hace `reset('')` de la provincia y del municipio. No hace nada mientras hay `buscado` y la comunidad está vacía: aún no ha llegado.
- **Cambio de provincia**: el `effect` que ya hay, sin cambios.
- **Desactivados**: la provincia, sin comunidad; el municipio, sin comunidad o sin provincia.
- **Peticiones**: las provincias dependen de un `computed` con solo la comunidad. Los municipios siguen saliendo solo si la provincia está en la lista.
- **Un municipio que no existe**: si la búsqueda da 400 o 404, `reset(NINGUNO)`, sin error ni «Reintentar». Sustituye a la comprobación actual con las listas (`noExiste`).
- **Carga fallida**: cuentan las cuatro peticiones, menos ese 400 o 404. «Reintentar» repite la que ha fallado sin perder lo elegido.
- **Al enviar** se marcan los tres campos, y **`focus()`** va al primero que falta. Como los siguientes están desactivados, solo sale el error del primero.

### Tests del componente y de la página

Los que ya hay se adaptan a tres campos. Además, en el componente:

- Al principio solo está activa la comunidad, y cada campo se activa al elegir el anterior.
- Con `46250` se rellenan los tres, sin error y sin marcar el campo como modificado.
- Al borrar la comunidad se vacían los tres, y no se vuelve a buscar.
- Al cambiar a una comunidad de una provincia, esta se elige sola y el municipio queda vacío. Al volver a una de varias, la provincia queda vacía.
- En Ceuta se eligen solos la provincia y el municipio, y al pasar a Melilla, los suyos.
- Al cambiar de provincia se vacía el municipio y se conserva la comunidad.
- Al enviar sin nada sale solo el error de la comunidad; al elegirla, el de la provincia, y al elegir esta, el del municipio.
- `reset()` sin valor, o con un municipio ya visto, no repite la búsqueda. También tras elegir otro de la misma provincia.
- Si el usuario elige una comunidad con la búsqueda todavía sin responder, manda lo que ha elegido.
- Si falla la búsqueda, se conserva el valor y «Reintentar» rellena los campos. Si fallan las provincias, se conserva la comunidad.
- `46999`, `99999`, `abc` y `46` dejan los tres vacíos, sin error ni «Reintentar».

En la página: «Aceptar» no repite ninguna petición, y «Cancelar» vuelve a lo último aceptado también desde otra comunidad.

### Tests de API y e2e

`tests/api/territorios.spec.ts`:

- Salen las 19 comunidades, ordenadas por nombre.
- Las provincias de todas las comunidades suman 52 códigos distintos, y las de Castilla y León (`07`) salen ordenadas, con «Ávila» la primera.
- Los municipios de todas esas provincias suman 8.132.
- `/api/municipios/46250` da los cuatro campos, con la provincia `46` y la comunidad `10`.
- 400 y 404 con su `ProblemDetail` en las tres rutas con código: `4x` y `99` en las dos de dos cifras, y `4625x` y `99999` en la de municipio.

E2e:

| Test | Qué cambia |
|---|---|
| `seed` | El título, el `h1` y el campo activo, que es «Comunidad autónoma» |
| `t-001-elegir-municipio` | Cambia de nombre (era `t-001-elegir-provincia-y-municipio`). «valencia» encuentra «Comunitat Valenciana», «Valencia/València» y «València», y los tres siguen tras aceptar y recargar |
| `t-002-texto-que-no-esta-en-la-lista` | Empieza por un texto incorrecto en la comunidad, con su error, y sigue por la provincia y el municipio |
| `t-003-cancelar` | Elige antes la comunidad. En Madrid, la provincia se elige sola |
| `t-004-cambiar-de-provincia` | De Valencia/València a Alicante/Alacant, dentro de la Comunitat Valenciana: salen 141 municipios, «alb» deja solo «Albatera» y se guarda `03005` |
| `t-005-ceuta-elige-su-municipio` | Se elige solo la comunidad, y los otros dos se eligen solos |
| `t-006-salir-sin-elegir` | Salir con un clic fuera da el error en cada uno de los tres campos |
| `t-007-comunidad-de-una-provincia` | Nuevo. Desde los campos vacíos, al elegir «Murcia, Región de» la provincia se elige sola y el municipio queda activo y vacío. Se elige Yecla, se acepta (`?municipio=30043`) y sigue tras recargar |
| `t-008-cambiar-de-comunidad` | Nuevo. Con València elegido, al cambiar a Aragón se vacían la provincia y el municipio, y este queda desactivado. La lista de provincias es Huesca, Teruel y Zaragoza, y «Aceptar» no cambia la URL |

«Murcia», «Madrid» y «Ceuta» se repiten en campos distintos, o son parte de otro nombre: las opciones se buscan con `exact: true`.

## Decisiones

| Decisión | Porqué | ADR |
|---|---|---|
| Se elige la comunidad, aunque `docs/` diga que no | Es como lo han indicado los profesores | `dominio/` 01 |
| Se quita `GET /api/provincias` y se crea `GET /api/municipios/{codigo}` | Con un valor inicial hay que saber la comunidad, y el código no la dice | No |
| `GET /api/municipios/{codigo}` da códigos, sin los nombres de la provincia ni de la comunidad | Es lo que necesita el componente y como van en los JSON de integración | No |
| El componente se llama `mlt-selector-municipio` | Dice lo que da y no qué campos tiene. Hoy solo lo usa la página de muestra | No |
| La página se titula «Elegir un municipio» | No depende de los campos que haya | No |
| Dos e2e nuevos, `t-007` y `t-008` | Cada uno prueba una sola cosa | No |
| `deploy` y `status` preguntan a `/api/comunidades` | Es la única lista que no necesita un código, y también lee de la base de datos | Se reescribe `comun/` 03 |
| `Comunidad` en el código y `comunidades` en la URL | Ya existe `CodigoComunidad`. La tabla sigue siendo `comunidad_autonoma` | No |

## Documentación

- **`dominio/ADR.md`**, nuevo, con el ADR-01 de abajo.
- **`dominio/territorios.md`**: «Cómo se elige un municipio» pasa a ser comunidad, provincia y municipio, con lo que se vacía y lo que se elige solo, y cita el ADR-01. Donde remite a `/docs/provincias-municipios.txt`, decir que en esto no se sigue. Su `description` sigue valiendo.
- **`front/arquitectura.md`**: el apartado del componente, con su nombre nuevo, los tres campos, de dónde sale la comunidad de un valor inicial, por qué se recuerda la de los municipios ya vistos y qué pasa con uno que no existe. También las demás menciones a `mlt-provincia-municipio` y a `ProvinciaMunicipio`, y el texto del error en el ejemplo de `mlt-autocompletado`.
- **`front/ADR.md`**, ADR-04: la consecuencia pasa a ser «los tres desplegables de territorios, y cualquier otro que haga falta, usan este componente sin cambiarlo».
- **`comun/ADR.md`**, ADR-03: el backend está listo cuando responde `/api/comunidades`.
- **`comun/compilar-y-arrancar.md`**: lo mismo.
- **`comun/tests.md`**: el nombre de `t-001`, y que «Murcia» o «Madrid» son también parte del nombre de su comunidad.
- **`index.md`**: el resumen, con lo que lista la API y los tres campos de la página, y la línea de `dominio/ADR.md`.
- `back/` y `comun/api.md`: no cambian salvo que algún ejemplo haya dejado de existir.

```markdown
## ADR-01 · La comunidad autónoma se elige, aunque la página del proyecto diga que no

**Contexto:** Los profesores han indicado que se elija también la comunidad.
**Decisión:** tres desplegables encadenados: comunidad autónoma, provincia y municipio. En esto no se sigue la página del proyecto, que en lo demás sigue valiendo.
**Alternativas descartadas:** solo provincia y municipio, como dice la página: no es lo que han indicado los profesores.
**Consecuencias:** `/docs/` no se corrige, porque es una copia sin modificar. De una dirección se sigue guardando solo el municipio: la comunidad, como la provincia, sale de él.
```

## Dudas pendientes

Ninguna.

## Discrepancias con los planes anteriores

Todas afectan a [diseno.md](../20261219-111549-4-elegir-provincia-municipio/diseno.md), que no se toca:

- Dejaba fuera de alcance elegir la comunidad, a falta de preguntar a los profesores. Ahora se elige.
- No creaba la entidad, el DAO ni el servicio de comunidad, porque nada los usaba. Ahora hacen falta.
- Definía `GET /api/provincias` y lo usaba para saber si el backend está listo. Se quita.
- Llamaba al componente `mlt-provincia-municipio` y a la página «Provincia y municipio».
- Un municipio de la URL que no existe se detectaba con las listas, sin pedir nada que fallara. Ahora el servidor responde 400 o 404, que se ve en la consola. En la pantalla no cambia nada.

## Descartado

- **Mantener `GET /api/provincias` con la comunidad de cada una**: era el cambio más pequeño, pero dejaba dos listas de provincias. El usuario prefirió quitarla.
- **`GET /api/provincias/{codigo}` para saber la comunidad**: se prefirió buscar el municipio, que es el dato que se tiene.
- **Devolver la provincia y la comunidad con su nombre**: hoy nada lo usa, y habría que cambiar el modelo y la consulta.
- **Guardar en el frontend qué comunidad tiene cada provincia**: repetiría datos de la base de datos, que los trabajadores podrán cambiar.
- **Dejar el nombre `mlt-provincia-municipio`, o alargarlo con la comunidad**: uno calla un campo y el otro habría que cambiarlo si cambian los campos.
- **Un solo e2e para la comunidad de una provincia y el cambio de comunidad**: se prefirió uno para cada cosa.
- **Contar el motivo solo en `dominio/territorios.md`**: quien quiera volver a dos desplegables mira antes los ADR.

## Fuera de alcance

- Cómo filtra `mlt-autocompletado` (la ñ y las tildes): lo corregirá el usuario después.
- El mantenimiento de comunidades, provincias y municipios.
- Lo demás que ya dejaba fuera el [diseño anterior](../20261219-111549-4-elegir-provincia-municipio/diseno.md#fuera-de-alcance), salvo elegir la comunidad.
