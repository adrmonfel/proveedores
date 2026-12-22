---
description: "El contrato OpenAPI, la generación de interfaces y tipos, cómo se añade un endpoint, el formato de paginación y los errores estructurados"
---

# API

La API se define en un solo contrato escrito a mano, `/backend/src/main/resources/openapi.yaml` (ADR-01 de [ADR.md](ADR.md)). Ahí se consultan los endpoints que hay, sus datos y sus errores.

## Lo que se genera

Al compilar el backend, OpenAPI Generator crea, dentro de cada módulo, una interfaz `…Api` por cada tag y los DTO. Queda en `/backend/target/generated-sources/openapi`: no se edita ni se guarda en git. Si el IDE no encuentra esas clases, falta compilar con `./mvnw compile`.

El generador tiene una `<execution>` por módulo en `/backend/pom.xml`, con los tags (`apisToGenerate`), los DTO (`modelsToGenerate`) y los paquetes de ese módulo. Lo que no está en esas listas no se genera.

## Añadir un endpoint

1. Escribir la operación en el contrato:
   - Su tag decide en qué interfaz sale, y su `operationId`, el nombre del método.
   - Declara solo los errores que puede dar. El 422, solo donde haya una regla de negocio que se pueda incumplir.
   - Todo `pattern` lleva al lado un `x-pattern-message`, y el `minimum` de un parámetro, un `x-minimum-message` (ver [El mensaje del 400](#el-mensaje-del-400)).
2. Añadir el tag y los DTO nuevos a las listas de la `<execution>` de su módulo. Si el módulo no tiene, se copia la de `territorios` y se le cambian el `<id>`, las dos listas y los dos paquetes.
3. Compilar y hacer que el controller implemente la interfaz. Los `@RequestMapping` y las validaciones ya están en ella: no se repiten.
4. Escribir el resto de la cadena, según la [arquitectura del backend](../back/arquitectura.md#capas).

**Nada comprueba al responder que los datos cumplan el contrato**: el contenido de un `ResponseEntity`, que es lo que devuelven las interfaces generadas, no se valida. Por eso el test de cada `ResponseMapper` comprueba todos los campos.

## Listados y mutaciones

Los nombres territoriales se reciben y se devuelven en forma natural. Las lecturas de listas territoriales mantienen el orden de la forma INE almacenada. Los códigos son cadenas de texto. `GET /api/comunidades` devuelve la lista completa con sus recuentos, también para el selector y la comprobación de disponibilidad del backend.

Las provincias y los municipios tienen dos listas, una para el mantenimiento y otra para el selector:

| | Mantenimiento | Selector: solo código y nombre |
|---|---|---|
| Provincias | `GET /api/provincias`, con su comunidad y su recuento de municipios. Se filtra con `comunidad` | `GET /api/comunidades/{codigo}/provincias` |
| Municipios | `GET /api/municipios`, con su provincia y su comunidad. [Paginada](#paginación), se filtra con `busqueda`, `comunidad` y `provincia` | `GET /api/provincias/{codigo}/municipios`, completa |

`GET /api/municipios/{codigo}` da un municipio con los códigos de su provincia y de su comunidad.

En el mantenimiento las altas responden 201 con el registro creado, las ediciones 200 con el registro actualizado y las bajas 204. Los datos de alta y edición se definen en esquemas diferentes, porque el código se introduce al crear y se conserva al editar.

**El código de un municipio lleva el de su provincia**, y por eso la provincia no se manda aparte. En `PUT /api/municipios/{codigo}`, la ruta lleva el código actual, y el `codigo` del cuerpo es opcional: solo sirve para [trasladarlo a otra provincia](../dominio/territorios.md#trasladar-un-municipio). Uno distinto de la misma provincia da un 422.

Un código de comunidad o de provincia con formato correcto que no existe da un 404, tanto en un filtro como en el cuerpo de un alta o una edición, y `detail` dice qué falta. Un filtro que existe pero no deja ningún resultado da una lista o una página vacía, también si la comunidad y la provincia de los filtros no se corresponden.

### Paginación

El esquema común `Pagina` de OpenAPI define la representación JSON y cada consulta paginada concreta el tipo de sus elementos. En Java, el módulo `comun` ofrece `Pagina<T>` para transportar este resultado entre las capas.

| Campo | Significado |
|---|---|
| `elementos` | Elementos que caben en la página solicitada |
| `total` | Número total de elementos que cumplen los criterios de la consulta |
| `pagina` | Número de página solicitado, empezando en 1 |
| `tamano` | Número máximo de elementos por página |

`GET /api/municipios` es el ejemplo, con 20 por página. La página se pide con `pagina`; sin él sale la 1. El tamaño no se puede elegir.

Una página sin resultados lleva `elementos` vacío, también si se pide una posterior a la última: no es un error. La última puede contener menos elementos que `tamano`. El total corresponde al conjunto de la consulta, con su búsqueda y filtros aplicados.

El esquema de una página concreta une con `allOf` sus `elementos` y `Pagina`, como `PaginaMunicipiosResponse`. **`Pagina` va la última**: si va delante, TypeScript no sabe de qué tipo es cada elemento al recorrerlos.

## Errores

Los errores salen como `ProblemDetail`, en `application/problem+json` (ADR-02). En el contrato el esquema común es `Problema`, con las propiedades específicas de `ProblemaConflicto` para el 409. Los crea solo `GlobalExceptionHandler`, del módulo `comun`: los controllers y los módulos se limitan a lanzar la excepción.

| Código | Cuándo | `title` | Qué lo explica |
|---|---|---|---|
| 400 | Un dato no tiene el formato del contrato | Petición no válida | `errors`, una lista de textos `campo: mensaje` |
| 404 | `ResourceNotFoundException` | No encontrado | `detail`, con el mensaje de la excepción |
| 409 | `ConflictoUnicidadException` o `ConflictoDependenciasException` | Conflicto | `detail` y propiedades estructuradas según `tipo` |
| 422 | `BusinessException` | Operación no permitida | `detail`, con el mensaje de la excepción |

- `instance` es la ruta de la petición. La rellena el handler, porque Spring no lo hace.
- Los demás errores que detecta Spring MVC también son `ProblemDetail`, pero con los textos de Spring, en inglés. Pasa con un 405 y con un parámetro de otro tipo, como `pagina=abc`: ese 400 no lleva `errors`.
- Una excepción que no es de ninguno de estos tipos no pasa por el handler.

### El mensaje del 409

- Cuando un valor ya está en uso, `tipo` es `unicidad` y `campo` contiene `codigo` o `nombre`. El formulario puede asociar el mensaje `detail` al campo correspondiente.
- Cuando hay dependientes que impiden un borrado, `tipo` es `dependencias`, `dependiente` indica su clase (`provincias` o `municipios`) y `cantidad` indica cuántos hay. El formulario puede mostrar el bloqueo y sus dependientes con esos datos. Borrar un municipio no da nunca un 409, porque nada depende de él.

El 409 utiliza `application/problem+json` y los campos comunes de `Problema`.

### El mensaje del 400

El mensaje es el `x-pattern-message` del contrato, que el generador copia en la anotación `@Pattern`. Sin él, el usuario vería la expresión regular. `x-minimum-message` hace lo mismo con `@Min`.

El campo es el nombre del parámetro **en el método del controller**, no en el contrato. Tienen que ser el mismo: si el contrato dice `codigo` y el método `listarMunicipios(String provincia)`, el error diría `provincia: …`.
