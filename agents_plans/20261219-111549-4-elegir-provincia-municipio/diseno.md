---
description: Diseño de los desplegables encadenados de provincia y municipio y de la base de arquitectura (backend, frontend, datos, arranque y tests) que seguirá toda la aplicación.
---

# Diseño: elegir provincia y municipio, y base de arquitectura

Elegir la provincia y después el municipio con dos desplegables encadenados, con los datos del INE, y dejar montada la arquitectura que seguirán todas las funcionalidades de la aplicación. Es el issue #4.

Este documento es solo el diseño. Las tareas irán en un plan aparte, `tareas.md`, que partirá de este.

## Intención

Las direcciones de los clientes, de las entregas y del almacén guardan un municipio de una tabla, no un texto: con él calcula la ruta el transporte, y la fábrica, los proveedores y el transporte tienen que entender lo mismo. Si cada uno escribiera «Valencia», «València» o «valencia», no se entenderían. Por eso hace falta poder elegirlo con los datos del INE antes de hacer el registro de clientes o los pedidos.

Ahora el proyecto es un esqueleto: un `HolaController`, una página que lo enseña, sin base de datos, sin módulos y sin tests que comprueben nada. Es la primera funcionalidad, así que lo que se haga aquí se copiará en las demás.

Al acabar:

- Hay una página donde se eligen la provincia y el municipio, hecha con un componente que podrán usar el registro de clientes, las direcciones de entrega y el almacén.
- La base de datos tiene las 19 comunidades, las 52 provincias y los 8.132 municipios.
- Hay un módulo de ejemplo completo (`territorios`), con tests que fallan si alguien se sale de la arquitectura.
- `./devops-desktop.sh deploy` arranca todo con una orden.
- La wiki cuenta las decisiones, para que ningún agente siga las opciones por defecto de las skills.

## Contexto

### Fuentes

- `docs/provincias-municipios.txt`: las tablas, los CSV de comunidades y provincias, y la regla de los desplegables. El municipio se identifica siempre por su código, que es texto, y la provincia de una dirección no se guarda: es la del municipio.
- `docs/enunciado-proveedores.txt` y `docs/requisitos-no-funcionales.txt`.
- DWS (`https://cesguiro.es/doku.php/clase/daw/dws/`): `api_first` (02), `validacion` (03), `modulith` (04) y `jpa` (05).
- logongas (`https://logongas.es/doku.php?id=`): `clase:daw:daw-proyecto:tema04`, `clase:daw:daw-proyecto:tema06`, `clase:daw:diw:angular-estructura-carpetas`, `clase:daw:diw:sistema-diseno-estructura-carpetas`, `clase:daw:diw:angular-material-tokens`, `cursos:sdd:14-test-e2e`, `cursos:sdd:07-agents-md` y `cursos:sdd:configuracion`.

La empresa es Mestral Fusta (paquete `es.mestral`, documentos `MF-`); el enunciado la llama «Maderas del Turia», con `MT-`.

### Cómo está el esqueleto

- Backend: Spring Boot 4.2.1, Java 25 y Maven (`backend/pom.xml`), solo con `spring-boot-starter-webmvc`. `ProveedoresApplicationTests` levanta el contexto entero.
- Frontend: Angular 22.3.4, Material 22.3.4, TypeScript 6.0.3 y Vitest 5.1.2. `src/styles.scss` empieza por el tema de Material, el proxy es `proxy.conf.json` y el prefijo de los selectores es `app`.
- La wiki solo tiene un `index.md` vacío.

### Lo que se ha probado

Se montó una prueba de concepto fuera del repositorio. No queda nada de ella en el proyecto.

| Prueba | Resultado |
|---|---|
| OpenAPI Generator 7.28.0 con Spring Boot 4.2.1 | Compatible, con `useSpringBoot4` y `useJackson3`. Las respuestas 200, 400 con `errors`, 404 y 422 salen bien en `@WebMvcTest` |
| Spring Modulith 2.2.0 y ArchUnit 1.5.1 con Java 25 | `verify()` y las reglas pasan sin base de datos |
| Flyway con `mariadb:11` (11.8.10) | 8.203 `INSERT` en un fichero de 800 KB. Carga 19, 52 y 8.132 filas, y `ddl-auto=validate` pasa |
| Tiempo del primer arranque | 48 s, 14 de ellos de la migración, con otras tareas en marcha. `deploy` espera hasta dos minutos |
| `openapi-typescript` 7.13.0 | `npm install` falla con `ERESOLVE`, porque pide TypeScript 5. Con `overrides` se instala y genera bien los tipos |
| Autocompletado con Signal Forms | Seis casos pasan en un navegador real (Edge) |
| `municipios.csv` | UTF-8 sin BOM, columnas `codigo,nombre,codigo_provincia`. 611 nombres con coma y 91 con apóstrofo. Solo Ceuta (51001) y Melilla (52001) tienen un único municipio. Ninguna provincia repite un nombre |

De la prueba salen estos avisos, que hay que respetar al programar:

- **Validación integrada de Spring.** Sin `useSpringBuiltInValidation=true`, la interfaz generada lleva `@Validated` y el error de un parámetro sale por otra excepción. Con ella es `HandlerMethodValidationException`.
- **La petición de municipios depende solo de la provincia.** Si depende del objeto entero del formulario, elegir un municipio vuelve a pedir la lista y borra el campo un momento. La provincia se saca con un `computed`.
- **Si ninguna opción encaja, Material cierra el panel.** El cierre solo marca el campo como tocado si el `input` ya no tiene el foco; si no, sale el error mientras se escribe.
- **Al pulsar una opción, el `input` pierde el foco antes del clic.** Con el panel abierto, el `blur` no marca el campo como tocado: lo hace el cierre del panel.
- **`matInput` no ve los errores de Signal Forms del componente que lo envuelve.** Hay que pasarle `errorState` y avisar con `stateChanges`.
- **Salir con un clic fuera y el campo vacío** funciona en el navegador, pero el test de jsdom falla. Ese caso se cubre con un e2e.
- **En Git Bash, `kill` no para un `java` de Windows.** Se para por puerto con `taskkill`, como dice el tema 4.
- **`ng serve` escucha solo en `localhost` por IPv6.** Las comprobaciones usan `localhost`, no `127.0.0.1`.

## Diseño

### 1. Backend

#### Dependencias (`backend/pom.xml`)

- `spring-boot-starter-validation`, `spring-boot-starter-data-jpa`, `spring-boot-starter-flyway`, `flyway-mysql` y `mariadb-java-client` (runtime).
- `spring-modulith-bom` 2.2.0, con `spring-modulith-starter-core` y `spring-modulith-starter-test` (test).
- `archunit-junit5` 1.5.1 (test).
- `openapi-generator-maven-plugin` 7.28.0.

`spring-boot-starter-data-jpa` se usa por JPA y `EntityManager`. No se crea ningún repositorio de Spring Data.

#### Módulos

```
es.mestral.proveedores
├─ ProveedoresApplication
├─ comun/                                   @ApplicationModule(allowedDependencies = {})
│  ├─ BusinessException                     422
│  ├─ ResourceNotFoundException             404
│  └─ internal/
│     └─ GlobalExceptionHandler
└─ territorios/                             @ApplicationModule(allowedDependencies = {"comun"})
   ├─ TerritoriosModule
   ├─ dto/                                  @NamedInterface("dto")
   │  └─ MunicipioResumen
   └─ internal/
      ├─ application/
      │  ├─ TerritoriosModuleImpl
      │  └─ usecase/                        ListarProvinciasUseCase, ListarMunicipiosUseCase
      ├─ controller/                        ProvinciaController, MunicipioController
      │  ├─ dto/                            ProvinciaResponse, MunicipioResponse (generados)
      │  └─ mapper/                         ProvinciaResponseMapper, MunicipioResponseMapper
      ├─ domain/
      │  ├─ model/                          Provincia, Municipio, CodigoComunidad, CodigoProvincia, CodigoMunicipio
      │  ├─ exception/                      InvalidCodigo…Exception, ProvinciaNotFoundException
      │  ├─ repository/                     ProvinciaRepository, MunicipioRepository
      │  └─ service/                        ProvinciaService, MunicipioService
      │     └─ impl/                        …ServiceImpl
      └─ persistence/
         ├─ repository/
         │  ├─ impl/                        …RepositoryImpl
         │  └─ mapper/                      …EntityMapper
         └─ dao/                            ProvinciaDao, MunicipioDao
            ├─ impl/                        …DaoImpl, con EntityManager
            └─ entity/                      ProvinciaEntity, MunicipioEntity
```

- No se crean la entidad, el DAO ni el servicio de comunidad: nada los usa hasta su issue de mantenimiento. `Provincia` ya lleva su `CodigoComunidad`.
- El `dto/` de los casos de uso no se crea ahora: DWS 04 solo pide un DTO propio si el resultado combina, oculta o calcula, y estos dos devuelven el modelo.
- `@Service` y `@Transactional(readOnly = true)` van en los `ServiceImpl`; `@Repository`, en los `RepositoryImpl` y los `DaoImpl`, como en DWS 05.
- Los nombres del dominio y los verbos van en español; los sufijos técnicos y las excepciones, en inglés.

#### Recorrido de una petición

1. `MunicipioController` implementa `MunicipiosApi`, que es generada. Spring ya ha comprobado el formato del código.
2. Llama a `ListarMunicipiosUseCase`, que crea el `CodigoProvincia` y llama a `MunicipioService.listarPorProvincia(CodigoProvincia)`.
3. El servicio comprueba que la provincia existe; si no, lanza `ProvinciaNotFoundException`. Después pide los municipios a `MunicipioRepository`.
4. `MunicipioDaoImpl` los lee con JPQL, ordenados por nombre.
5. El mapper del controller convierte cada `Municipio` en `MunicipioResponse`.

#### API pública del módulo

```java
public interface TerritoriosModule {
    Optional<MunicipioResumen> buscarMunicipio(String codigo);
}

public record MunicipioResumen(String codigo, String nombre, String provinciaCodigo, String provinciaNombre) {}
```

Con esto, clientes y pedidos podrán comprobar un municipio y escribir «30510 Yecla (Murcia)». Un código mal formado lanza `InvalidCodigoMunicipioException`; uno que no existe devuelve un `Optional` vacío. `TerritoriosModuleImpl` llama al servicio, nunca a un caso de uso. El DAO trae la provincia con `join fetch`.

#### Dominio

- `CodigoComunidad` y `CodigoProvincia`: dos cifras. `CodigoMunicipio`: cinco. Son records con el campo `valor`; comprueban también el `null` en el constructor y lanzan su `InvalidCodigo…Exception`.
- `CodigoMunicipio.provincia()` devuelve el `CodigoProvincia` de sus dos primeras cifras. `Municipio` no guarda su provincia aparte.
- `Provincia` y `Municipio` no tienen setters, y la regla de ArchUnit lo comprueba en `domain.model`. Las entidades JPA tampoco los llevan en este issue; en los de mantenimiento tendrán los de lo que se puede cambiar, como en DWS 05.
- Nada de `..domain..` importa `jakarta..` ni `org.hibernate..`.

### 2. Contrato y generación

Un solo contrato para toda la aplicación, en `backend/src/main/resources/openapi.yaml`.

| Operación | Tag | Respuestas |
|---|---|---|
| `GET /api/provincias` | `Provincias` | 200 |
| `GET /api/provincias/{codigo}/municipios` | `Municipios` | 200, 400 y 404 |

- Las dos devuelven una lista de `{codigo, nombre}`, con los dos campos obligatorios, ordenada por nombre.
- `codigo` lleva `pattern: '^[0-9]{2}$'` y `x-pattern-message: El código de provincia son dos cifras`, para que el error no enseñe la expresión regular.
  - **Está sin probar.** Si el generador no lo usa, el mensaje se pone en `backend/src/main/resources/ValidationMessages.properties`, cambiando `jakarta.validation.constraints.Pattern.message` por un texto en español sin la expresión regular. Un test de `@WebMvcTest` comprueba el mensaje en los dos casos.
- **El 422 no se declara en estos dos GET, porque no pueden darlo.** Se declarará en los endpoints que sí puedan, los de mantenimiento, donde habrá reglas de negocio (por ejemplo, borrar una provincia con municipios).
- El formato de error, `Problema`, se declara una vez en `components` y se sirve como `application/problem+json`: `title`, `status`, `detail`, `instance` y `errors`, que es una lista de textos.

El plugin se ejecuta **una vez por módulo**, para que los DTO queden dentro de él:

```xml
<execution>
  <id>territorios</id>
  <goals><goal>generate</goal></goals>
  <configuration>
    <inputSpec>${project.basedir}/src/main/resources/openapi.yaml</inputSpec>
    <generatorName>spring</generatorName>
    <generateSupportingFiles>false</generateSupportingFiles>
    <generateApiTests>false</generateApiTests>
    <generateModelTests>false</generateModelTests>
    <apisToGenerate>Provincias,Municipios</apisToGenerate>
    <modelsToGenerate>ProvinciaResponse,MunicipioResponse</modelsToGenerate>
    <apiPackage>es.mestral.proveedores.territorios.internal.controller</apiPackage>
    <modelPackage>es.mestral.proveedores.territorios.internal.controller.dto</modelPackage>
    <schemaMappings>
      <schemaMapping>Problema=org.springframework.http.ProblemDetail</schemaMapping>
    </schemaMappings>
    <configOptions>
      <useSpringBoot4>true</useSpringBoot4>
      <useJackson3>true</useJackson3>
      <interfaceOnly>true</interfaceOnly>
      <skipDefaultInterface>true</skipDefaultInterface>
      <useTags>true</useTags>
      <useRecords>true</useRecords>
      <openApiNullable>false</openApiNullable>
      <documentationProvider>none</documentationProvider>
      <useBeanValidation>true</useBeanValidation>
      <useSpringBuiltInValidation>true</useSpringBuiltInValidation>
      <requestMappingMode>none</requestMappingMode>
    </configOptions>
  </configuration>
</execution>
```

Lo generado queda en `target/generated-sources/openapi`, no se guarda en git y no se edita.

### 3. Errores

`GlobalExceptionHandler` es el único `@RestControllerAdvice`. Extiende `ResponseEntityExceptionHandler`.

| Qué pasa | Código | Cuerpo |
|---|---|---|
| Formato incorrecto (`HandlerMethodValidationException` y `MethodArgumentNotValidException`) | 400 | `ProblemDetail` con `title` «Petición no válida» y `errors`, una entrada `campo: mensaje` por error |
| `ResourceNotFoundException` | 404 | `ProblemDetail` con el mensaje en `detail` |
| `BusinessException` | 422 | `ProblemDetail` con el mensaje en `detail` |

Las rutas de integración con la fábrica (`POST /api/pedidos`) usarán este mismo formato con un campo más, `motivo`, porque el enunciado responde `{"motivo": "SIN_STOCK"}`. No se programa en este issue.

### 4. Datos

Tres tablas, en `V1__crear_territorios.sql`:

| Tabla | Columnas |
|---|---|
| `comunidad_autonoma` | `codigo VARCHAR(2)` clave primaria, `nombre VARCHAR(100)` |
| `provincia` | `codigo VARCHAR(2)` clave primaria, `nombre VARCHAR(100)`, `comunidad_autonoma_codigo VARCHAR(2)` clave ajena |
| `municipio` | `codigo VARCHAR(5)` clave primaria, `nombre VARCHAR(100)`, `provincia_codigo VARCHAR(2)` clave ajena, con índice |

- Todas las columnas son `NOT NULL`. Las tablas van en `utf8mb4` con `utf8mb4_uca1400_spanish_ai_ci`: «Ávila» se ordena con la A, y la ñ, detrás de la n.
- Después, un `INSERT` por fila, uno por línea: comunidades, provincias y municipios.
- `backend/datos-ine/` guarda `comunidades.csv`, `provincias.csv`, `municipios.csv` y `generar-migracion.mjs`. Los dos primeros se copian de `docs/provincias-municipios.txt`. El tercero viene en `https://logongas.es/lib/exe/fetch.php?media=clase:daw:daw-proyecto:aplicaciones:municipios.zip`.
- El script es Node sin paquetes. Lee la cabecera, entiende las comas entre comillas y dobla los apóstrofos. El SQL que genera también se guarda en git.
- **Una migración ya aplicada no se vuelve a generar ni se cambia**: los cambios de datos van en otra `V`.

`application.properties`:

```properties
spring.application.name=proveedores
server.port=${PORT:8080}
spring.datasource.url=jdbc:mariadb://localhost:${DB_PORT:3306}/proveedores
spring.datasource.username=${DB_USER:proveedores}
spring.datasource.password=${DB_PASSWORD:proveedores}
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.open-in-view=false
```

### 5. Arranque

- `compose.yaml` en la raíz: el servicio `db` con `mariadb:11`, la base de datos `proveedores`, el usuario `${DB_USER:-proveedores}`, la contraseña `${DB_PASSWORD:-proveedores}` (también la de root), el puerto `${DB_PORT:-3306}:3306`, los datos en `./tmp/db` y el `healthcheck` del tema 4.
- `devops-desktop.sh` en la raíz, con las precondiciones, las acciones y los mensajes del tema 4 para `deploy`, `undeploy`, `status`, `log` y `delete-db`. Se diferencia del tema en cuatro cosas:
  - **`.env`**: si no existe y la rama es `issue_N_…`, `deploy` lo crea con `DB_PORT=33100+N`, `BACKEND_PORT=8100+N` y `FRONTEND_PORT=4200+N`. En este worktree son 33104, 8104 y 4204. En una rama sin número no lo crea y valen 3306, 8080 y 4200. Uno que ya existe no se toca.
  - **Comprobación del backend**: `/api/provincias` en lugar de `/api/hola`. Solo responde bien si funcionan también la base de datos y la migración.
  - **Tipos del contrato**: `deploy` ejecuta `npm run api:tipos` antes de arrancar el frontend, para que `esquema.d.ts` nunca se quede atrás.
  - **`tests/`**: `deploy` hace `npm ci` en `tests/` si falta `tests/node_modules`, como pide el tema 6.
- **Usuario y contraseña de la base de datos**: salen de `DB_USER` y `DB_PASSWORD`, con `proveedores` por defecto, para que no sean fijos en el despliegue del tema 7. Compose los lee del `.env`, y el backend, de las variables que exporta el script. `deploy` no los escribe en el `.env` que crea. MariaDB solo los usa al crear la base de datos: para cambiarlos después hace falta `delete-db`.
- El backend se compila con `./mvnw clean package` y se arranca con `java -jar … --PORT=$BACKEND_PORT --DB_PORT=$DB_PORT`. El frontend, con `npx ng serve --port $FRONTEND_PORT`.
- `frontend/proxy.conf.mjs` sustituye a `proxy.conf.json` y lee `BACKEND_PORT`. Se cambia también en `angular.json`.
- `.gitignore`: `tmp/`, `.env` y los informes de Playwright (`tests/test-results/` y `tests/playwright-report/`).
- `.gitattributes` en la raíz: `*.sh`, `*.sql` y `*.csv` con `eol=lf`. Un script con saltos de línea de Windows no arranca en bash.

### 6. Frontend

```
src/
├─ styles.scss
├─ styles/
│  ├─ s01_utilities/          _variables, _functions, _mixins, _index
│  ├─ s02_vendor/             _index y material/: _sistema, _autocomplete, _button, _form-field, _toolbar
│  ├─ s03_base/               _system-tokens, _reset, _typography, _index
│  ├─ s04_components/         _index
│  ├─ s05_layouts/            _index y los que use la página
│  └─ s06_global/             _index y los que use la página
└─ app/
   ├─ app.ts, app.html        mlt-app, solo con <router-outlet />
   ├─ app.routes.ts, app.config.ts
   ├─ api/
   │  ├─ api.ts               API_BASE_URL, apiUrl() y mensajesError()
   │  ├─ esquema.d.ts         generado por npm run api:tipos
   │  ├─ provincia/           provincia-api.ts, provincia-api.spec.ts, provincia.model.ts
   │  ├─ municipio/           municipio-api.ts, municipio-api.spec.ts, municipio.model.ts
   │  └─ views/               problema.model.ts
   ├─ shared/
   │  ├─ ui/componentes/autocompletado/        mlt-autocompletado
   │  └─ common/              main-layout/ y cabecera/
   └─ features/territorio/
      ├─ componentes/provincia-municipio/      mlt-provincia-municipio
      └─ paginas/             territorio.routes.ts y territorio-elegir/
```

- `core/` no se crea hasta que tenga algo dentro.
- `styles.scss` lleva los `@use` al principio, aplica `mat.theme` y, justo detrás, `mat.theme-overrides(vendor.$sistema-material)`. Los tokens `--mlt-sys-*` toman los valores de la paleta azure que usa ahora el esqueleto. La imagen de marca irá en otro issue y solo cambiará `_variables.scss`.
- Los ficheros de `material/` son los de los componentes de Material que se usen.
- `app.config.ts` pone el idioma `es-ES` y el euro, como la página de estructura.
- El prefijo de `angular.json` pasa de `app` a `mlt`, y `app-root` a `mlt-app`.
- La cabecera enseña «Mestral Fusta». El menú lateral, el pie y el login llegarán cuando tengan algo dentro.
- La página se carga con `loadChildren` y `loadComponent`. En la prueba, sin carga diferida, el paquete inicial era de 529 kB y superaba el aviso de 500 kB. El límite no se sube.

#### Tipos y servicios

- `npm run api:tipos` ejecuta `openapi-typescript ../backend/src/main/resources/openapi.yaml -o src/app/api/esquema.d.ts`. Los `.model.ts` son alias: `export type Provincia = components['schemas']['ProvinciaResponse']`.
- `esquema.d.ts` se guarda en git, para que el frontend compile sin pasos previos, y `deploy` lo vuelve a generar.
- `package.json` lleva `"overrides": { "openapi-typescript": { "typescript": "$typescript" } }`. Se quita cuando el paquete admita TypeScript 6.
- `ProvinciaApi.getProvincias()` y `MunicipioApi.getMunicipios(provincia: Signal<string>)` devuelven un `httpResource`. Sin provincia no hay petición.
- `mensajesError()` devuelve los `errors` del `ProblemDetail`; si no hay, su `detail`; y si el servidor no responde, «No se ha podido conectar con el servidor».
- Si la petición ha fallado, el valor del `httpResource` no se puede leer: se comprueba antes con `hasValue()`.

#### `mlt-autocompletado`, el genérico

Implementa `FormValueControl<string>`. No sabe nada de provincias, así que un desplegable de comunidad se añade usándolo otra vez, sin cambiarlo.

| Entrada | Qué es |
|---|---|
| `value` | El código elegido, o `''` |
| `opciones` | Lista de `{codigo, nombre}`. El tipo `Opcion` se declara en el componente: `shared/ui` no importa de `api/` |
| `etiqueta` | «Provincia», «Municipio» |
| `mensajeNoEstaEnLaLista` | El error si el texto no es de la lista |
| `disabled`, `required`, `touched`, `errors`, `touch` | Las pone Signal Forms |

- El texto se enlaza al código con `transformedValue`. Al escribir, si el texto no es el nombre exacto de una opción, el código pasa a `''` y sale el error `noEstaEnLaLista`. Al revés, enseña el nombre del código que tiene.
- Al abrirlo se ve la lista entera, también con una opción ya elegida. Solo se filtra al escribir: por subcadena, quitando tildes y mayúsculas (`normalize('NFD')`).
- El error sale al salir del campo, no mientras se escribe.
- Si la lista tiene una sola opción, la elige sola.
- No se usa `requireSelection` de Material: borra el texto sin decir nada, y aquí tiene que verse el error.

#### `mlt-provincia-municipio`, el de negocio

- Implementa `FormValueControl<string>` y **su valor es solo el código del municipio**. La provincia sale de las dos primeras cifras, así que con un valor inicial (`46250`) rellena los dos campos.
- Dentro lleva un formulario de Signal Forms con `provincia` y `municipio`, los dos obligatorios. El municipio está desactivado sin provincia y se vacía al cambiarla.
- Los errores son «Elige una provincia de la lista» y «Elige un municipio de la lista», tanto con el campo vacío como con un texto que no es de la lista.
- Si falla la carga, debajo de los campos salen el mensaje de `mensajesError()` y un botón «Reintentar», que repite la petición sin perder la provincia.

#### La página `/territorios`

Es una página de muestra, para ver y probar el componente. **Se retira cuando llegue el registro de clientes.** También es la página de inicio.

- «Aceptar» pone el municipio en la URL (`/territorios?municipio=46250`) y enseña el municipio elegido. Con algo sin elegir no cambia la URL y salen los errores.
- «Cancelar» vuelve a lo último aceptado, o a los campos vacíos si no había nada.
- Al recargar, los dos campos se rellenan desde la URL. Si el municipio de la URL no existe, quedan vacíos, sin error.

### 7. Tests

#### En Maven: `./mvnw test`, sin base de datos

| Test | Qué comprueba |
|---|---|
| `CodigoComunidadTest`, `CodigoProvinciaTest`, `CodigoMunicipioTest` | Valores válidos y no válidos, también `null`, y la provincia de un municipio. Sin framework ni mocks |
| `ProvinciaServiceImplTest`, `MunicipioServiceImplTest` | Con los repositorios simulados con Mockito; también la provincia que no existe |
| `ProvinciaEntityMapperTest`, `MunicipioEntityMapperTest`, `ProvinciaResponseMapperTest`, `MunicipioResponseMapperTest` | Cada mapper, sin Spring: se crea con `new` y se comprueban todos los campos |
| `TerritoriosModuleImplTest` | Municipio que existe, que no existe y mal formado |
| `ProvinciaControllerTest`, `MunicipioControllerTest` | `@WebMvcTest` con el caso de uso simulado: 200 con su JSON, 400 con `errors` (en español y sin la expresión regular) y 404, según el contrato |
| `GlobalExceptionHandlerTest` | `@WebMvcTest` en el que el caso de uso simulado lanza una `BusinessException`: 422 con `ProblemDetail` |
| `MigracionTerritoriosTest` | Lee el SQL de la migración: 19 `INSERT` de comunidades, 52 de provincias y 8.132 de municipios, y la fila del 46250 (València, provincia 46) |
| `ModulosTest` | `ApplicationModules.of(ProveedoresApplication.class).verify()` |
| `ArquitecturaArchTest` | Las reglas de abajo |
| `SinClaudeMdTest` | No hay ningún `CLAUDE.md` en el repositorio. Busca desde la raíz, no desde `backend/`, y no entra en `.git`, `node_modules`, `target` ni `tmp` |

Reglas de `ArquitecturaArchTest`:

- El dominio no depende de `jakarta..` ni de `org.hibernate..`, ni de las capas `application`, `controller` y `persistence`.
- Los controllers solo llaman a casos de uso, no a servicios ni a persistencia, e implementan una interfaz `…Api`.
- Los casos de uso solo usan servicios: ni repositorios ni nada de `persistence`. Tampoco se llaman entre ellos.
- Los servicios usan repositorios: ni DAO ni entidades JPA.
- Los `…ModuleImpl` no llaman a casos de uso.
- Solo los `…DaoImpl` usan `EntityManager`, y nada depende de `org.springframework.data..`.
- Cada sufijo (`Controller`, `UseCase`, `Service`, `ServiceImpl`, `Repository`, `RepositoryImpl`, `Dao`, `DaoImpl`, `Entity`, `EntityMapper`) está en su paquete.
- Las clases de `domain.model` no tienen setters.
- Solo hay un `@RestControllerAdvice`.

Se borra `ProveedoresApplicationTests`, porque necesita la base de datos. Que la aplicación arranca lo comprueban `deploy` y `test:api`.

#### En el frontend: `npx ng test --watch=false`

- `mlt-autocompletado`: filtra sin mayúsculas ni tildes, elige sola la opción única, da error con un texto que no está en la lista, y guarda el código y no el nombre. También que al abrirlo con algo elegido sale la lista entera.
- `mlt-provincia-municipio`: el municipio desactivado sin provincia, vacío al cambiarla, el valor inicial, una sola petición por provincia y «Reintentar».
- Los servicios de `api/` y `mensajesError()`.

#### En `tests/`, con la aplicación arrancada

Carpeta propia en la raíz, con su `package.json`, como dice el tema 6. `playwright.config.ts` carga el `.env` del worktree y define los proyectos `api` y `e2e`; `npm run test:api` y `npm run test:e2e` lanzan cada uno. Chromium se instala una vez, con `npx playwright install chromium`.

```
tests/
├─ package.json, playwright.config.ts
├─ api/
│  └─ territorios.spec.ts
└─ e2e/
   ├─ seed.spec.ts
   ├─ _support/               fixture que falla con console.error o respuestas 5xx
   └─ territorios/            un .desc.md y un .spec.ts por test
```

`test:api` comprueba que salen 52 provincias ordenadas, que los municipios de todas suman 8.132, que 46250 es València y está en la 46, el 400 con `errors` (`4x`) y el 404 (`99`). Así se sabe que la migración se ha ejecutado. No consulta la base de datos.

| Test e2e | Qué comprueba |
|---|---|
| `t-001-elegir-provincia-y-municipio` | «valencia» encuentra «Valencia/València» y «València». Tras aceptar y recargar, siguen elegidas |
| `t-002-texto-que-no-esta-en-la-lista` | Salen los errores y «Aceptar» no cambia la URL |
| `t-003-cancelar` | Vuelve a lo último aceptado, también tras recargar |
| `t-004-cambiar-de-provincia` | El municipio se vacía y la lista es la de la nueva provincia |
| `t-005-ceuta-elige-su-municipio` | El municipio se elige solo |
| `t-006-salir-sin-elegir` | Salir con un clic fuera deja el error a la vista |

Las reglas son las de `cursos:sdd:14-test-e2e`: selectores en el orden `getByRole`, `getByLabel`, `getByText` y `getByTestId`; nunca clases CSS ni `nth()`; sin `test.skip` ni aserciones debilitadas. De cada test se comprueba que falla si se rompe lo que prueba.

### 8. AGENTS.md

Queda así. Solo cambian la primera línea y «Órdenes»:

```markdown
# Proveedores (Mestral Fusta)
Lee `agents.config.json`: dice cómo es este proyecto (repositorio, wiki, planes).

(el párrafo de descripción, igual que ahora)

## Órdenes
- Aplicación, desde la raíz y con Git Bash: `./devops-desktop.sh deploy`, `undeploy`, `status`, `log` y `delete-db`.
- Tests del backend, sin base de datos: `cd backend && ./mvnw test`.
- Tests del frontend: `cd frontend && npx ng test --watch=false`.
- Tests de API y e2e, con la aplicación arrancada: `cd tests && npm run test:api` y `npm run test:e2e`.
- Tipos del contrato, al cambiar `openapi.yaml` sin hacer `deploy`: `cd frontend && npm run api:tipos`.
- (la regla de `npm install` y `npm approve-scripts`, igual que ahora)

(«Límites» y «Documentación del proyecto», igual que ahora)
```

## Decisiones

Todas las ha tomado o confirmado el usuario. Las marcadas con **ADR** son candidatas, y su texto está en «Documentación».

| Decisión | Porqué | ADR |
|---|---|---|
| Monolito modular con la estructura de DWS 04 | Es lo que pide el curso y pone límites que un test comprueba | `back/` 01 |
| JPA con `EntityManager` en el `DaoImpl` | Es lo que se da en DWS 05 y lo que usa DWS 04 | `back/` 02 |
| Value objects y dominio sin Jakarta | El valor no puede existir mal formado, venga de donde venga | `back/` 03 |
| Los datos del INE van en una `V` | Son datos reales y editables | `back/` 04 |
| Contrato único y código generado por módulo | Backend y frontend salen de la misma fuente | `comun/` 01 |
| `ProblemDetail` como único formato de error | Es el estándar, y una API debe tener un solo formato | `comun/` 02 |
| `devops-desktop.sh`, con un `.env` por worktree | Varios worktrees pueden estar arrancados a la vez | `comun/` 03 |
| `./mvnw test` sin base de datos, y Playwright en `tests/` | El build no depende de Docker, y esos tests prueban la aplicación entera | `comun/` 04 |
| Estructura de carpetas y tokens de las páginas de DIW | Es la de clase, y el aspecto se cambia en un solo sitio | `front/` 01 |
| Los modelos son alias de los tipos generados | Si cambia el contrato, deja de compilar lo que no encaja | `front/` 02 |
| Signal Forms | El resto del frontend ya funciona con signals | `front/` 03 |
| Un solo autocompletado genérico que obliga a elegir | Las listas son largas, y hay que guardar un código que exista | `front/` 04 |
| Módulo `comun` para las excepciones y el handler | Los usan todos los módulos, y así Modulith vigila sus límites | No |
| Dos controllers, uno por entidad | Cada uno crecerá con su CRUD | No |
| `TerritoriosModule` publica solo `buscarMunicipio` | Es lo que necesitarán clientes y pedidos | No |
| Se quita `HolaController` | Todos los endpoints quedan en el contrato | No |
| El script de los datos es de Node | El proyecto ya lo necesita | No |
| El 422 se prueba con un caso de uso simulado | Los dos GET no pueden darlo | No |
| El valor del componente es solo el código de municipio | La provincia no se guarda: va en el código | No |
| Página de muestra, con la elección en la URL | Aún no hay pantalla con direcciones, y recargar tiene que probar algo | No |
| La tabla de comunidades se carga, pero sin código Java propio | Nada lo usa hasta su mantenimiento | No |
| La regla de los setters mira solo el dominio | DWS 05 los pone en las entidades JPA para lo que se puede cambiar | No |
| Usuario y contraseña de la base de datos con variable | No pueden ser fijos en el despliegue del tema 7 | No |
| `esquema.d.ts` en git, y `deploy` lo regenera | Compila sin pasos previos y no se queda atrás | No |
| Un municipio de la URL que no existe deja los campos vacíos | Es una página de muestra | No |
| Colores azules actuales | No hay imagen de marca decidida | No |

## Documentación

Todo se escribe al aplicar las tareas, siguiendo `k-wiki`. Ahora `agents_wiki/` no se toca.

### Páginas

- `index.md`: se completa con el resumen del proyecto y la lista de páginas.
- `dominio/glosario.md`: comunidad autónoma, provincia, municipio, código del INE y territorio.
- `dominio/territorios.md`: qué son las tres tablas, por qué se guarda el código y no el nombre, qué tiene una dirección, cómo se elige y que los nombres son los del INE.
- `back/arquitectura.md`: módulos, capas, las dos cadenas de llamadas, nombres y dónde va cada anotación. Empieza con lo que manda sobre la skill `java-spring-framework`: Maven y no Gradle, JPA con `EntityManager` y no `JdbcClient`, tests sin Testcontainers y la estructura de DWS 04.
- `back/datos.md`: migraciones, convenciones de las tablas y cómo se generan los datos del INE.
- `back/ADR.md`.
- `front/arquitectura.md`: carpetas, quién importa a quién, servicios con `httpResource`, tipos generados y formularios.
- `front/estilos.md`: las seis carpetas, los tokens `--mlt-sys-*` y cómo se personaliza Material.
- `front/ADR.md`.
- `comun/api.md`: el contrato, cómo se añade un endpoint, el formato de error y el 422 solo donde se puede dar.
- `comun/compilar-y-arrancar.md`: `devops-desktop.sh`, el `.env` y los puertos.
- `comun/tests.md`: qué tests hay, dónde van, qué necesita cada uno y las reglas de los e2e.
- `comun/ADR.md`.

### `back/ADR.md`

```markdown
## ADR-01 · El backend es un monolito modular con la estructura de DWS 04

**Contexto:** la aplicación tendrá catálogo, pedidos, compras, facturas y más. Con paquetes compartidos por capa, un cambio en una parte puede romper otra sin que se note.
**Decisión:** un paquete por módulo de negocio. En su raíz, la API pública `XModule` y sus DTO; el resto, en `internal/`, con las capas `application`, `controller`, `domain` y `persistence`. Las peticiones HTTP van por Controller → UseCase → Service, y las llamadas entre módulos, por Module → ModuleImpl → Service. Lo comprueban Spring Modulith y ArchUnit.
**Alternativas descartadas:** paquetes por capa, por lo dicho en el contexto. Microservicios: varios despliegues para una sola aplicación. La estructura de módulos de la skill `java-spring-framework`: no es la de DWS.
**Consecuencias:** un módulo solo usa el `XModule` y los DTO de otro, y lo declara en `allowedDependencies`. Entre módulos se guardan códigos o identificadores, no objetos.

## ADR-02 · La persistencia usa JPA con EntityManager

**Contexto:** la skill `java-spring-framework` prefiere `JdbcClient`, y un agente que la siga cambiaría la persistencia.
**Decisión:** cada `DaoImpl` usa JPA con `EntityManager`. Es lo que se da en DWS 05 y lo que usa la estructura de DWS 04.
**Alternativas descartadas:** `JdbcClient`: obliga a escribir a mano el SQL de cada consulta y no es lo que se da en el curso. Los repositorios de Spring Data (`JpaRepository`): no son la estructura de DAO con `EntityManager` de DWS 04 y 05, y son lo que un agente suele crear por defecto.
**Consecuencias:** solo los `DaoImpl` usan `EntityManager`, y no hay ninguna interfaz que extienda `JpaRepository`. Las entidades JPA no salen de `persistence`: un `XEntityMapper` las convierte al modelo.

## ADR-03 · Los códigos son value objects y el dominio no usa Jakarta

**Contexto:** un código del INE es un texto con un formato. Como `String`, cualquier vía que no pase por el DTO (otro módulo, un mensaje) puede meter uno incorrecto.
**Decisión:** cada código es un record que valida en su constructor y lanza una `Invalid…Exception`, que extiende `BusinessException`. Se valida dos veces: en el DTO, que da un 400 claro, y en el value object, que protege todas las vías.
**Alternativas descartadas:** validar solo con Jakarta Validation: un `new` directo se la salta y mete una dependencia en el dominio. Validar solo en el dominio: la petición incorrecta llega demasiado lejos.
**Consecuencias:** nada de `domain` importa `jakarta`. Un municipio no guarda su provincia: la deduce de su código.

## ADR-04 · Los datos del INE se cargan en una migración V, no en una R

**Contexto:** las comunidades, las provincias y los municipios tienen que estar al instalar la aplicación, y los trabajadores los pueden cambiar.
**Decisión:** la migración versionada que crea las tablas lleva un `INSERT` por fila. El SQL lo genera `backend/datos-ine/generar-migracion.mjs` a partir de los CSV.
**Alternativas descartadas:** una `R__`: es para datos de prueba y, si cambiara, volvería a ejecutarse sobre lo que han editado los trabajadores. Leer los CSV al arrancar: la página del proyecto pide los `INSERT` en Flyway. Escribir el SQL a mano: son más de 8.000 filas.
**Consecuencias:** la migración aplicada no se cambia ni se vuelve a generar. Una actualización del INE va en otra `V`.
```

### `comun/ADR.md`

```markdown
## ADR-01 · La API sale de un contrato OpenAPI escrito a mano

**Contexto:** el backend, el frontend y los tests tienen que estar de acuerdo en las URL, los datos y los errores.
**Decisión:** `backend/src/main/resources/openapi.yaml` es la única fuente. OpenAPI Generator genera las interfaces y los DTO del backend, y `openapi-typescript`, los tipos del frontend. El generador se ejecuta una vez por módulo, para que los DTO queden dentro de él.
**Alternativas descartadas:** generar el contrato desde el código con springdoc: el contrato quedaría ligado al código Java y no se podría acordar antes. Un paquete único con todo lo generado: rompe los límites entre módulos.
**Consecuencias:** todo controller implementa una interfaz generada. Un endpoint nuevo empieza por el contrato. Cada operación declara solo los errores que puede dar.

## ADR-02 · Todos los errores son ProblemDetail

**Contexto:** el frontend necesita un único formato de error.
**Decisión:** un solo `GlobalExceptionHandler` responde con `ProblemDetail` (RFC 9457): 400 con `errors` si el formato es incorrecto, 404 si no existe y 422 para `BusinessException`. Las rutas de integración añaden el campo `motivo`, que es el que pide el enunciado.
**Alternativas descartadas:** un `ApiError` propio: hace lo mismo sin ser estándar. Responder solo `{"motivo": …}` en la integración: serían dos formatos.
**Consecuencias:** ningún controller ni módulo monta sus respuestas de error. El contrato declara este formato.

## ADR-03 · La aplicación se opera con devops-desktop.sh y cada worktree tiene sus puertos

**Contexto:** se trabaja en varios worktrees a la vez, y con los puertos por defecto chocan.
**Decisión:** `devops-desktop.sh` arranca y para los tres servidores. Solo la base de datos va en Docker. Los puertos salen de un `.env` que `deploy` crea con el número del issue de la rama.
**Alternativas descartadas:** todo en Docker: en desarrollo, cada cambio obligaría a reconstruir imágenes. Puertos fijos, por lo dicho en el contexto. Escribir el `.env` a mano: si se olvida, chocan.
**Consecuencias:** nadie arranca el backend ni el frontend por su cuenta. El backend está listo cuando responde `/api/provincias`, que comprueba también la base de datos.

## ADR-04 · El build no necesita base de datos, y los tests de la aplicación entera van en tests/

**Contexto:** `deploy` compila con los tests, y hay tests que necesitan la aplicación arrancada.
**Decisión:** `./mvnw test` solo lleva tests unitarios, de controllers con `@WebMvcTest` y de arquitectura. Los de API y los e2e usan Playwright y van en `tests/`, en la raíz, con su propio `package.json`.
**Alternativas descartadas:** Testcontainers, que recomienda la skill `java-spring-framework`: ata el build a Docker. Playwright dentro de `frontend/`: esos tests prueban la aplicación entera, no el frontend, y no dependen de sus paquetes.
**Consecuencias:** lo que depende de la base de datos real, como que la migración se ha ejecutado, se prueba por la API en `test:api`.
```

### `front/ADR.md`

```markdown
## ADR-01 · La estructura y los estilos son los de las páginas de DIW

**Contexto:** hay que saber dónde va cada cosa y cambiar el aspecto sin tocar cada pantalla.
**Decisión:** las carpetas de «Angular: Estructura de carpetas» y las seis de estilos de «Sistema de diseño: Estructura de carpetas». Material se personaliza con `mat.theme-overrides` y los `*-overrides` de cada componente, con nuestros tokens `--mlt-sys-*`.
**Alternativas descartadas:** cambiar las clases internas de Material: cambian entre versiones y el estilo se rompe sin avisar. Carpetas por tipo de fichero: cada funcionalidad quedaría repartida.
**Consecuencias:** `shared/ui` no importa de `api/`. Un color se cambia en `_variables.scss`, no en la paleta de `mat.theme`, que no se ve.

## ADR-02 · Los modelos son alias de los tipos generados del contrato

**Contexto:** si los modelos se escriben a mano, dejan de coincidir con la API sin que nada avise.
**Decisión:** `npm run api:tipos` genera `esquema.d.ts` con `openapi-typescript`, y cada `.model.ts` es un alias de uno de sus tipos.
**Alternativas descartadas:** modelos escritos a mano, por lo dicho en el contexto. Generar también los servicios: no devolverían `httpResource`.
**Consecuencias:** `esquema.d.ts` se guarda en git y no se edita. `deploy` lo vuelve a generar; sin `deploy`, se hace con `npm run api:tipos`. `package.json` lleva un `overrides` mientras `openapi-typescript` no admita TypeScript 6.

## ADR-03 · Los formularios usan Signal Forms

**Contexto:** Angular tiene tres formas de hacer formularios, y mezclarlas complica cada pantalla.
**Decisión:** Signal Forms. El resto del frontend funciona con signals de principio a fin (`httpResource` y el estado), y es lo que recomienda Angular para proyectos nuevos desde la versión 22 y lo que haría la skill oficial de Angular del kit. Con los tipos del contrato, si cambia un campo, el formulario deja de compilar.
**Alternativas descartadas:** `ngModel`: las reglas quedan repartidas por el HTML y los nombres de los campos son textos que nadie comprueba. Formularios reactivos: usan Observables, con lo que habría dos formas de reactividad, y la estructura del `FormGroup` se escribe aparte.
**Consecuencias:** un componente de formulario implementa `FormValueControl`.

## ADR-04 · Elegir de una lista del servidor se hace con un único autocompletado

**Contexto:** hay provincias con más de 300 municipios, y lo que se guarda tiene que ser un código que exista.
**Decisión:** `mlt-autocompletado` envuelve `mat-autocomplete`, recibe una lista de `{codigo, nombre}` y devuelve el código. Filtra en el navegador, sin mayúsculas ni tildes, y da un error si el texto no es de la lista.
**Alternativas descartadas:** `mat-select`: no se puede buscar escribiendo una parte del nombre. `requireSelection` de Material: borra el texto sin explicar nada. Filtrar en el servidor: una petición por tecla para listas que caben de sobra en el navegador.
**Consecuencias:** un desplegable nuevo, como el de comunidad, usa este componente sin cambiarlo.
```

## Dudas pendientes

Ninguna.

## Descartado

- **`tests/` dentro de `frontend/`**: prueban la aplicación entera y no dependen de los paquetes del frontend.
- **Declarar el 422 en los dos GET**, o hacer que «00» lo provoque: el contrato diría algo que no puede pasar, o se inventaría una regla para probarlo.
- **Contar las comunidades con SQL desde los tests, o con un endpoint nuevo**: lo comprueba el test que lee la migración.
- **Mantener `/api/hola`**: quedaría fuera del contrato.
- **`--legacy-peer-deps`** para `openapi-typescript`: taparía también otros conflictos.
- **Script de datos en Python**: sería un requisito nuevo, y en Windows `python3` puede faltar.
- **Devolver provincia y municipio desde el componente**: podrían contradecirse.
- **Un solo controller con las dos URL**: habría que partirlo con el CRUD de municipios.
- **`TerritoriosModule` vacío o solo con `existeMunicipio`**: código que no hace nada, o que habría que ampliar enseguida.
- **Lo común en el paquete raíz**: Modulith no vigilaría sus límites.
- **Una pantalla de registro a medias, o ninguna página**: lo primero enseña algo incompleto y lo segundo no deja hacer los e2e.

## Fuera de alcance

- Las pantallas de mantenimiento de comunidades, provincias y municipios (sección 11 del enunciado): van en otros issues.
- Elegir la comunidad autónoma en el formulario. Se preguntará a los profesores; si lo piden, se añadirá después.
- El registro de clientes, las direcciones de entrega y la del almacén.
- El login, la API key y las rutas de integración, también el campo `motivo`.
- La imagen de marca de Mestral Fusta.
- El menú lateral y el pie.
- El despliegue en el servidor del instituto.
