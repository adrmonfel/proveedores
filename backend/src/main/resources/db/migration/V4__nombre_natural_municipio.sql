-- Para buscar por el nombre como se escribe. Sale de `nombre`, que sigue siendo el oficial del INE y el que ordena.
-- Queda sin valor hasta que la rellena V5__rellenar_nombre_natural_municipio, que es una migración Java.
ALTER TABLE municipio
  ADD COLUMN nombre_natural VARCHAR(100) NULL AFTER nombre;
