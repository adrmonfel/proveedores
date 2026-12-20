---
description: Cómo se cambia la base de datos con Flyway, qué convenciones siguen las tablas y cómo se generan los datos del INE
---

# Datos

La base de datos es MariaDB. Su esquema lo crean solo las migraciones de Flyway, que están en `/backend/src/main/resources/db/migration/` y se ejecutan al arrancar el backend. Hibernate no crea ni cambia tablas: con `spring.jpa.hibernate.ddl-auto=validate`, el backend no arranca si una entidad no encaja con su tabla.

## Cambiar la base de datos

- Todo cambio, del esquema o de los datos, va en una migración nueva, con el número siguiente: `V2__…sql`.
- **Una migración ya aplicada no se cambia ni se vuelve a generar** (ADR-04 de [ADR.md](ADR.md)). Flyway guarda su suma de comprobación y, si el fichero cambia, el backend no arranca.

## Convenciones de las tablas

Las de `V1__crear_territorios.sql`, que siguen las demás:

- Nombres en español, en singular, en minúsculas y con `_`: `comunidad_autonoma`.
- La clave ajena se llama como la tabla a la que apunta, más `_codigo`: `provincia_codigo`. Su restricción es `fk_<tabla>_<tabla a la que apunta>`.
- Los códigos del INE son `VARCHAR` y clave primaria, sin ningún identificador generado. El porqué está en [Territorios](../dominio/territorios.md).
- Toda columna obligatoria es `NOT NULL`.
- Cada tabla declara `utf8mb4` y `utf8mb4_uca1400_spanish_ai_ci`. Así «Ávila» se ordena con la A, y la ñ va detrás de la n. También hace que las comparaciones de texto no distingan mayúsculas ni tildes.

## Los datos del INE

`V1__crear_territorios.sql` crea las tres tablas de territorios y las carga con un `INSERT` por fila. No se escribe a mano: lo genera `/backend/datos-ine/generar-migracion.mjs`, en Node y sin paquetes, a partir de los CSV de su carpeta.

| CSV | De dónde sale |
|---|---|
| `comunidades.csv` y `provincias.csv` | De los bloques de `/docs/provincias-municipios.txt` |
| `municipios.csv` | De [municipios.zip](https://logongas.es/lib/exe/fetch.php?media=clase:daw:daw-proyecto:aplicaciones:municipios.zip), en la web del curso |

Los CSV y el SQL generado se guardan en git.

**El script escribe siempre en `V1`.** Para una actualización del INE no se lanza tal cual: los cambios van en otra `V`, solo con las filas que cambian.

`MigracionTerritoriosTest` lee el fichero SQL, sin base de datos, y comprueba que están las 19 comunidades, las 52 provincias y los 8.132 municipios. Que la migración se ha ejecutado lo comprueban los [tests de API](../comun/tests.md).
