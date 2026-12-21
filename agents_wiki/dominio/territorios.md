---
description: Qué son las comunidades, las provincias y los municipios, por qué se guarda el código del INE y no el nombre, qué lleva una dirección y cómo se elige un municipio
---

# Territorios

Son las comunidades autónomas, las provincias y los municipios de España, con los datos del INE a 1 de enero de 2026. La aplicación los trae cargados: 19 comunidades, 52 provincias y 8.132 municipios.

Los requisitos completos están en `/docs/provincias-municipios.txt`. Se siguen en todo menos en una cosa: dicen que la comunidad autónoma no se elige, y aquí sí (ADR-01 de [ADR.md](ADR.md)). De lo que cuenta esta página, la aplicación tiene ya los datos y la forma de elegir un municipio; todavía no hay ninguna pantalla con direcciones.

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
- **El código no se genera ni se cambia**: es el del INE.
- **Los datos y las listas llevan los nombres del INE, tal cual**: «València», «Coruña, A», «Palmas de Gran Canaria, Las». No se traducen.
- **En los textos se escriben en orden natural** (ver [El orden natural](#el-orden-natural)).

### El orden natural

El INE pone el artículo o la palabra principal detrás de una coma. En un texto se pasa delante: se parte el nombre por las barras (`/`) y cada lado se mira por separado. Si lo que va detrás de «, » es una sola palabra o acaba en «de», se pone delante y se quita la coma, con un espacio entre las dos partes salvo si lo que pasa delante acaba en apóstrofo. Si no, ese lado queda igual. Las mayúsculas no se tocan. Se aplica en la función `nombreNatural()`.

| Nombre del INE | En un texto |
|---|---|
| Murcia, Región de | Región de Murcia |
| Coruña, A | A Coruña |
| Alfàs del Pi, l' | l'Alfàs del Pi |
| Vila Joiosa, la/Villajoyosa | la Vila Joiosa/Villajoyosa |
| Saus, Camallera i Llampaies | Saus, Camallera i Llampaies |

La última es una enumeración, no un artículo: no se toca.

## Qué lleva una dirección

La tienen el cliente, la entrega de cada pedido y el almacén. Son tres datos:

- **Dirección**: la calle y el número, como texto.
- **Código postal**: un texto de 5 cifras.
- **Municipio**: su código.

La provincia y la comunidad no se guardan, porque son las del municipio. En pantalla se escribe así: «C/ del Mueble 12, 30510 Yecla (Murcia)».

## Cómo se elige un municipio

Primero la comunidad autónoma, después la provincia y después el municipio (ADR-01). La provincia y el municipio están desactivados hasta que se elige el campo anterior, y entonces su lista solo tiene lo que pertenece a él: las provincias de esa comunidad y los municipios de esa provincia. Al cambiar de comunidad se vacían la provincia y el municipio; al cambiar de provincia, solo el municipio.

- **Se busca escribiendo una parte del nombre**, sin mirar mayúsculas ni tildes: «valencia» encuentra «Comunitat Valenciana», «Valencia/València» y «València».
- **La ñ no es una n con tilde, sino otra letra**: «peña» encuentra «Peña» pero no «Pena», y «pena» no encuentra «Peña». Es como se ordenan y se comparan los nombres en español.
- **Hay que elegir uno de la lista.** Un texto que no está en ella es un error, porque no tiene código.
- **Si solo hay una opción, se elige sola.** Pasa con la provincia en las comunidades que tienen una sola, como la Región de Murcia o la Comunidad de Madrid. En Ceuta y en Melilla pasa también con el municipio: basta con elegir la comunidad.

- **Una vez aceptado, se enseña el nombre del municipio y debajo su provincia y su comunidad**, en orden natural. Por ejemplo, «Yecla» y «Murcia · Región de Murcia». Si no se sabe la comunidad, se enseña solo la provincia como localización. Mientras no haya un municipio aceptado, se indica que todavía falta elegirlo y cómo hacerlo.
- **«Limpiar» deja la página vacía**, como recién abierta: los tres campos sin nada, sin municipio aceptado y sin él en la dirección. «Cancelar» ya no recupera nada.

Se puede probar en `/territorios`, que es también la página de inicio. Es una página de muestra: se retira cuando llegue el registro de clientes.
