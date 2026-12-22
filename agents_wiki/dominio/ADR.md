---
description: Por qué la comunidad autónoma se elige y por qué un municipio puede cambiar de provincia, aunque los documentos del proyecto digan que no
---

# Decisiones del dominio

## ADR-01 · La comunidad autónoma se elige, aunque la página del proyecto diga que no

**Contexto:** Los profesores han indicado que se elija también la comunidad.
**Decisión:** tres desplegables encadenados: comunidad autónoma, provincia y municipio. En esto no se sigue la página del proyecto.
**Alternativas descartadas:** solo provincia y municipio, como dice la página: no es lo que han indicado los profesores.
**Consecuencias:** `/docs/` no se corrige, porque es una copia sin modificar. De una dirección se sigue guardando solo el municipio: la comunidad, como la provincia, sale de él.

## ADR-02 · Un municipio puede cambiar de provincia, y entonces cambia su código

**Contexto:** el enunciado y la página del proyecto dicen que no se cambian ni el código ni la provincia de un municipio. Pero hay traslados reales: Gátova pasó de Castellón a Valencia en 1995, y su código es ahora `46902`.
**Decisión:** un municipio se puede trasladar a otra provincia. Las dos primeras cifras de su código pasan a ser las de la provincia de destino, y el trabajador escribe las otras tres. Es el único caso en que cambia un código: el de una provincia se conserva aunque pase a otra comunidad.
**Alternativas descartadas:** no permitir el traslado, como dicen los documentos: esos cambios no se podrían reflejar. Cambiar solo la provincia: el código dejaría de decir de cuál es. Identificar los municipios con una clave interna: las aplicaciones del proyecto se entienden con el código del INE.
**Consecuencias:** el traslado cambia a la vez el código y la provincia, y no se hace si en el destino ya existen ese código o ese nombre. El código anterior deja de existir, así que lo que guarde municipios, como las direcciones, tendrá que decidir qué hace con él. `/docs/` no se corrige, porque es una copia sin modificar.
