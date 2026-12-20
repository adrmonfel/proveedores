---
description: Por qué las carpetas y los estilos son los de DIW, los modelos son alias de los tipos del contrato, los formularios usan Signal Forms y se elige de una lista con un único autocompletado
---

# Decisiones del frontend

## ADR-01 · La estructura y los estilos son los de las páginas de DIW

**Contexto:** hay que saber dónde va cada cosa y cambiar el aspecto sin tocar cada pantalla.
**Decisión:** las carpetas de «Angular: Estructura de carpetas» y las seis de estilos de «Sistema de diseño: Estructura de carpetas». Material se personaliza con `mat.theme-overrides` y los `*-overrides` de cada componente, con nuestros tokens `--mlt-sys-*`.
**Alternativas descartadas:** cambiar las clases internas de Material: cambian entre versiones y el estilo se rompe sin avisar. Carpetas por tipo de fichero: cada funcionalidad quedaría repartida.
**Consecuencias:** `shared/ui` no importa de `api/`. Un color se cambia en `_variables.scss`, no en la paleta de `mat.theme`, que no se ve.

## ADR-02 · Los modelos son alias de los tipos generados del contrato

**Contexto:** si los modelos se escriben a mano, dejan de coincidir con la API sin que nada avise.
**Decisión:** `npm run api:tipos` genera `esquema.d.ts` con `openapi-typescript`, y cada `.model.ts` es un alias de uno de sus tipos.
**Alternativas descartadas:** modelos escritos a mano, por lo dicho en el contexto. Generar también los servicios: no devolverían `httpResource`.
**Consecuencias:** `esquema.d.ts` se guarda en git y no se edita. `deploy` lo vuelve a generar; sin `deploy`, se hace con `npm run api:tipos`. `package.json` lleva un `overrides` mientras `openapi-typescript` no admita TypeScript 6.

## ADR-03 · Los formularios usan Signal Forms

**Contexto:** Angular tiene tres formas de hacer formularios, y mezclarlas complica cada pantalla.
**Decisión:** Signal Forms. El resto del frontend funciona con signals de principio a fin (`httpResource` y el estado), y es lo que recomienda Angular para proyectos nuevos desde la versión 22 y lo que haría la skill oficial de Angular del kit. Con los tipos del contrato, si cambia un campo, el formulario deja de compilar.
**Alternativas descartadas:** `ngModel`: las reglas quedan repartidas por el HTML y los nombres de los campos son textos que nadie comprueba. Formularios reactivos: usan Observables, con lo que habría dos formas de reactividad, y la estructura del `FormGroup` se escribe aparte.
**Consecuencias:** un componente de formulario implementa `FormValueControl`.

## ADR-04 · Elegir de una lista del servidor se hace con un único autocompletado

**Contexto:** hay provincias con más de 300 municipios, y lo que se guarda tiene que ser un código que exista.
**Decisión:** `mlt-autocompletado` envuelve `mat-autocomplete`, recibe una lista de `{codigo, nombre}` y devuelve el código. Filtra en el navegador, sin mayúsculas ni tildes (la ñ sí cuenta: no es una n), y da un error si el texto no es de la lista.
**Alternativas descartadas:** `mat-select`: no se puede buscar escribiendo una parte del nombre. `requireSelection` de Material: borra el texto sin explicar nada. Filtrar en el servidor: una petición por tecla para listas que caben de sobra en el navegador.
**Consecuencias:** los tres desplegables de territorios, y cualquier otro que haga falta, usan este componente sin cambiarlo.
