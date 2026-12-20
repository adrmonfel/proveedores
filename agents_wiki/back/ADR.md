---
description: Por qué el backend es un monolito modular, la persistencia usa JPA con EntityManager, los códigos son value objects y los datos del INE van en una migración V
---

# Decisiones del backend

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
