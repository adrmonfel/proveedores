---
description: "Por qué la API sale de OpenAPI, los errores son ProblemDetail con conflictos estructurados, la aplicación se opera con devops-desktop.sh y los tests de aplicación entera van en tests/"
---

# Decisiones comunes

## ADR-01 · La API sale de un contrato OpenAPI escrito a mano

**Contexto:** el backend, el frontend y los tests tienen que estar de acuerdo en las URL, los datos y los errores.
**Decisión:** `backend/src/main/resources/openapi.yaml` es la única fuente. OpenAPI Generator genera las interfaces y los DTO del backend, y `openapi-typescript`, los tipos del frontend. El generador se ejecuta una vez por módulo, para que los DTO queden dentro de él.
**Alternativas descartadas:** generar el contrato desde el código con springdoc: el contrato quedaría ligado al código Java y no se podría acordar antes. Un paquete único con todo lo generado: rompe los límites entre módulos.
**Consecuencias:** todo controller implementa una interfaz generada. Un endpoint nuevo empieza por el contrato. Cada operación declara solo los errores que puede dar.

## ADR-02 · Todos los errores son ProblemDetail

**Contexto:** el frontend necesita un único formato de error. En los mantenimientos debe poder asociar un conflicto de unicidad a un campo y mostrar los dependientes que bloquean un borrado.
**Decisión:** un solo `GlobalExceptionHandler` responde con `ProblemDetail` (RFC 9457). El 400 lleva `errors` si el formato es incorrecto, el 404 indica una ausencia y el 422 corresponde a `BusinessException`. El 409 distingue mediante `tipo` los conflictos de unicidad (con `campo`) y de dependencias (con `dependiente` y `cantidad`). Las rutas de integración añaden el campo `motivo`, que es el que pide el enunciado.
**Alternativas descartadas:** un `ApiError` propio porque duplicaría el formato estándar. Responder solo `{"motivo": …}` en la integración porque habría dos formatos. Explicar un conflicto de unicidad o dependencia únicamente mediante un mensaje porque obligaría al formulario a interpretar texto.
**Consecuencias:** los controllers y módulos lanzan las excepciones correspondientes. El contrato declara este formato y las propiedades estructuradas permiten al formulario señalar el campo duplicado o presentar el bloqueo de borrado (ver [API](api.md#errores)).

## ADR-03 · La aplicación se opera con devops-desktop.sh y cada worktree tiene sus puertos

**Contexto:** se trabaja en varios worktrees a la vez, y con los puertos por defecto chocan.
**Decisión:** `devops-desktop.sh` arranca y para los tres servidores. Solo la base de datos va en Docker. Los puertos salen de un `.env` que `deploy` crea con el número del issue de la rama.
**Alternativas descartadas:** todo en Docker: en desarrollo, cada cambio obligaría a reconstruir imágenes. Puertos fijos, por lo dicho en el contexto. Escribir el `.env` a mano: si se olvida, chocan.
**Consecuencias:** nadie arranca el backend ni el frontend por su cuenta. El backend está listo cuando responde `/api/comunidades`, que comprueba también la base de datos.

## ADR-04 · El build no necesita base de datos, y los tests de la aplicación entera van en tests/

**Contexto:** `deploy` compila con los tests, y hay tests que necesitan la aplicación arrancada.
**Decisión:** `./mvnw test` solo lleva tests unitarios, de controllers con `@WebMvcTest` y de arquitectura. Los de API y los e2e usan Playwright y van en `tests/`, en la raíz, con su propio `package.json`.
**Alternativas descartadas:** Testcontainers, que recomienda la skill `java-spring-framework`: ata el build a Docker. Playwright dentro de `frontend/`: esos tests prueban la aplicación entera, no el frontend, y no dependen de sus paquetes.
**Consecuencias:** lo que depende de la base de datos real, como que la migración se ha ejecutado, se prueba por la API en `test:api`.
