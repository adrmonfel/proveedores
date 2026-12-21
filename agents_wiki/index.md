# Wiki de proveedores

Aplicación con la que Mestral Fusta vende materiales (tableros, herrajes, barnices…) a fábricas de muebles. La usan las fábricas, que son los clientes, y los trabajadores de la empresa. Es un proyecto de 2º de DAW; lo que tiene que hacer está en `/docs/enunciado-proveedores.txt` y `/docs/requisitos-no-funcionales.txt`.

Tiene tres piezas:

- `/backend/`: Spring Boot 4 con Java 25 y Maven, dividido en módulos. Flyway crea y carga la base de datos.
- `/frontend/`: Angular 22 con Angular Material y Signal Forms.
- La base de datos: MariaDB 11, en Docker (`/compose.yaml`).

Además, `/tests/` tiene los tests de Playwright, que prueban la aplicación entera.

Hoy están la base de datos, con las comunidades, las provincias y los municipios del INE, la API que lista las comunidades, las provincias de cada comunidad y los municipios de cada provincia, y que busca un municipio por su código, y el arranque con una sola orden. El frontend tiene un sistema de diseño propio con Manrope local, marco de navegación adaptable y una sola página, `/territorios`, para elegir un municipio con tres campos: comunidad autónoma, provincia y municipio. Es de muestra y se retira cuando llegue el registro de clientes.

Esta wiki documenta qué significan los conceptos del negocio, cómo está hecha cada pieza, cómo se arranca y se prueba, y por qué se ha decidido así.

## Dominio

- [Glosario](dominio/glosario.md) — Las palabras de los territorios (comunidad, provincia, municipio y código del INE) y qué significan
- [Territorios](dominio/territorios.md) — Qué son las comunidades, las provincias y los municipios, por qué se guarda el código del INE y no el nombre, qué lleva una dirección y cómo se elige un municipio
- [Decisiones del dominio](dominio/ADR.md) — Por qué la comunidad autónoma se elige, aunque la página del proyecto diga que no

## Back

- [Arquitectura del backend](back/arquitectura.md) — Cómo está hecho el backend: qué manda sobre la skill java-spring-framework, módulos, capas, cadenas de llamadas, nombres, anotaciones y cómo se añade un módulo
- [Datos](back/datos.md) — Cómo se cambia la base de datos con Flyway, qué convenciones siguen las tablas y cómo se generan los datos del INE
- [Decisiones del backend](back/ADR.md) — Por qué el backend es un monolito modular, la persistencia usa JPA con EntityManager, los códigos son value objects y los datos del INE van en una migración V

## Front

- [Arquitectura del frontend](front/arquitectura.md) — Cómo está hecho el frontend: carpetas, marco común de páginas, rutas, peticiones con httpResource, tipos del contrato, formularios y validación al enviar, selección de municipio y pruebas
- [Estilos](front/estilos.md) — Sistema de diseño, tokens, jerarquía visual, tarjetas y acciones de formulario, contenedor de páginas, barra lateral, globales y personalización de Material
- [Decisiones del frontend](front/ADR.md) — Por qué se siguen las carpetas y los estilos de DIW, el contrato de tipos, Signal Forms, un único autocompletado, los tres niveles de tokens y la composición de páginas con tarjetas independientes

## Común

- [API](comun/api.md) — El contrato OpenAPI de la API, qué código se genera de él, cómo se añade un endpoint y qué formato tienen los errores
- [Compilar y arrancar](comun/compilar-y-arrancar.md) — Qué hace cada orden de devops-desktop.sh, qué puertos usa cada worktree, qué se puede poner en el .env, dónde están los logs y qué dice el único README
- [Tests](comun/tests.md) — Qué tests hay, cómo se ejecutan durante las correcciones y al terminar, y cómo se escriben los de API y e2e de Playwright
- [Decisiones comunes](comun/ADR.md) — Por qué la API sale de un contrato OpenAPI, los errores son ProblemDetail, la aplicación se opera con devops-desktop.sh, con puertos propios en cada worktree, y los tests de la aplicación entera van en tests/
