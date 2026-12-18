# Proveedores (Mestral Fusta)
Aplicación de proveedores del proyecto de 2º DAW: vende materiales a fábricas de muebles. La empresa se llama Mestral Fusta y sus números de documento empiezan por MF-; en `docs/enunciado-proveedores.txt` aparece como «Maderas del Turia», con MT-. Backend Spring Boot en `backend/`, frontend Angular en `frontend/`.

## Órdenes
- Backend: `cd backend && ./mvnw spring-boot:run`. Compilar y probar: `./mvnw package`.
- Frontend: `cd frontend && npx ng serve`.
- Paquetes del frontend: con `npm install`, nunca con `ng add` ni `ng update`, que fallan con esta versión de npm. Si un paquete trae scripts de instalación, se aprueban con `npm approve-scripts`.

## Límites
- No se crea ningún `CLAUDE.md`.
- `docs/` guarda copias sin modificar del enunciado, los requisitos no funcionales y la página de comunidades, provincias y municipios. Son la fuente de los requisitos: se leen, nunca se modifican.
- Git solo con las skills `do-git-*`.

## Documentación del proyecto
- `agents_wiki/index.md`: el índice de la wiki. Léelo al empezar cualquier tarea y abre las páginas que te indique para esa tarea.
- Para escribir o cambiar la wiki, sigue el skill `k-wiki`. Los planes están en `agents_plans/`.
