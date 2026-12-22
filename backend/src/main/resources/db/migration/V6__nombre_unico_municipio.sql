ALTER TABLE municipio
  MODIFY COLUMN nombre_natural VARCHAR(100) NOT NULL,
  ADD CONSTRAINT uk_municipio_provincia_nombre UNIQUE (provincia_codigo, nombre);
