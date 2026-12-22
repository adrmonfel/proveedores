---
description: "Cómo se cambia la base de datos con Flyway, qué convenciones siguen las tablas, cómo se generan los datos del INE, el nombre natural de los municipios y cómo se protegen la unicidad y las dependencias de los territorios"
---

# Datos

La base de datos es MariaDB. Su esquema lo crean solo las migraciones de Flyway, que se ejecutan al arrancar el backend. Están en `/backend/src/main/resources/db/migration/`, menos las que son [Java](#migraciones-java). Hibernate no crea ni cambia tablas: con `spring.jpa.hibernate.ddl-auto=validate`, el backend no arranca si una entidad no encaja con su tabla.

## Cambiar la base de datos

- Todo cambio, del esquema o de los datos, va en una migración nueva, con el número siguiente.
- **Una migración ya aplicada no se cambia ni se vuelve a generar** (ADR-04 de [ADR.md](ADR.md)). Flyway guarda la suma de comprobación de las SQL y, si el fichero cambia, el backend no arranca.

### Migraciones Java

Una migración es Java solo cuando sus datos salen de una regla del dominio, para no repetirla en SQL. Va en `persistence/migration/` de su módulo, con la numeración común, y es un `@Component` que extiende `BaseJavaMigration`: así Spring Boot se la da a Flyway. El ejemplo es `V5__rellenar_nombre_natural_municipio`.

- Usa la conexión de Flyway, que lleva la transacción: no la cierra ni la confirma. Tampoco usa las entidades ni los DAO.
- **Flyway no guarda su suma de comprobación: si se cambia después de aplicada, nadie avisa.** Las bases de datos que ya la tienen se quedan con el resultado anterior. Lo mismo pasa si cambia la regla del dominio que usa.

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

**El script escribe siempre en `V1`.** Para una actualización del INE no se lanza tal cual: los cambios van en otra `V`, solo con las filas que cambian. Si da de alta municipios o les cambia el nombre, tiene que poner también su [nombre natural](#el-nombre-natural-de-los-municipios) con la regla del dominio.

`MigracionTerritoriosTest` lee el fichero SQL, sin base de datos, y comprueba que están las 19 comunidades, las 52 provincias y los 8.132 municipios. Que la migración se ha ejecutado lo comprueban los [tests de API](../comun/tests.md).

## Nombres territoriales y restricciones

La columna `nombre` de cada tabla conserva la forma oficial INE original o la convertida desde el nombre natural recibido, y es la que manda. Su longitud es de hasta 100 caracteres. La conversión de las nuevas escrituras está en el [dominio del backend](arquitectura.md#nombres-territoriales) y los listados se ordenan sobre esta columna con la collation española.

El nombre es único:

| Tabla | Ámbito | Restricción | Migración |
|---|---|---|---|
| `comunidad_autonoma` | Toda España | `uk_comunidad_autonoma_nombre` | `V2__nombre_unico_comunidad.sql` |
| `provincia` | Toda España | `uk_provincia_nombre` | `V3__nombre_unico_provincia.sql` |
| `municipio` | Su provincia | `uk_municipio_provincia_nombre` | `V6__nombre_unico_municipio.sql` |

La comparación usa `utf8mb4_uca1400_spanish_ai_ci`, igual que la ordenación, con la ñ como letra propia. La clave primaria de código y las claves ajenas restrictivas de V1 siguen siendo las que aseguran la identidad y las relaciones de los territorios.

Las altas y ediciones comprueban la unicidad en su servicio, excluyendo el código propio cuando se edita. Las restricciones garantizan la integridad en operaciones concurrentes, y el DAO traduce las infracciones de la clave primaria o de la restricción del nombre a un conflicto 409 de unicidad. Por eso una restricción de unicidad nueva se declara también en el `DaoImpl` de su tabla.

Una comunidad con provincias o una provincia con municipios no se borra. Lo aseguran las claves ajenas y los bloqueos de la [transacción de escritura](arquitectura.md#transacciones-de-escritura), también si a la vez llega un dependiente nuevo. Un municipio se borra siempre, porque ninguna tabla apunta a la suya. Las pruebas de API comprueban los recuentos oficiales, los conflictos de unicidad por caso y acentos, las escrituras simultáneas y el borrado de una comunidad o de una provincia mientras recibe un territorio.

### El nombre natural de los municipios

`municipio` tiene además `nombre_natural`, el mismo nombre en orden natural. **Solo sirve para buscar**: «las rozas» no es una parte de «Rozas de Madrid, Las». El orden, la unicidad y lo que responde la API salen de `nombre`. Las comunidades y las provincias no la tienen, porque no se buscan en la base de datos.

- **Sale siempre de `nombre`, con la misma regla del dominio.** Los municipios de V1 la recibieron de la migración V5, y los que se escriben, de `MunicipioEntityMapper`. No se calcula en SQL, porque habría dos reglas que mantener iguales.
- Se deriva del nombre INE y no del que escribe el usuario, que puede venir ya en la forma del INE. `MunicipioEntity.setNombres` cambia los dos a la vez.
- **Si cambia la regla de `NombreTerritorial`, hace falta otra migración Java que recalcule la columna.** Si no, los municipios que ya estaban se buscarían por el nombre anterior.
- La columna se crea sin valor en V4, la rellena V5 y la hace obligatoria V6.
