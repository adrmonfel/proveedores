---
description: "Cómo está hecho el backend: qué manda sobre la skill java-spring-framework, módulos, capas, cadenas de llamadas, nombres, anotaciones y cómo se añade un módulo"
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

`comun` es el módulo que usan todos, y no depende de ninguno. Tiene las excepciones de las que heredan las demás y el handler que las convierte en respuestas ([API](../comun/api.md#errores)).

Entre módulos se pasan códigos o identificadores, no objetos del dominio.

## Capas

Dentro de `internal/`:

| Paquete | Qué tiene |
|---|---|
| `controller` | Los controllers y, en `mapper/`, los `ResponseMapper`, que pasan del modelo a los DTO. Aquí caen también las interfaces `…Api` y los DTO generados del contrato |
| `application` | El `ModuleImpl` y, en `usecase/`, un caso de uso por operación de la API |
| `domain` | El modelo, las excepciones, los servicios y las interfaces de los repositorios |
| `persistence` | Los `RepositoryImpl`, los `EntityMapper`, los DAO y las entidades JPA |

Hay dos cadenas de llamadas, y ninguna se salta un paso:

- **Petición HTTP**: Controller → UseCase → Service → Repository → Dao.
- **Desde otro módulo**: Module → ModuleImpl → Service → Repository → Dao.

Un controller no usa ningún `…Module`, y un `ModuleImpl` no usa casos de uso. Los casos de uso tampoco se llaman entre ellos: lo que comparten va en un servicio.

## Dominio

- No usa Jakarta ni Hibernate (ADR-03), ni depende de las otras capas. Las anotaciones de Spring de los servicios sí se admiten.
- El modelo son records, sin setters. Cada código es un record que comprueba su formato al crearse, como `CodigoProvincia`.
- El caso de uso y el `ModuleImpl` reciben el código como texto y crean el value object; de ahí hacia dentro no viaja como `String` hasta el DAO.
- Las excepciones heredan de `BusinessException` o de `ResourceNotFoundException`. Su mensaje lo lee el usuario.
- `Municipio` no guarda su provincia. Cuando hace falta también el nombre de la provincia, o la comunidad del municipio (que sale de su provincia, como en `GET /api/municipios/{codigo}`), se usa `MunicipioConProvincia`.

## Persistencia

- Las consultas son JPQL y están solo en los `DaoImpl`. El orden de las listas lo pone la consulta.
- Las entidades no salen de `persistence`: el `RepositoryImpl` las convierte con su `EntityMapper`.
- **Cada clave ajena es una relación con la entidad a la que apunta**, no un campo con su código: `@ManyToOne(fetch = FetchType.LAZY, optional = false)` con `@JoinColumn(name = "…_codigo", nullable = false)`, como `provincia` en `MunicipioEntity` y `comunidad` en `ProvinciaEntity`. Así las consultas navegan por ella (`p.comunidad.codigo`, `join fetch m.provincia p join fetch p.comunidad`) y el `EntityMapper` saca el código de la entidad relacionada (`entity.getComunidad().getCodigo()`). Un `String comunidadAutonomaCodigo` en la entidad no se hace.
- Las relaciones son `LAZY`. Si hace falta el dato relacionado, la consulta lo trae con `join fetch`.

Las tablas y las migraciones están en [Datos](datos.md).

## Nombres

Los nombres del negocio y los verbos van en español, y los sufijos técnicos y las excepciones, en inglés: `ListarMunicipiosUseCase`, `InvalidCodigoProvinciaException`. Un caso de uso tiene un solo método público, `ejecutar`.

## Anotaciones

| Anotación | Dónde |
|---|---|
| `@RestController` | Controllers |
| `@Component` | Casos de uso, `ModuleImpl` y todos los mappers |
| `@Service` y `@Transactional(readOnly = true)` | `ServiceImpl`, en la clase |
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
