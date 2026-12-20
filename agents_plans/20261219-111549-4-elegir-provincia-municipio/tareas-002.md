---
description: Contrato OpenAPI, módulos comun y territorios y tests de arquitectura; los dos GET de provincias y municipios funcionan.
---

# Fase 2 · API de territorios

Al acabar, `GET /api/provincias` y `GET /api/provincias/{codigo}/municipios` responden según el contrato, y los tests fallan si alguien se sale de la arquitectura.

Cada tarea deja `./mvnw test` en verde. Los paquetes, los nombres y las anotaciones son los de «1. Backend» del diseño.

- [✅] **Contrato y generación.** Seguir «2. Contrato y generación» del diseño.
  - Escribir `backend/src/main/resources/openapi.yaml`, con `x-pattern-message` en el código de provincia y sin 422 en los dos GET.
  - Añadir al `pom.xml` `spring-boot-starter-validation` y el plugin, con la configuración del diseño.
  - Hecho si `./mvnw clean package` genera `ProvinciasApi`, `MunicipiosApi`, `ProvinciaResponse` y `MunicipioResponse` en los paquetes del módulo, si no genera ninguna clase `Problema` y si `target/` sigue fuera de git.

- [✅] **Módulo `comun`.** Crear `BusinessException`, `ResourceNotFoundException` y, en `internal/`, `GlobalExceptionHandler`, según «3. Errores» del diseño. Añadir al `pom.xml` `spring-modulith-bom` y sus dos dependencias, y poner `@ApplicationModule` en el `package-info.java` del módulo. Hecho si compila; sus tests llegan con los controllers.

- [✅] **Dominio de `territorios`.** Crear los `package-info.java` del módulo y de `dto/`, los tres value objects, `Provincia`, `Municipio`, las excepciones y las interfaces de los repositorios. Escribir primero los tests de los value objects, sin framework ni mocks: válidos, `null`, vacío, longitud incorrecta, letras y, en `CodigoMunicipio`, la provincia que deduce. Hecho si pasan y nada de `domain` importa `jakarta`.

- [✅] **Persistencia.** Crear las entidades JPA (sin setters), los DAO con `EntityManager` y JPQL, los `EntityMapper` y los `RepositoryImpl`. Las listas salen ordenadas por nombre. Para `buscarMunicipio`, la provincia se trae con `join fetch`. Nada de `JpaRepository`. Escribir los tests de los dos `EntityMapper`, sin Spring. Hecho si pasan. Las consultas se comprueban al final de la fase, con la base de datos real.

- [✅] **Servicios y API pública.** Crear `ProvinciaService` y `MunicipioService` con sus `Impl`, `MunicipioResumen`, `TerritoriosModule` y `TerritoriosModuleImpl`. Tests con Mockito: `ProvinciaServiceImplTest`, `MunicipioServiceImplTest` (también la provincia que no existe, que lanza `ProvinciaNotFoundException`) y `TerritoriosModuleImplTest` (municipio que existe, que no existe y mal formado).

- [✅] **Casos de uso y controllers.** Crear los dos casos de uso, los dos controllers, que implementan las interfaces generadas, y los dos `ResponseMapper`.
  - Tests de los `ResponseMapper`, sin Spring.
  - `ProvinciaControllerTest` y `MunicipioControllerTest`, con `@WebMvcTest` y el caso de uso simulado: 200 con su JSON, 400 con `errors` y 404. No repiten los casos de los value objects.
  - `GlobalExceptionHandlerTest`: el caso de uso simulado lanza una `BusinessException` y sale un 422 con `ProblemDetail`.
  - **Comprobar el mensaje del 400**: con `4x`, `errors` trae «El código de provincia son dos cifras» y no la expresión regular. Si el generador no usa `x-pattern-message`, poner el mensaje en `ValidationMessages.properties`, como dice el diseño; entonces el texto es general y el test comprueba ese. Decir en el resultado de la tarea qué vía ha quedado.

- [✅] **Tests de arquitectura.** Añadir `archunit-junit5` y escribir `ModulosTest` y `ArquitecturaArchTest`, con todas las reglas de «7. Tests» del diseño, también las de la cadena entera (casos de uso sin repositorios ni persistencia; servicios sin DAO ni entidades). Cada regla dice en su descripción qué comprueba y por qué. `HolaController` se borra en la tarea siguiente: si una regla lo señala, se hacen las dos seguidas. Hecho si cada regla se ha visto fallar rompiéndola a propósito y todo se ha dejado como estaba.

- [✅] **Quitar `HolaController`.** Borrarlo. En el frontend, `App` deja de pedir `/api/hola` y enseña solo «Mestral Fusta» en la barra, con su test al día; la pantalla de verdad llega en la fase 3. En `devops-desktop.sh`, `deploy` y `status` preguntan a `/api/provincias`. Hecho si no queda ninguna mención a `/api/hola` en el código.

- [✅] **Comprobar que todo funciona.** `./mvnw test` pasa con la base de datos parada, y `npx ng test --watch=false` también. Después, `deploy`, `status` con tres ✓ y, por `http://localhost:4204`:
  - `/api/provincias`: 52, ordenadas por nombre, con «Ávila» entre «Asturias» y «Badajoz».
  - `/api/provincias/46/municipios`: 266, con el 46250, València.
  - `/api/provincias/4x/municipios`: 400 con `errors` en español.
  - `/api/provincias/99/municipios`: 404 con `ProblemDetail`.

- [✅] **Actualizar la wiki** con el skill `k-wiki`: las páginas de la fase 2 de la tabla «Documentación» de [tareas.md](tareas.md#documentación). `back/arquitectura.md` empieza con lo que manda sobre la skill `java-spring-framework`. `comun/api.md` cuenta la vía que haya quedado para el mensaje del 400.
