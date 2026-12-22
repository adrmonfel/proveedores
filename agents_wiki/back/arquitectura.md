---
description: "Cómo está hecho el backend: qué manda sobre la skill java-spring-framework, módulos, capas, modelo, nombres territoriales, búsqueda y paginación, transacciones, traslado de un municipio y cómo se añade un módulo"
---

# Arquitectura del backend

## Lo que manda sobre la skill `java-spring-framework`

Si la skill recomienda otra cosa, vale lo de esta wiki:

- **Maven**, no Gradle.
- **JPA con `EntityManager`**, no `JdbcClient` ni los repositorios de Spring Data (ADR-02 de [ADR.md](ADR.md)).
- **Los tests de Maven no usan base de datos**: nada de Testcontainers ni de `@SpringBootTest` (ADR-04 de [comun/ADR.md](../comun/ADR.md)).
- **La estructura de módulos y capas es la de esta página**, que es la del tema 04 de DWS (ADR-01).

## Módulos

Cada módulo de negocio es un paquete de `es.mestral.proveedores` (ADR-01). `territorios` es el ejemplo completo: uno nuevo se hace igual.

- **En la raíz del módulo**, lo que pueden usar los demás: la interfaz `XModule` y, en `dto/`, los datos que devuelve.
- **En `internal/`**, todo lo demás. Ningún otro módulo puede usarlo.
- **En su `package-info.java`**, los módulos de los que depende, con `@ApplicationModule(allowedDependencies = …)`.

`comun` es el módulo que usan todos, y no depende de ninguno. Contiene las excepciones comunes, el handler que las convierte en respuestas ([API](../comun/api.md#errores)) y el record genérico `Pagina<T>` para resultados paginados.

Entre módulos se pasan códigos o identificadores, no objetos del dominio.

## Capas

Dentro de `internal/`:

| Paquete | Qué tiene |
|---|---|
| `controller` | Los controllers y, en `mapper/`, los `ResponseMapper`, que pasan del modelo a los DTO. Aquí caen también las interfaces `…Api` y los DTO generados del contrato |
| `application` | El `ModuleImpl` y, en `usecase/`, un caso de uso por operación de la API |
| `domain` | El modelo, las excepciones, los servicios y las interfaces de los repositorios |
| `persistence` | Los `RepositoryImpl`, los `EntityMapper`, los DAO, las entidades JPA y, en `migration/`, las [migraciones Java](datos.md#migraciones-java) |

Hay dos cadenas de llamadas, y ninguna se salta un paso:

- **Petición HTTP**: Controller → UseCase → Service → Repository → Dao.
- **Desde otro módulo**: Module → ModuleImpl → Service → Repository → Dao.

Un controller no usa ningún `…Module`, y un `ModuleImpl` no usa casos de uso. Los casos de uso tampoco se llaman entre ellos: lo que comparten va en un servicio.

## Dominio

- No usa Jakarta ni Hibernate (ADR-03), ni depende de las otras capas. Las anotaciones de Spring de los servicios sí se admiten.
- El modelo son records, sin setters. Cada código es un record que comprueba su formato al crearse, como `CodigoProvincia`.
- El caso de uso y el `ModuleImpl` reciben el código como texto y crean el value object; de ahí hacia dentro no viaja como `String` hasta el DAO.
- Las reglas de negocio y las ausencias se expresan mediante `BusinessException` y `ResourceNotFoundException`. Los conflictos de unicidad y de dependencias usan `ConflictoUnicidadException` y `ConflictoDependenciasException`, con los datos que identifica el handler (ADR-02 de [comun/ADR.md](../comun/ADR.md)). El mensaje lo lee el usuario.
- `Municipio` no guarda su provincia. Cuando hace falta también el nombre de la provincia, o la comunidad del municipio (que sale de su provincia, como en `GET /api/municipios/{codigo}`), se usa `MunicipioConProvincia`. `MunicipioCompleto` lleva además el nombre de la comunidad, y es lo que devuelven el listado y las escrituras.

### Nombres territoriales

`NombreTerritorial` de `/backend/src/main/java/es/mestral/proveedores/territorios/internal/domain/model/` concentra las conversiones entre nombre natural y nombre INE. Los records de dominio reciben el nombre natural y verifican que sea obligatorio y que ambas formas quepan en 100 caracteres. La regla reconoce una lista de prefijos y las excepciones de topónimos, conservando escritura y variantes. `NombreTerritorialTest` comprueba la ida y vuelta exacta sobre los 8.203 nombres de la migración original.

`aIne()` junta además cada letra con su tilde (forma NFC). Si llegan como dos caracteres, MariaDB tomaría esa ñ por una n y las búsquedas no encontrarían el nombre.

Los `EntityMapper` convierten con `aNatural()` al llevar las entidades de persistencia al modelo y con `aIne()` al preparar las entidades para escribir. Los `ResponseMapper` y los DTO del módulo público reciben el nombre natural del modelo. Así la API y los consumidores usan la misma representación. El `MunicipioEntityMapper` guarda también el [nombre natural](datos.md#el-nombre-natural-de-los-municipios), que sirve para buscar.

## Persistencia

- Las consultas son JPQL y están solo en los `DaoImpl`. El orden de las listas territoriales lo pone la consulta sobre el nombre INE almacenado.
- Los recuentos de un listado salen en la misma consulta agregada que sus filas, sin una consulta por fila, como en `ComunidadDaoImpl` y `ProvinciaDaoImpl`. Las uniones izquierdas incluyen los territorios vacíos, y en comunidades `count(distinct p.codigo)` cuenta cada provincia una sola vez. El repositorio devuelve un modelo propio, `ComunidadConRecuentos` o `ProvinciaConRecuento`.
- Las entidades no salen de `persistence`: el `RepositoryImpl` las convierte con su `EntityMapper`.
- **Cada clave ajena es una relación con la entidad a la que apunta**, no un campo con su código: `@ManyToOne(fetch = FetchType.LAZY, optional = false)` con `@JoinColumn(name = "…_codigo", nullable = false)`, como `provincia` en `MunicipioEntity` y `comunidad` en `ProvinciaEntity`. Así las consultas navegan por ella (`p.comunidad.codigo`, `join fetch m.provincia p join fetch p.comunidad`) y el `EntityMapper` saca el código de la entidad relacionada (`entity.getComunidad().getCodigo()`). Un `String comunidadAutonomaCodigo` en la entidad no se hace.
- Las relaciones son `LAZY`. Si hace falta el dato relacionado, la consulta lo trae con `join fetch`.

Las tablas y las migraciones están en [Datos](datos.md).

### Buscar y paginar

`GET /api/municipios` es el ejemplo. Se busca, se filtra, se cuenta y se pagina en MariaDB, sin traer a Java las filas que no se van a enseñar.

- **Los criterios están en un solo método del DAO**, `MunicipioDaoImpl.consultar`, que usan la cuenta y el listado. Así el total es siempre el de las filas que se listan.
- **El orden acaba en el código.** Hay municipios con el mismo nombre en distintas provincias, y sin ese desempate uno podría salir en dos páginas.
- **Lo que se busca es literal.** `PatronLike` escapa con `!` los comodines de `LIKE`, y la consulta lleva `escape '!'`. Las mayúsculas, las tildes y la ñ las resuelve la collation de la columna.
- `ConsultaMunicipios` reúne la búsqueda, los filtros y la página, y fija el tamaño en `TAMANO`. Una búsqueda en blanco es no buscar; las demás conservan sus espacios y se pasan a NFC, como los nombres.
- Una página posterior a la última sale vacía, con su total. El repositorio cuenta antes y, en ese caso, no pide las filas.

### Transacciones de escritura

Los métodos de escritura de los `ServiceImpl` de territorios declaran `@Transactional(isolation = Isolation.READ_COMMITTED)`. Las comprobaciones de unicidad permiten informar de conflictos con el campo correspondiente, y las restricciones de la base de datos garantizan la unicidad ante peticiones simultáneas. MariaDB bajo `REPEATABLE_READ` puede producir el error 1020 (`Record has changed since last read`) si otra transacción inserta un registro tras la comprobación de unicidad. Con `READ_COMMITTED`, las altas concurrentes se resuelven mediante las restricciones únicas y el handler devuelve el 409 correspondiente.

Para editar o borrar se toma un bloqueo `PESSIMISTIC_WRITE` del territorio antes de las comprobaciones. En el borrado, los dependientes se cuentan después de obtener el bloqueo, y este se mantiene hasta el fin de la transacción. La clave ajena restrictiva protege también la relación.

Al crear o editar una provincia o un municipio se bloquea además el territorio que lo recibe, para que no se pueda borrar mientras tanto. **El orden es siempre comunidad, provincia y municipio**: con órdenes distintos, dos escrituras podrían esperarse la una a la otra. El territorio de origen no se bloquea, porque perder uno de los suyos nunca impide su borrado. Por eso dos traslados cruzados tampoco se esperan.

Las escrituras ejecutan `flush()` dentro del DAO, que captura ahí la `ConstraintViolationException`. Cada `DaoImpl` declara su `RestriccionesUnicidad`, con el nombre de la restricción del nombre, y esta la traduce al conflicto del campo `codigo` o `nombre`.

#### Trasladar un municipio

Un municipio puede pasar a otra provincia con otro código (ADR-02 de [dominio/ADR.md](../dominio/ADR.md)). Como el código es la clave primaria y JPA no deja cambiar el `@Id` de una entidad, `MunicipioDaoImpl.trasladar` crea el de destino y borra el de origen en la misma transacción. Si algo falla, se deshace todo y el municipio sigue donde estaba.

- `MunicipioServiceImpl.editar` decide qué se hace según el código que llega: con el mismo, cambia el nombre; con uno de otra provincia, traslada; con otro de la misma provincia, lanza `CambioCodigoMunicipioException`.
- La provincia nunca llega aparte: es la del código, y así no pueden contradecirse.
- El código y el nombre se comprueban en la provincia de destino, igual que en un alta. Dos municipios no pueden intercambiar sus códigos, porque cada uno está ocupado hasta que el otro se va.
- **Una tabla que apunte a `municipio` impedirá borrar el de origen**, y con él el traslado. Al añadirla hay que decidir qué pasa con sus filas.

## Nombres

Los nombres del negocio y los verbos van en español, y los sufijos técnicos van en inglés: `ListarMunicipiosUseCase`, `InvalidCodigoProvinciaException`. Un caso de uso tiene un solo método público, `ejecutar`.

## Anotaciones

| Anotación | Dónde |
|---|---|
| `@RestController` | Controllers |
| `@Component` | Casos de uso, `ModuleImpl` y todos los mappers |
| `@Service` y `@Transactional(readOnly = true)` | `ServiceImpl`, en la clase |
| `@Transactional(isolation = Isolation.READ_COMMITTED)` | Métodos de escritura de los `ServiceImpl` |
| `@Repository` | `RepositoryImpl` y `DaoImpl` |

Las dependencias entran por el constructor, salvo el `EntityManager`, que lleva `@PersistenceContext`.

## Los tests que lo vigilan

- **`ModulosTest`** (Spring Modulith): cada módulo usa de otro solo lo público, solo si lo ha declarado, y sin ciclos.
- **`ArquitecturaArchTest`** (ArchUnit): las capas, las cadenas y el paquete de cada sufijo, menos los de `ResponseMapper`, `Module` y `ModuleImpl`. Buscan por paquete y por nombre, así que un módulo nuevo queda vigilado sin tocarlas. El mensaje de cada regla dice por qué existe: si falla, se cambia el código, no la regla.

Al probar un controller con `@WebMvcTest`, el caso de uso se simula con `@MockitoBean` y el `ResponseMapper` de verdad se añade con `@Import`, porque `@WebMvcTest` no carga los `@Component`.

## Añadir un módulo

1. Crear el paquete con su `package-info.java` y su `@ApplicationModule`. Si usa los DTO de otro módulo, se declaran aparte: `{ "comun", "territorios", "territorios::dto" }`. Solo con `"territorios"`, `ModulosTest` falla.
2. Si otros módulos lo van a usar, crear su `XModule` y su `dto/`, con `@NamedInterface("dto")` en el `package-info.java` de `dto/`.
3. Si tiene endpoints, añadir su ejecución del generador en `/backend/pom.xml` ([API](../comun/api.md#añadir-un-endpoint)).
4. Crear las tablas en una migración nueva ([Datos](datos.md#cambiar-la-base-de-datos)).
