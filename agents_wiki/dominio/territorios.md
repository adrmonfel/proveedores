---
description: "Qué son los territorios, sus códigos y nombres, su mantenimiento, el traslado de un municipio, en qué no se sigue el enunciado, las direcciones y la selección de municipio"
---

# Territorios

Son las comunidades autónomas, las provincias y los municipios de España, con los datos del INE a 1 de enero de 2026. Al instalarse, la aplicación carga 19 comunidades, 52 provincias y 8.132 municipios.

Los requisitos están en `/docs/provincias-municipios.txt` y en `/docs/enunciado-proveedores.txt`, menos en [lo que se hace de otra forma](#en-qué-no-se-sigue-el-enunciado). Los trabajadores mantienen los tres territorios.

## Los tres territorios

| Territorio | Código | Ejemplo | Pertenece a |
|---|---|---|---|
| Comunidad autónoma | 2 cifras | `10`, Comunitat Valenciana | |
| Provincia | 2 cifras | `46`, Valencia/València | Una comunidad |
| Municipio | 5 cifras | `46250`, València | La provincia de sus dos primeras cifras, `46` |

Ceuta y Melilla son, cada una, una comunidad con una provincia y un municipio.

## Se guarda el código, no el nombre

El transporte calcula la ruta con el municipio de recogida y el de entrega, y esas direcciones pasan de una aplicación a otra. Si cada una escribiera «Valencia», «València» o «valencia», no se entenderían. Por eso todas usan las mismas tablas y **un municipio se identifica siempre por su código**; el nombre solo sale en pantalla.

- **El código es un texto, no un número**: `03014` (Alacant/Alicante) guardado como número sería `3014`, que no coincide con el de las otras aplicaciones.
- **El código no se genera**: es el del INE y se escribe en el alta. Solo cambia el de un municipio que [pasa a otra provincia](#trasladar-un-municipio).
- **Se guarda el nombre oficial en forma INE** («València», «Coruña, A», «Palmas de Gran Canaria, Las») y se utiliza esa forma para ordenar las listas según el orden alfabético español.
- **En las pantallas se lee y se escribe el nombre en orden natural**, conservando su escritura oficial y sus variantes lingüísticas (ver [El orden natural](#el-orden-natural)).

### El orden natural

El INE desplaza ciertos artículos y denominaciones al final del nombre, detrás de una coma. En orden natural se sitúan al principio. Cada variante oficial separada por `/` se trata por separado, con espacio entre el prefijo y el resto del nombre o directamente unido si acaba en apóstrofo. Los artículos y las denominaciones se reconocen aunque cambien las mayúsculas o las tildes, y se conserva la escritura original. Las enumeraciones de topónimos se mantienen completas.

| Nombre del INE | Nombre natural |
|---|---|
| Murcia, Región de | Región de Murcia |
| Coruña, A | A Coruña |
| Alfàs del Pi, l' | l'Alfàs del Pi |
| Vila Joiosa, la/Villajoyosa | la Vila Joiosa/Villajoyosa |
| Saus, Camallera i Llampaies | Saus, Camallera i Llampaies |
| Os de Balaguer | Os de Balaguer |
| Blancos, Os | Os Blancos |

En Os de Balaguer, «Os» forma parte del topónimo. En Os Blancos es el artículo gallego.

## Mantenimiento

Cada tipo tiene su página, «Comunidades autónomas» (la inicial), «Provincias» y «Municipios», donde se consultan, crean, editan y borran. Las reglas son las mismas en las tres:

- Al crear se introducen el código y el nombre, que son obligatorios. El código es único. El nombre lo es en toda España entre las comunidades y entre las provincias, y el de un municipio, dentro de su provincia. Los nombres se comparan según el español, sin distinguir caso ni acentos y distinguiendo la ñ.
- Al editar, el nombre se puede cambiar y el código no, salvo al trasladar un municipio. Se escribe el nombre natural y se guarda en forma INE. Ambas representaciones deben caber en 100 caracteres.
- El código solo se ve en el formulario, no en los listados.
- Borrar pide confirmación. Una comunidad con provincias o una provincia con municipios no se borra: el diálogo dice cuántos son, lleva a su listado y permite volver a editar.
- Antes de cerrar un formulario modificado, o de salir de él por un enlace, se pide confirmar el descarte de los cambios.

### Comunidades autónomas

El listado presenta el nombre natural, el número de provincias de cada comunidad y el total de municipios de esas provincias. Cada número lleva al listado de esas provincias o de esos municipios.

### Provincias

El listado presenta el nombre natural, la comunidad autónoma y el número de municipios de cada provincia, que lleva al listado de esos municipios. Puede enseñar todas o solo las de una comunidad, cuyo nombre se ve entonces encima de la tabla con una ✕ para quitar el filtro.

- Toda provincia pertenece a una comunidad existente, que se elige de la lista al crearla.
- **Una provincia puede cambiar de comunidad.** Conserva su código, y sus municipios pasan con ella a la nueva, porque la comunidad de un municipio es la de su provincia.

### Municipios

El listado presenta el nombre natural, la provincia y la comunidad autónoma, de 20 en 20, con el total y los botones «Anterior» y «Siguiente».

- **El buscador encuentra una parte del nombre natural**, con las mismas reglas de mayúsculas, tildes y ñ que al [elegir un municipio](#cómo-se-elige-un-municipio): «las rozas» encuentra «Las Rozas de Madrid», aunque se guarde «Rozas de Madrid, Las».
- **Se puede filtrar por comunidad, por provincia o por las dos**, y combinarlo con la búsqueda. Cada filtro se ve encima de la tabla y se quita por separado. El total es siempre el de los municipios que cumplen todo.
- En el alta se elige la provincia y se escriben solo las tres últimas cifras del código. La comunidad se enseña, pero no se elige: es la de la provincia.
- **Se puede borrar cualquier municipio.** Todavía no hay direcciones; cuando las haya, el enunciado pide que no se borre el que use alguna.

#### Trasladar un municipio

Un municipio puede cambiar de provincia (ADR-02 de [ADR.md](ADR.md)). Al elegir otra en su formulario, el código pasa a empezar por las cifras de esa provincia y hay que escribir las tres últimas. Si se vuelve a elegir la suya, recupera el código que tenía. Mientras no cambie de provincia, su código tampoco cambia.

El traslado se hace entero o no se hace. Si en la provincia de destino ya existe ese código o ese nombre, el municipio se queda como estaba.

## En qué no se sigue el enunciado

`/docs/` no se corrige, porque son copias sin modificar. En esto vale lo que dice esta página:

| Lo que dicen los documentos | Lo que hace la aplicación |
|---|---|
| El código y la provincia de un municipio no se cambian | Se puede trasladar a otra provincia, con un código nuevo (ADR-02) |
| Al dar una dirección se elige la provincia y después el municipio, y la comunidad no se elige | Se empieza por la comunidad (ADR-01) |
| El mantenimiento empieza en «Provincias», y los municipios se ven y se dan de alta en el detalle de la suya | Cada tipo tiene su página en la navegación, y la provincia de un municipio nuevo se elige en su formulario |
| Un municipio solo se borra si ninguna dirección lo usa | Se borra siempre, porque todavía no hay direcciones |
| Al guardar un alta se pasa a su detalle | Se vuelve al listado |
| Los listados enseñan el código | Solo se ve en el formulario |
| Los nombres son los del INE, tal cual | Así se guardan y se ordenan, pero se enseñan y se escriben en [orden natural](#el-orden-natural) |

## Qué lleva una dirección

La tienen el cliente, la entrega de cada pedido y el almacén. Son tres datos:

- **Dirección**: la calle y el número, como texto.
- **Código postal**: un texto de 5 cifras.
- **Municipio**: su código.

La provincia y la comunidad no se guardan, porque son las del municipio. En pantalla se escribe así: «C/ del Mueble 12, 30510 Yecla (Murcia)».

## Cómo se elige un municipio

Primero la comunidad autónoma, después la provincia y después el municipio (ADR-01). La provincia y el municipio están desactivados hasta que se elige el campo anterior, y entonces su lista solo tiene lo que pertenece a él: las provincias de esa comunidad y los municipios de esa provincia. Las opciones muestran sus nombres naturales en el orden de los nombres INE. Al cambiar de comunidad se vacían la provincia y el municipio; al cambiar de provincia, solo el municipio.

- **Se busca escribiendo una parte del nombre**, sin mirar mayúsculas ni tildes: «valencia» encuentra «Comunitat Valenciana», «Valencia/València» y «València».
- **La ñ no es una n con tilde, sino otra letra**: «peña» encuentra «Peña» pero no «Pena», y «pena» no encuentra «Peña». Es como se ordenan y se comparan los nombres en español.
- **Hay que elegir uno de la lista.** Un texto que no está en ella es un error, porque no tiene código.
- **Si solo hay una opción, se elige sola.** Pasa con la provincia en las comunidades que tienen una sola, como la Región de Murcia o la Comunidad de Madrid. En Ceuta y en Melilla pasa también con el municipio: basta con elegir la comunidad.

- **Una vez aceptado, se enseña el nombre del municipio y debajo su provincia y su comunidad**, en orden natural. Por ejemplo, «Yecla» y «Murcia · Región de Murcia». Si no se sabe la comunidad, se enseña solo la provincia como localización. Mientras no haya un municipio aceptado, se indica que todavía falta elegirlo y cómo hacerlo.
- **«Limpiar» deja la página vacía**, como recién abierta: los tres campos sin nada, sin municipio aceptado y sin él en la dirección. «Cancelar» ya no recupera nada.

Se puede probar en «Elegir municipio» (`/territorios`), desde la navegación de Territorios. Es una página de muestra que se retira cuando llegue el registro de clientes.
