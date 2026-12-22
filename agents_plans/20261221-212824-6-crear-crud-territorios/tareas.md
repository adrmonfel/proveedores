---
description: CRUD de comunidades autónomas, provincias y municipios en tres fases con componentes comunes y verificación independiente.
---

# CRUD de territorios · Issue 6

## Intención

Los trabajadores de Mestral Fusta necesitan mantener las tablas de territorios desde el panel de la aplicación. Hoy la aplicación carga los datos oficiales y permite elegir un municipio, pero carece de pantallas de mantenimiento. El CRUD debe permitir altas, cambios y bajas respetando las relaciones entre territorios, presentar los nombres como se escriben normalmente y facilitar la navegación por la jerarquía territorial.

Se desarrollará en tres fases acumulativas. Cada una queda desplegada, verificada y presentable por sí sola. Al terminar cada fase, presentar sus resultados al usuario y esperar su decisión de continuar o detenerse antes de iniciar la siguiente. La aplicación del plan no autoriza por sí sola la integración en la rama principal de desarrollo.

## Contexto

- `docs/provincias-municipios.txt` y `docs/enunciado-proveedores.txt` son las fuentes de requisitos. Las decisiones explícitas de este issue prevalecen para el mantenimiento: tres páginas de listado, formulario en modal, código fuera de las tablas, posibilidad de traslado de municipio a otra provincia con nuevo código y borrado de municipio siempre permitido en la aplicación actual. Las direcciones aún no existen. Los documentos originales se conservan como copias sin modificar.
- `backend/src/main/resources/db/migration/V1__crear_territorios.sql` y los tres CSV de `backend/datos-ine/` contienen los datos a 1 de enero de 2026: 19 comunidades, 52 provincias y 8.132 municipios. Las claves primarias son los códigos de texto, las claves ajenas son restrictivas y la collation de MariaDB es `utf8mb4_uca1400_spanish_ai_ci`. Los nombres admiten hasta 100 caracteres en el esquema y carecen de restricciones de unicidad. Las migraciones aplicadas son inmutables.
- El backend sigue las cadenas Controller → UseCase → Service → Repository → Dao y Module → ModuleImpl → Service. Los records de dominio y sus value objects viven en `territorios/internal/domain`; las consultas JPQL y el `EntityManager` quedan en `DaoImpl`. Véanse `agents_wiki/back/arquitectura.md`, `back/datos.md` y `back/ADR.md`.
- El contrato `backend/src/main/resources/openapi.yaml` genera interfaces y DTO Java mediante `backend/pom.xml` y tipos TypeScript mediante `npm run api:tipos`. `GlobalExceptionHandler`, en `comun/internal`, traduce excepciones a `ProblemDetail`. Actualmente solo personaliza 400, 404 y 422. Véanse `agents_wiki/comun/api.md` y `comun/ADR.md`.
- El frontend carga sus páginas en diferido desde `features/territorio/paginas/territorio.routes.ts`. `MainLayout` ya incluye el contenedor `l-contenido`, barra lateral y estilos de navegación. La página `/territorios` es el selector de muestra y actualmente es también la página inicial. `shared/ui/componentes/autocompletado` filtra en el navegador; `shared/common/nombre-natural` convierte los nombres al mostrar el resultado de la elección. Véanse `agents_wiki/front/arquitectura.md`, `front/estilos.md` y `front/ADR.md`.
- La exploración de los CSV comprobó que la conversión recíproca es viable mediante una lista explícita de artículos y otros prefijos del INE, operando por cada parte separada por `/` y conservando mayúsculas y apóstrofos. El caso `Os de Balaguer` (25156) necesita conservarse como está: Os forma parte del topónimo. `Blancos, Os` sí lleva artículo. También se conservan las enumeraciones con coma de Castell d'Aro, Platja d'Aro i s'Agaró (17048), Saus, Camallera i Llampaies (17187) y Cruïlles, Monells i Sant Sadurní de l'Heura (17901). La exploración de solo lectura obtuvo cero discrepancias de ida y vuelta sobre los 8.203 nombres al aplicar estas reglas. La comprobación de unicidad normalizada de los CSV tampoco detectó duplicados en sus ámbitos; la restricción real se comprobará en MariaDB.
- `devops-desktop.sh deploy` ejecuta todos los tests del backend con `./mvnw clean package`. Cada fase termina con `deploy`, que cuenta como su batería de backend, y con la redacción y ejecución en esa fase de sus pruebas de API y e2e. Los e2e se escriben recorriendo primero la aplicación real y se comprueba que fallan cuando se rompe lo que prueban. Se ejecutan además los e2e existentes de Elegir municipio que puedan verse afectados. Las fases 1 y 2 ejecutan únicamente los specs afectados de frontend; la batería completa de frontend se reserva para el cierre de la fase 3. Véase `agents_wiki/comun/tests.md`.

## Fases

1. [Piezas comunes y comunidades autónomas](tareas-001.md). Establece el contrato de nombres, errores y paginación, los componentes comunes y el CRUD de comunidades. El selector sigue disponible con nombres naturales.
2. [Provincias](tareas-002.md). Añade el CRUD de provincias, su cambio de comunidad y el enlace operativo desde comunidades.
3. [Municipios](tareas-003.md). Añade el CRUD, el traslado, búsqueda y paginación en MariaDB, todos los enlaces restantes, su verificación y la batería completa final del frontend y de la aplicación.

## Decisiones

### Navegación y listados

- Barra lateral «Territorios»: Comunidades autónomas, Provincias, Municipios y Elegir municipio, en ese orden. Las páginas de listado se incorporan según su fase; la página de inicio pasa a ser Comunidades autónomas en la primera. Se conserva `/territorios` para Elegir municipio y se incorporan las rutas hijas `/territorios/comunidades`, `/territorios/provincias` y `/territorios/municipios`, siguiendo la carga diferida existente.
- Cada listado usa el contenedor común con título y botón primario de alta a la derecha, fuera de la tarjeta. La tabla se incluye en una tarjeta reutilizable. Las columnas son Nombre · Provincias · Municipios para comunidades, Nombre · Comunidad · Municipios para provincias y Nombre · Provincia · Comunidad para municipios. El nombre tiene peso tipográfico y color grafito; la información secundaria queda desenfatizada. El código se muestra exclusivamente dentro del formulario.
- Los recuentos enlazan a provincias por `?comunidad=…` y a municipios por `?comunidad=…` o `?provincia=…`, según el origen. Cada filtro activo es visible encima de la tabla y se puede retirar mediante una ✕. Durante las fases previas a la existencia de un listado, los recuentos se muestran como números y los enlaces se activan al incorporarlo. Lo mismo se aplica al enlace de dependientes en el modal de borrado bloqueado.
- Municipios se pagina en el servidor, en MariaDB, de 20 en 20, con intervalo y total en formato español (`1–20 de 8.132`) y controles Anterior y Siguiente. El buscador aplica a la forma natural mostrada la misma comparación que el autocompletado: subcadena sin distinguir mayúsculas o acentos y con ñ como letra propia. Al combinar búsqueda y filtros, el total corresponde a todos los criterios. Si no hay coincidencias, se muestra `Ningún municipio coincide con "…"` y un enlace para borrar la búsqueda. Los resultados vacíos sin búsqueda también tienen un estado vacío apropiado.

### Nombres y códigos

- Los tres listados y el selector se ordenan por el nombre en forma INE con la collation española de la base de datos. Se muestran en forma natural. Los nombres oficiales, incluidas variantes separadas por `/`, conservan su escritura. En los listados paginados se desempata por código para estabilizar el orden entre páginas.
- La conversión de nombres es una regla única del dominio del backend. La API y los DTO que exponen nombres a consumidores presentan la forma natural. El nombre canónico persistido y empleado para ordenar es el INE. La búsqueda de municipios en MariaDB usa además una columna derivada con el nombre natural, rellenada tanto para las filas existentes como para las altas, cambios de nombre y traslados mediante la misma regla del dominio. No se replica la conversión en SQL.
- Se prueban las dos conversiones sobre los 8.203 territorios reales: INE → natural → INE recupera exactamente el original. La implementación cubre los artículos castellanos, gallegos y catalanes presentes en los datos y las denominaciones `Illes`, `Principado de`, `Comunidad de`, `Región de` y `Comunidad Foral de`. Se elimina `nombreNatural` del frontend y se adapta el selector.
- Códigos de texto: 2 cifras para comunidades y provincias; 5 para municipios, compuestas por el prefijo provincial fijo y 3 cifras. Son introducidos en el alta. Durante una edición permanecen visibles y de solo lectura, con la excepción del municipio que cambia de provincia: se actualiza el prefijo y se exigen las tres cifras de destino. Por ejemplo, Gátova pasó de Castellón a Valencia en 1995 y hoy tiene el código 46902. Se mantiene la clave primaria natural, sin introducir identificadores generados. Una provincia puede cambiar de comunidad. La comunidad de un municipio se deduce de su provincia.
- Los nombres son obligatorios. Se validan formato, pertenencia y unicidad en backend, además de la validación del formulario. Código y nombre únicos en toda España para comunidades y provincias (cada tipo tiene su propio ámbito); para municipios, nombre único en su provincia y código completo único por su prefijo y sufijo. La unicidad de los nombres usa la comparación española existente de MariaDB, sin distinguir caso ni acentos y distinguiendo ñ. Se aplican las restricciones de unicidad también en los traslados y se protege la integridad ante operaciones concurrentes.
- Se puede borrar una comunidad únicamente si carece de provincias, una provincia únicamente si carece de municipios y un municipio siempre. El backend devuelve 409 para un conflicto de unicidad o dependencia, con datos estructurados que permiten señalar el campo o describir el bloqueo. Se conserva `ProblemDetail` como formato de error.

### Formularios y confirmaciones

- Los formularios pequeños se abren en un `MatDialog` sobre el listado; los grandes ocupan una página. Se comparte un marco de diálogo con título, contenido, acciones en el borde inferior y vistas de confirmación. Cada entidad tiene su componente de formulario específico. En móvil el modal ocupa toda la pantalla; fondo oscurecido con difuminado sutil y sombra nivel 5. Se usan el sistema de diseño, Signal Forms y los overrides públicos de Material.
- Un clic sobre una fila abre su edición. El botón «Nueva comunidad autónoma», «Nueva provincia» o «Nuevo municipio» abre el mismo modal en modo creación. El modal de edición incluye Borrar a la izquierda, peligroso terciario; Cancelar terciario y Guardar primario a la derecha. El de creación contiene Cancelar y Guardar.
- Borrar cambia la vista del mismo diálogo a `¿Borrar X?` y `No se puede deshacer`, con Cancelar (vuelve a editar) y Borrar (primario peligroso rojo). Si hay dependientes se muestra `X no se puede borrar porque tiene N provincias/municipios`, enlace al listado correspondiente cuando exista y Volver. Se utiliza el 409 y sus datos para manejar un bloqueo detectado por el servidor, incluso si antes la tabla mostraba cero dependientes. El enlace de dependientes, si hay cambios sin guardar, abre la confirmación de descarte y navega únicamente al confirmar.
- Cancelar, Esc o pulsar fuera cierran el modal si el formulario está intacto. Si hay cambios, cambian su contenido a `Tienes cambios sin guardar`, con Seguir editando y Descartar cambios. Volver conserva los valores del formulario. Toda confirmación ocurre dentro del mismo diálogo, con el estado del formulario preservado. Las mutaciones pendientes se protegen frente a envíos repetidos; un error mantiene abierto el diálogo y permite corregir y reintentar.
- Tras guardar o borrar, se cierra el diálogo, se actualiza la tabla y se muestra brevemente un `MatSnackBar` con icono y color de éxito, por ejemplo `Provincia guardada` o `Municipio borrado`. Los conflictos de unicidad se muestran en el campo que indica el backend.

### Piezas comunes y verificación

- El módulo `comun` ofrece un tipo común de respuesta paginada con `elementos`, `total`, `pagina` y `tamano`, con semántica documentada en el contrato. La tarjeta de tabla frontend reutilizable presenta contenido tabular, búsqueda, estado vacío y paginación cuando corresponda, sin dependencias de negocio. La página usuaria conserva el estado de su consulta, filtros y operaciones CRUD.
- Durante la implementación de cada fase se ejecutan las pruebas afectadas. Al cierre de cada fase ejecutar desde Git Bash `./devops-desktop.sh deploy`. Su `./mvnw clean package` cuenta como la batería completa del backend de esa fase. Con la aplicación arrancada, escribir y ejecutar las pruebas de API y e2e propias de esa fase y ejecutar los e2e existentes de Elegir municipio afectados. Los e2e se redactan y se comprueba que fallan al romper lo que verifican, según `agents_wiki/comun/tests.md`, y se restaura la aplicación. En frontend se usan dos trabajadores de Vitest (`VITEST_MAX_WORKERS=2`), con `--include` para los specs afectados en las fases 1 y 2. La batería completa de frontend se ejecuta una sola vez, al final de la fase 3, que conserva también la verificación completa de API y e2e del conjunto. Cada cierre incluye comprobación visual en escritorio y móvil, limpieza de datos temporales de pruebas y actualización de wiki, con la aplicación disponible para presentar. Si un problema no se resuelve en un intento, detener la aplicación del plan e informar de la causa conocida, lo probado y lo pendiente. No integrar automáticamente.

## Documentación

Se actualiza la wiki al cerrar cada fase, aplicando `k-wiki` y dejando constancia del estado implementado en ese momento. Las descripciones del índice y los ADR se mantienen coherentes con el código.

### Fase 1

- `agents_wiki/index.md`: CRUD de comunidades, nueva página inicial y selector de municipio todavía disponible.
- `agents_wiki/dominio/territorios.md`: forma INE almacenada y natural presentada, mantenimiento de comunidades y recuentos, orden del selector. Eliminar la referencia técnica a `nombreNatural` y dejar prevista únicamente la funcionalidad realmente incorporada.
- `agents_wiki/back/arquitectura.md`, `back/datos.md`: regla de nombres de dominio, mapeos y restricciones de unicidad implementadas; respetar migraciones aplicadas.
- `agents_wiki/comun/api.md`, `comun/ADR.md`: formato paginado reusable, extensión de `ProblemDetail` para 409. Actualizar ADR-02 incorporando los conflictos estructurados.
- `agents_wiki/front/arquitectura.md`, `front/estilos.md`: rutas, tarjeta de tabla, marco de diálogo, Signal Forms, mutaciones, validación de errores de servidor, confirmaciones, estilo adaptable y snackbar.
- `agents_wiki/front/ADR.md`: candidata ADR-07 recogida abajo.

### Fase 2

- `agents_wiki/index.md`, `dominio/territorios.md`: mantenimiento de provincias, cambio de comunidad y recuentos y filtros ya disponibles.
- `agents_wiki/back/datos.md`: unicidad de provincias y protección de dependencias.
- `agents_wiki/front/arquitectura.md`, `front/estilos.md`: aplicar y ejemplificar los patrones comunes de listado, filtros y elección de territorio padre, si lo incorporado aporta una convención nueva.

### Fase 3

- `agents_wiki/index.md`, `dominio/territorios.md`: CRUD completo, traslado municipal y código, filtros, búsqueda y paginación, regla de borrado actual y discrepancias expresas con el enunciado.
- `agents_wiki/back/arquitectura.md`, `back/datos.md`: persistencia canónica, campo derivado de búsqueda, migración Java que aplica la regla de dominio y unicidad de municipios. Explicar el cambio de código municipal y la transacción que preserva la relación con provincia.
- `agents_wiki/comun/api.md`: aplicación del formato de paginación y de los conflictos estructurados en el CRUD completo.
- `agents_wiki/front/arquitectura.md`, `front/estilos.md`: paginación y buscador, filtros y modal de municipio, sin duplicar la documentación del patrón común.
- `agents_wiki/dominio/ADR.md`: candidata ADR-02 recogida abajo cuando esté implementado el traslado.

### Texto propuesto de ADR

#### `front/ADR.md`

## ADR-07 · Los formularios pequeños se abren en modal y los grandes en página

**Contexto:** los mantenimientos de territorios tienen pocos campos y se consultan desde listados. Los formularios con más contenido necesitan el espacio de una página.

**Decisión:** los formularios pequeños se abren en un MatDialog con marco común y un componente específico de cada formulario. Los grandes se presentan en una página. Las confirmaciones de borrado y descarte sustituyen la vista dentro del diálogo.

**Alternativas descartadas:** una página para cada formulario pequeño, porque obliga a abandonar el listado al editar; abrir otro diálogo para confirmar, porque superpone ventanas y dificulta conservar el contexto de la edición.

**Consecuencias:** el diálogo comparte título, contenido, acciones y tratamiento adaptable. Los cambios sin guardar requieren confirmación antes de cerrar o navegar. Los formularios de página y de diálogo siguen la jerarquía de acciones del sistema de diseño.

#### `dominio/ADR.md`

## ADR-02 · El municipio puede cambiar de provincia actualizando su código INE

**Contexto:** el enunciado establece que el municipio conserva la provincia y su código, pero existen traslados reales entre provincias, como el de Gátova de Castellón a Valencia en 1995.

**Decisión:** permitir el cambio de provincia del municipio, introduciendo las tres cifras nuevas que completan el prefijo de la provincia de destino. Los códigos de comunidad y provincia se conservan al editar, y el de municipio también mientras permanezca en su provincia. Una provincia puede cambiar de comunidad.

**Alternativas descartadas:** impedir el traslado de municipio por completo, porque impediría representar esos cambios territoriales; asignar claves internas generadas, porque el código INE identifica los territorios en las aplicaciones del proyecto.

**Consecuencias:** el traslado municipal modifica el código y la relación con la provincia en una sola operación, respetando la unicidad en destino. La comunidad se deduce de la provincia. La aplicación actual permite borrar cualquier municipio, ya que el mantenimiento de direcciones todavía no existe. Se conservan las copias del enunciado en `docs/`.

## Descartado

- Conversión de nombres en el frontend, porque las respuestas deben compartir una única representación natural según las reglas del dominio.
- Búsqueda directa sobre el nombre INE, porque una subcadena del nombre natural como `las rozas` no coincidiría con `Rozas de Madrid, Las`.
- Filtrar y paginar en Java todas las filas, porque se ha elegido hacerlo en MariaDB con un nombre natural derivado de la regla de dominio.
- Duplicar en SQL las reglas de conversión para rellenar el campo de búsqueda, porque ambas representaciones deben obtenerse de la misma regla.
- Adelantar listados incompletos de solo lectura en las fases 1 y 2, porque se activarán los enlaces cuando existan sus destinos.
- Navegar desde un modal modificado y descartar sin confirmación, por la protección explícita de cambios.
- Código visible en las tablas y doble diálogo para confirmaciones, por las decisiones de presentación y edición del issue.

## Fuera de alcance

- Direcciones y registro de clientes, así como cualquier política futura de actualización de referencias a municipios cuando existan tablas dependientes.
- Actualización de los datos oficiales a otra fecha y modificación de los documentos originales o de la migración V1.
- Integración de los cambios en la rama principal de desarrollo, que quedará a decisión del usuario al cerrar cualquiera de las fases.
