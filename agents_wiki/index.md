# Wiki de proveedores

Aplicación con la que Mestral Fusta vende materiales (tableros, herrajes, barnices…) a fábricas de muebles. La usan las fábricas, que son los clientes, y los trabajadores de la empresa. Es un proyecto de 2º de DAW; lo que tiene que hacer está en `/docs/enunciado-proveedores.txt` y `/docs/requisitos-no-funcionales.txt`.

Tiene tres piezas:

- `/backend/`: Spring Boot 4 con Java 25 y Maven, dividido en módulos. Flyway crea y carga la base de datos.
- `/frontend/`: Angular 22 con Angular Material y Signal Forms.
- La base de datos: MariaDB 11, en Docker (`/compose.yaml`).

Además, `/tests/` tiene los tests de Playwright, que prueban la aplicación entera.

La aplicación trae cargados los datos de comunidades, provincias y municipios del INE y permite arrancar las tres piezas con una sola orden. Los trabajadores mantienen los tres territorios, cada uno en su página: comunidades autónomas (`/territorios/comunidades`, la inicial), provincias (`/territorios/provincias`) y municipios (`/territorios/municipios`). Pueden darlos de alta, editarlos y borrar los que no tienen otros dentro. Una provincia puede cambiar de comunidad, y un municipio, de provincia. Los recuentos de un listado llevan al siguiente ya filtrado, y el de municipios tiene buscador y páginas. El frontend tiene un sistema de diseño propio con Manrope local, marco de navegación adaptable y formularios pequeños en diálogo. Desde «Elegir municipio» (`/territorios`) sigue disponible el selector de muestra con comunidad autónoma, provincia y municipio.

Esta wiki documenta qué significan los conceptos del negocio, cómo está hecha cada pieza, cómo se arranca y se prueba, y por qué se ha decidido así.

## Dominio

- [Glosario](dominio/glosario.md) — Las palabras de los territorios (comunidad, provincia, municipio, código del INE y traslado) y qué significan
- [Territorios](dominio/territorios.md) — Qué son los territorios, sus códigos y nombres, su mantenimiento, el traslado de un municipio, en qué no se sigue el enunciado, las direcciones y la selección de municipio
- [Decisiones del dominio](dominio/ADR.md) — Por qué la comunidad autónoma se elige y por qué un municipio puede cambiar de provincia, aunque los documentos del proyecto digan que no

## Back

- [Arquitectura del backend](back/arquitectura.md) — Cómo está hecho el backend: qué manda sobre la skill java-spring-framework, módulos, capas, modelo, nombres territoriales, búsqueda y paginación, transacciones, traslado de un municipio y cómo se añade un módulo
- [Datos](back/datos.md) — Cómo se cambia la base de datos con Flyway, qué convenciones siguen las tablas, cómo se generan los datos del INE, el nombre natural de los municipios y cómo se protegen la unicidad y las dependencias de los territorios
- [Decisiones del backend](back/ADR.md) — Por qué el backend es un monolito modular, la persistencia usa JPA con EntityManager, los códigos son value objects y los datos del INE van en una migración V

## Front

- [Arquitectura del frontend](front/arquitectura.md) — Cómo está hecho el frontend: carpetas, marco común, rutas, peticiones, tipos del contrato, listados con filtros, búsqueda y páginas, diálogos, Signal Forms, selección de municipio y pruebas
- [Estilos](front/estilos.md) — Sistema de diseño, tokens, jerarquía visual, tarjetas y listados, formularios, diálogos y avisos, marco de páginas y personalización de Material
- [Decisiones del frontend](front/ADR.md) — Por qué se siguen las carpetas y estilos de DIW, el contrato de tipos, Signal Forms, un único autocompletado, los tokens, las tarjetas independientes y los formularios pequeños en diálogo

## Común

- [API](comun/api.md) — El contrato OpenAPI, la generación de interfaces y tipos, cómo se añade un endpoint, el formato de paginación y los errores estructurados
- [Compilar y arrancar](comun/compilar-y-arrancar.md) — Qué hace cada orden de devops-desktop.sh, qué puertos usa cada worktree, qué se puede poner en el .env, dónde están los logs y qué dice el único README
- [Tests](comun/tests.md) — Qué tests hay, cómo se ejecutan durante las correcciones y al terminar, y cómo se escriben los de API y e2e de Playwright
- [Decisiones comunes](comun/ADR.md) — Por qué la API sale de OpenAPI, los errores son ProblemDetail con conflictos estructurados, la aplicación se opera con devops-desktop.sh y los tests de aplicación entera van en tests/
