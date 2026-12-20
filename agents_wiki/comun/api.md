---
description: El contrato OpenAPI de la API, qué código se genera de él, cómo se añade un endpoint y qué formato tienen los errores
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
   - Todo `pattern` lleva al lado un `x-pattern-message` (ver [El mensaje del 400](#el-mensaje-del-400)).
2. Añadir el tag y los DTO nuevos a las listas de la `<execution>` de su módulo. Si el módulo no tiene, se copia la de `territorios` y se le cambian el `<id>`, las dos listas y los dos paquetes.
3. Compilar y hacer que el controller implemente la interfaz. Los `@RequestMapping` y las validaciones ya están en ella: no se repiten.
4. Escribir el resto de la cadena, según la [arquitectura del backend](../back/arquitectura.md#capas).

**Nada comprueba al responder que los datos cumplan el contrato**: el contenido de un `ResponseEntity`, que es lo que devuelven las interfaces generadas, no se valida. Por eso el test de cada `ResponseMapper` comprueba todos los campos.

## Errores

Los errores salen como `ProblemDetail`, en `application/problem+json` (ADR-02). En el contrato es el esquema `Problema`. Los crea solo `GlobalExceptionHandler`, del módulo `comun`: los controllers y los módulos se limitan a lanzar la excepción.

| Código | Cuándo | `title` | Qué lo explica |
|---|---|---|---|
| 400 | Un dato no tiene el formato del contrato | Petición no válida | `errors`, una lista de textos `campo: mensaje` |
| 404 | `ResourceNotFoundException` | No encontrado | `detail`, con el mensaje de la excepción |
| 422 | `BusinessException` | Operación no permitida | `detail`, con el mensaje de la excepción |

- `instance` es la ruta de la petición. La rellena el handler, porque Spring no lo hace.
- Los demás errores que detecta Spring MVC, como un 405, también son `ProblemDetail`, pero con los textos de Spring, en inglés.
- Una excepción que no es de ninguno de estos tipos no pasa por el handler.

### El mensaje del 400

El mensaje es el `x-pattern-message` del contrato, que el generador copia en la anotación `@Pattern`. Sin él, el usuario vería la expresión regular.

El campo es el nombre del parámetro **en el método del controller**, no en el contrato. Tienen que ser el mismo: si el contrato dice `codigo` y el método `listarMunicipios(String provincia)`, el error diría `provincia: …`.
