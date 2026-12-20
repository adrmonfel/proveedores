---
description: Tareas para añadir «Limpiar» a la página de muestra, enseñar el municipio con su provincia y su comunidad, y poner una pista y «Cargando…» bajo cada desplegable.
sources:
  - resource: ../20261220-173222-4-elegir-comunidad-provincia-municipio/tareas.md
---

# Tareas: limpiar la página y pistas al elegir un municipio

Cuatro mejoras de la página de muestra `/territorios` y de los componentes para elegir un municipio, dentro del issue #4.

## Intención

Los tres desplegables del [plan anterior](../20261220-173222-4-elegir-comunidad-provincia-municipio/tareas.md) ya están hechos y commiteados. Al usarlos faltan cuatro cosas:

- **No se puede volver a empezar.** «Cancelar» vuelve al último municipio aceptado. Para dejar la página vacía hay que quitar a mano `?municipio` de la URL.
- **El municipio elegido sale solo con su nombre**, sin decir de qué provincia es.
- **No se ve que se puede escribir** para filtrar la lista.
- **Mientras llega una lista, parece que no hay opciones.**

Al acabar:

- «Limpiar» deja la página como recién abierta, también al recargar, y «Cancelar» ya no recupera nada.
- Se lee «Municipio elegido: València (Valencia/València), Comunitat Valenciana», con los nombres en orden natural: «Municipio elegido: Yecla (Murcia), Región de Murcia».
- Bajo cada desplegable pone «Escribe para buscar» o, mientras llega su lista, «Cargando…».

Se mantienen las decisiones y la arquitectura de los planes anteriores, y se cambia solo lo necesario.

## Contexto

### Cómo está ahora

Rutas dentro de `frontend/src/app/`:

- **`features/territorio/paginas/territorio-elegir/`**: la página. El municipio aceptado es el de la URL. `aceptado` es un `linkedSignal` que conserva el objeto que da `elegido()` hasta que cambia la URL. El texto va en `<p role="status">`, que existe siempre.
- **`features/territorio/componentes/selector-municipio/`**: `elegido()` es `{codigo, nombre}` y sale de la lista de municipios. Las cuatro peticiones son `httpResource` y sus campos son `private`.
- **`shared/ui/componentes/autocompletado/`**: no tiene pista ni sabe si la lista se está cargando. `mensajeError` decide si se ve el error.
- `mat-hint` no se usa en ningún sitio, y no hace falta ningún estilo: `mat-form-field` ya reserva esa línea para el error.
- El formato «Yecla (Murcia)» es el de las direcciones en `docs/enunciado-proveedores.txt`.

### Los nombres del INE con coma

De los 8.203 nombres de comunidades, provincias y municipios, 621 tienen una coma, siempre una sola y seguida de un espacio: «Murcia, Región de», «Coruña, A», «Alfàs del Pi, l'». El único apóstrofo que usan es el recto (`'`). En 12 no basta con poner delante todo lo que va detrás de la coma:

- **9 son nombres dobles con el artículo antes de la barra**, como «Vila Joiosa, la/Villajoyosa».
- **En 3 la coma es de una enumeración**: «Saus, Camallera i Llampaies», «Cruïlles, Monells i Sant Sadurní de l'Heura» y «Castell d'Aro, Platja d'Aro i s'Agaró».

La regla de [El orden natural](#el-orden-natural) se comprobó con todos los nombres, en un script aparte: esos 12 salen bien y en los demás da lo mismo que poner delante lo de detrás de la coma.

### Lo que se ha probado

Se probaron los cuatro cambios en una copia del frontend, fuera del repositorio y con las peticiones simuladas. Pasaron los 112 tests que hay, cambiando solo el texto del municipio elegido, 12 nuevos y el build. Los nombres salían entonces tal como los da el INE: la función del orden natural no se probó en el frontend. No se probó en un navegador ni se lanzaron los e2e. De ahí salen estos avisos:

- **«Limpiar» tiene que hacer dos cosas**: quitar el municipio de la URL y `reset('')`. Si la URL no tenía municipio, no cambia, y el `effect` que vacía los campos no se ejecuta.
- **El texto se monta en un `computed`, no en el HTML.** Con un `@if` para la comunidad, Prettier parte la línea y queda un espacio delante de la coma.
- **`elegido()` no puede esperar al nombre de la comunidad.** Si falla la lista de comunidades y llegan las demás, `aceptado` quedaría vacío y «Cancelar» borraría el municipio aceptado.
- **Los harness esperan a las peticiones pendientes**, así que «Cargando…» se lee directamente del DOM tras `TestBed.tick()`.

## Reglas para todas las tareas

- **No se toca cómo filtra `mlt-autocompletado`**: ni `normalizar()` ni `opcionesFiltradas`.
- **El orden natural es solo para mostrar.** Los datos, las listas de los desplegables, lo que se ve en los campos y el filtro siguen con el nombre del INE tal cual.
- No cambian el backend, `openapi.yaml`, `docs/` ni las carpetas de los planes anteriores.
- «Cargando…» y la pista no llevan `role="status"` ni son una `mat-option`: los e2e buscan un solo `status` y cuentan las opciones.
- Ninguna tarea hace commits: git, solo con las skills `do-git-*` y cuando lo pida el usuario.
- Las órdenes de bash se lanzan con Git Bash. Para `deploy` hace falta Docker arrancado. Los puertos de este worktree son 33104, 8104 y 4204.

## Tareas

- [✅] **`mlt-autocompletado`: la pista y «Cargando…».**
  - Una entrada opcional, `readonly cargando = input(false)`, con un comentario que diga para qué es.
  - En el HTML, dentro de `mat-form-field`, un `<mat-hint>` que siempre existe: «Cargando…» si `cargando()`, y si no, «Escribe para buscar». Sale también con el campo desactivado.
  - `mensajeError` da `null` mientras `cargando()`: «Cargando…» va antes que el error, que sale al acabar la carga.
  - Tests en `autocompletado.spec.ts`: la pista sale con el campo activo y con el campo desactivado; con un error sale el error y no la pista; con `cargando` sale «Cargando…» en lugar de la pista y del error, y al acabar vuelve el que toque; el lector de pantalla lee la pista (`aria-describedby`).
  - Hecho si `npx ng test --watch=false` pasa y el filtro no ha cambiado.

- [✅] **`mlt-selector-municipio`: avisar de la carga y dar los nombres.**
  - Cada `mlt-autocompletado` recibe en `[cargando]` el `isLoading()` de la petición de su lista. Para usarlos en el HTML, esos tres recursos pasan a `protected`. La búsqueda de un municipio puesto desde fuera no cuenta: no es la lista de ningún desplegable.
  - Exportar `MunicipioElegido`, que es `Opcion` con `provincia: string` y `comunidad: string | undefined`, los dos con el nombre del INE tal cual.
  - `elegido()` da un `MunicipioElegido`, con los nombres sacados de las tres listas ya cargadas. Existe en cuanto se saben el municipio y la provincia; `comunidad` es `undefined` si falta su lista. No sale ninguna petición nueva.
  - Tests en `selector-municipio.spec.ts`, con una función que lea del DOM el texto que hay bajo cada campo:
    - Con `46250` de valor inicial, «Cargando…» pasa de la comunidad a la provincia y de ahí al municipio, según se responde a cada lista. Al final los tres tienen la pista.
    - Tras enviar sin nada, al elegir la comunidad, bajo la provincia sale «Cargando…», y al llegar la lista, su error.
    - Si falla una lista, deja de salir «Cargando…», y vuelve a salir al pulsar «Reintentar».
    - `elegido()` da los tres nombres, y sin la lista de comunidades, los otros dos.
  - Hecho si `npx ng test --watch=false` pasa.

- [✅] **La función `nombreNatural`.**
  - En `shared/common/nombre-natural/nombre-natural.ts`, `nombreNatural(nombre: string): string`, que pasa un nombre del INE al [orden natural](#el-orden-natural). Es una función sin nada de Angular, para usarla también al enseñar las direcciones.
  - Tests en `nombre-natural.spec.ts`, con los ejemplos de la tabla: cada fila es un caso.
  - Hecho si `npx ng test --watch=false` pasa.

- [✅] **La página: «Limpiar» y el texto del municipio elegido.**
  - Un tercer botón tras «Cancelar», «Limpiar», con `matButton="outlined"` y `type="button"`.
  - `limpiar()` navega a la misma ruta con `queryParams: {}` y `replaceUrl: true` y, al acabar, hace `this.campos.municipio().reset('')`. `cancelar()` no cambia.
  - `aceptado` pasa a ser de tipo `MunicipioElegido`. Un `computed` monta el texto, con `nombreNatural` en cada uno de los tres nombres: «Municipio elegido: València (Valencia/València), Comunitat Valenciana», sin la coma ni la comunidad si no se sabe, y `''` si no hay aceptado. El `<p role="status">` solo lo enseña.
  - Tests en `territorio-elegir.spec.ts`. Los que comprueban «Municipio elegido: València» pasan al texto nuevo. Los nuevos comprueban que, tras «Limpiar», los tres campos quedan vacíos, la provincia y el municipio desactivados, sin errores, sin texto, con la URL `/territorios` y sin ninguna petición:
    - con un municipio aceptado, y al elegir después otra cosa y pulsar «Cancelar»;
    - con un municipio aceptado y otro elegido sin aceptar;
    - a medias y con un error a la vista, sin nada en la URL;
    - con un texto que no es de la lista en la comunidad;
    - en Murcia, donde la provincia se elige sola;
    - con la búsqueda del municipio de la URL sin responder, que se cancela;
    - con `?municipio=99999`.
  - Otro comprueba que con `30043` se lee «Municipio elegido: Yecla (Murcia), Región de Murcia», y que el campo de la comunidad sigue teniendo «Murcia, Región de».
  - Además: tras aceptar Gandia, aceptar València y limpiar, «Atrás» lleva a Gandia y no a València. Y si falla la lista de comunidades, se ve «Municipio elegido: València (Valencia/València)», «Cancelar» vuelve a València y al reintentar se completa el texto.
  - Hecho si pasan `npx ng test --watch=false` y `npx ng build`, sin el aviso de 500 kB.

- [✅] **E2e.** Con la aplicación arrancada con `deploy`. Cada `.spec.ts` cambia a la vez que su `.desc.md`.
  - El texto del municipio elegido, en los seis tests que lo comprueban:

    | Tests | Texto |
    |---|---|
    | `t-001`, `t-003`, `t-008` | Municipio elegido: València (Valencia/València), Comunitat Valenciana |
    | `t-004` | Municipio elegido: Albatera (Alicante/Alacant), Comunitat Valenciana |
    | `t-005` | Municipio elegido: Ceuta (Ceuta), Ceuta |
    | `t-007` | Municipio elegido: Yecla (Murcia), Región de Murcia |

    En `t-007` la opción que se elige y el valor del campo siguen siendo «Murcia, Región de».

  - Uno nuevo, `t-009-limpiar`, con el formato de `t-003-cancelar`. Antes de escribirlo, recorrer la página con `playwright-cli`. Los pasos:
    1. Elegir València y «Aceptar»: queda aceptado, con su URL y su texto.
    2. «Limpiar»: los tres campos vacíos, la provincia y el municipio desactivados, el `status` vacío y la URL `/territorios`.
    3. Elegir otra vez Comunitat Valenciana, Valencia/València y Gandia, sin aceptar, y «Cancelar»: la página queda igual que en el paso 2. Va antes de recargar porque recargar ya olvida lo aceptado.
    4. Recargar: sigue igual que en el paso 2.
  - Hecho si pasa `npm run test:e2e` y si `t-009` se ha visto fallar al quitar de `limpiar()` la navegación, que después se deja como estaba.

- [✅] **Comprobar que todo funciona.**
  - Tras un `deploy` con todos los cambios, `status` da tres ✓ y pasan `npx ng test --watch=false`, `npx ng build`, `npm run test:api` y `npm run test:e2e`, este último dos veces.
  - En el navegador, con `playwright-cli`: ver la pista bajo los tres campos, en una ventana ancha y en una de móvil, sin que se corte ni se mueva nada al cambiar de texto; retrasar la respuesta de las provincias y ver «Cargando…»; y con el backend parado ver que no se queda en «Cargando…» y que «Reintentar» funciona.
  - `git status` no enseña cambios en `backend/`, `docs/` ni las carpetas de los planes anteriores, y en `autocompletado.ts` el filtro está igual. Al final, `undeploy`.

- [✅] **Actualizar la wiki** con el skill `k-wiki`, según [Documentación](#documentación).

### El orden natural

La función parte el nombre por las barras (`/`) y mira cada lado por separado. Si lo que va detrás de «, » es una sola palabra o acaba en « de», lo pone delante y quita la coma. Entre los dos va un espacio, salvo si lo que pasa delante acaba en apóstrofo. Si no, ese lado queda igual. Las mayúsculas y las minúsculas no se tocan.

| Nombre del INE | Orden natural | Qué prueba |
|---|---|---|
| Murcia, Región de | Región de Murcia | Varias palabras que acaban en «de» |
| Coruña, A | A Coruña | Una palabra |
| Palmas de Gran Canaria, Las | Las Palmas de Gran Canaria | Un nombre de varias palabras |
| Balears, Illes | Illes Balears | Una palabra que no es un artículo |
| Alfàs del Pi, l' | l'Alfàs del Pi | Apóstrofo: va pegado |
| València | València | Sin coma |
| Valencia/València | Valencia/València | Con barra y sin coma |
| Vila Joiosa, la/Villajoyosa | la Vila Joiosa/Villajoyosa | La coma antes de la barra |
| Orxa, l'/Lorcha | l'Orxa/Lorcha | Lo mismo, con apóstrofo |
| Saus, Camallera i Llampaies | Saus, Camallera i Llampaies | La coma de una enumeración |

## Decisiones

Ninguna es candidata a ADR: se deducen del código, solo valen para la página de muestra o, como la del orden natural, se cuentan en la página de la wiki que les toca.

| Decisión | Porqué |
|---|---|
| «Limpiar» sustituye la entrada del historial (`replaceUrl`) | Lo ha elegido el usuario: «Atrás» no debe recuperar lo que se ha limpiado, sino llevar a lo que hubiera antes |
| La pista sale siempre, también con el campo desactivado | Es «bajo cada desplegable», y así los textos no aparecen y desaparecen |
| «Cargando…» va bajo el campo, en lugar de la pista y del error | Solo cabe un texto. Si mandara el error, tras un envío fallido se pediría elegir de una lista que aún no ha llegado |
| Si falla la lista de comunidades, el texto sale sin la comunidad | Se sigue viendo qué municipio está aceptado, como hasta ahora |
| En los textos, los nombres van en orden natural; en las listas, tal cual | Lo ha pedido el usuario: es como se leen. Los datos y el filtro no cambian |
| La regla mira cada lado de la barra y no mueve las enumeraciones | Lo ha elegido el usuario: si no, 12 municipios saldrían mal escritos |
| Es una función, en `shared/common/` | La carpeta la ha elegido el usuario: es propia de la aplicación y la usarán varias funcionalidades. Función y no pipe, porque el texto se monta en TypeScript |
| Los nombres salen de las listas ya cargadas | Lo ha pedido el usuario: no se cambia el backend |

## Documentación

- **`front/arquitectura.md`**:
  - En la tabla de carpetas, que `shared/common/` tiene también `nombreNatural()`, con la que se escriben los nombres del INE en los textos.
  - En `mlt-selector-municipio`: `elegido()` da el municipio con los nombres de su provincia y de su comunidad, tal como los da el INE, y la comunidad puede faltar si ha fallado su lista. `TerritorioElegir` es un ejemplo con aceptar, cancelar y limpiar.
  - En `mlt-autocompletado`: la entrada opcional `cargando`, con su línea en el ejemplo; la pista, que pone el componente; y que mientras carga sale «Cargando…» en lugar del error. Se sigue pasando `[]` mientras carga o si falla.
- **`dominio/territorios.md`**:
  - En «Se guarda el código, no el nombre», donde dice que los nombres son los del INE tal cual y que no se les cambia el orden: los datos y las listas los llevan tal cual, y en los textos se escriben en orden natural, con la regla de [El orden natural](#el-orden-natural), también para los nombres dobles y las enumeraciones, y tres o cuatro ejemplos. Siguen sin traducirse.
  - En «Cómo se elige un municipio», que una vez aceptado se enseña con su provincia entre paréntesis y su comunidad, y que «Limpiar» deja la página vacía.
- `front/ADR.md`, `comun/tests.md`, `index.md` y las demás: no cambian. El ADR-04 sigue valiendo: cualquier otro desplegable usa `mlt-autocompletado` sin cambiarlo.

## Dudas pendientes

Son detalles que no se han preguntado. Si no se dice otra cosa, se hacen así:

- «Limpiar» va el último, a la derecha de «Cancelar» y con su mismo aspecto.
- El e2e nuevo se llama `t-009-limpiar`.
- Mientras se busca la comunidad de un municipio de la URL, los campos tienen la pista y no «Cargando…», porque todavía no se está pidiendo su lista.

## Discrepancias con los planes anteriores

Las dos afectan a [tareas.md](../20261220-173222-4-elegir-comunidad-provincia-municipio/tareas.md), que no se toca:

- Pedía no modificar nada de `mlt-autocompletado`. Ahora se le añaden la pista y «Cargando…»; cómo filtra sigue sin tocarse.
- Descartaba que la API devolviera los nombres de la provincia y de la comunidad, porque nada los usaba. Ahora se usan, pero salen de las listas y la API no cambia.

## Descartado

- **Que «Atrás» recupere el municipio tras limpiar**: era lo recomendado, por ser lo que hace «Aceptar», pero el usuario prefirió que no vuelva.
- **La pista solo en los campos activos**: aparecería y desaparecería al activarse cada campo.
- **Que el error mande sobre «Cargando…»**: no se sabría que la lista está en camino.
- **«Cargando…» como una fila de la lista desplegada**: solo se vería al abrirla.
- **No enseñar el municipio hasta tener los tres nombres**: durante un fallo de las comunidades no se vería cuál está aceptado.
- **Enseñar los nombres del INE tal cual en el texto**: «Yecla (Murcia), Murcia, Región de» no se lee bien.
- **Poner delante siempre lo de detrás de la coma**: «Vila Joiosa, la/Villajoyosa» daría «la/Villajoyosa Vila Joiosa», y «Saus, Camallera i Llampaies», «Camallera i Llampaies Saus».
- **La función en `features/territorio/`**: habría que crear una carpeta nueva y permitir que otras funcionalidades la usen.
- **Montar el texto en el HTML**: Prettier deja un espacio delante de la coma.

## Fuera de alcance

- Cómo filtra `mlt-autocompletado` (la ñ y las tildes): lo corregirá el usuario después.
- Cambios en el backend o en la API.
- Lo demás que ya dejaba fuera el [plan anterior](../20261220-173222-4-elegir-comunidad-provincia-municipio/tareas.md#fuera-de-alcance).
