// Genera la migración de Flyway que crea y carga las tablas de territorios
// a partir de los CSV del INE de esta carpeta.
//
// Uso, desde cualquier carpeta: node backend/datos-ine/generar-migracion.mjs
//
// Una migración ya aplicada no se vuelve a generar: los cambios de datos van en otra V.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Rutas relativas a este fichero, no a la carpeta desde la que se lanza
const ruta = (relativa) => fileURLToPath(new URL(relativa, import.meta.url));
const DESTINO = ruta('../src/main/resources/db/migration/V1__crear_territorios.sql');

// Cada tabla, con su CSV y la columna del CSV de la que sale cada columna
const TABLAS = [
  {
    csv: 'comunidades.csv',
    tabla: 'comunidad_autonoma',
    columnas: { codigo: 'codigo', nombre: 'nombre' },
  },
  {
    csv: 'provincias.csv',
    tabla: 'provincia',
    columnas: { codigo: 'codigo', nombre: 'nombre', comunidad_autonoma_codigo: 'codigo_comunidad' },
  },
  {
    csv: 'municipios.csv',
    tabla: 'municipio',
    columnas: { codigo: 'codigo', nombre: 'nombre', provincia_codigo: 'codigo_provincia' },
  },
];

const CREAR_TABLAS = `-- Generado por backend/datos-ine/generar-migracion.mjs. No se edita a mano.

CREATE TABLE comunidad_autonoma (
  codigo VARCHAR(2) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  PRIMARY KEY (codigo)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_uca1400_spanish_ai_ci;

CREATE TABLE provincia (
  codigo VARCHAR(2) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  comunidad_autonoma_codigo VARCHAR(2) NOT NULL,
  PRIMARY KEY (codigo),
  CONSTRAINT fk_provincia_comunidad_autonoma
    FOREIGN KEY (comunidad_autonoma_codigo) REFERENCES comunidad_autonoma (codigo)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_uca1400_spanish_ai_ci;

CREATE TABLE municipio (
  codigo VARCHAR(5) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  provincia_codigo VARCHAR(2) NOT NULL,
  PRIMARY KEY (codigo),
  INDEX idx_municipio_provincia (provincia_codigo),
  CONSTRAINT fk_municipio_provincia
    FOREIGN KEY (provincia_codigo) REFERENCES provincia (codigo)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_uca1400_spanish_ai_ci;
`;

// Separa los campos de una línea; las comas entre comillas son parte del campo
function separarCampos(linea) {
  const campos = [];
  let campo = '';
  let entreComillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (c === '"' && entreComillas && linea[i + 1] === '"') {
      campo += '"'; // dos comillas seguidas son una comilla del texto
      i++;
    } else if (c === '"') {
      entreComillas = !entreComillas;
    } else if (c === ',' && !entreComillas) {
      campos.push(campo);
      campo = '';
    } else {
      campo += c;
    }
  }
  campos.push(campo);
  return campos;
}

// Devuelve las filas de un CSV como objetos, con los nombres de la cabecera
function leerCsv(nombre) {
  const [cabecera, ...lineas] = readFileSync(ruta(nombre), 'utf8')
    .split(/\r?\n/)
    .filter((linea) => linea !== '')
    .map(separarCampos);
  return lineas.map((campos) => {
    if (campos.length !== cabecera.length) {
      throw new Error(`${nombre}: la fila «${campos.join(',')}» no tiene ${cabecera.length} campos`);
    }
    return Object.fromEntries(cabecera.map((columna, i) => [columna, campos[i]]));
  });
}

// Texto de SQL, con los apóstrofos doblados
const texto = (valor) => `'${valor.replaceAll("'", "''")}'`;

function crearInserts({ csv, tabla, columnas }) {
  const destino = Object.keys(columnas).join(', ');
  return leerCsv(csv).map((fila) => {
    const valores = Object.values(columnas).map((columna) => {
      if (!fila[columna]) {
        throw new Error(`${csv}: falta «${columna}» en la fila «${Object.values(fila).join(',')}»`);
      }
      return texto(fila[columna]);
    });
    return `INSERT INTO ${tabla} (${destino}) VALUES (${valores.join(', ')});`;
  });
}

const bloques = TABLAS.map((tabla) => {
  const inserts = crearInserts(tabla);
  console.log(`${tabla.tabla}: ${inserts.length} filas`);
  return inserts.join('\n') + '\n';
});

mkdirSync(dirname(DESTINO), { recursive: true });
writeFileSync(DESTINO, [CREAR_TABLAS, ...bloques].join('\n'), 'utf8');
console.log(`Escrito ${DESTINO}`);
