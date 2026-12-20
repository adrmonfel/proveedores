package es.mestral.proveedores;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class MigracionTerritoriosTest {

	private static final String MIGRACION = "/db/migration/V1__crear_territorios.sql";

	private static List<String> lineas;

	@BeforeAll
	static void leerMigracion() throws IOException {
		try (InputStream sql = MigracionTerritoriosTest.class.getResourceAsStream(MIGRACION)) {
			assertThat(sql).as("No se encuentra %s", MIGRACION).isNotNull();
			lineas = new String(sql.readAllBytes(), StandardCharsets.UTF_8).lines().toList();
		}
	}

	@ParameterizedTest
	@CsvSource({ "comunidad_autonoma, 19", "provincia, 52", "municipio, 8132" })
	void insertaTodasLasFilas(String tabla, long filas) {
		long inserts = lineas.stream().filter(linea -> linea.startsWith("INSERT INTO " + tabla + " ")).count();

		assertThat(inserts).as("INSERT en %s", tabla).isEqualTo(filas);
	}

	@Test
	void valenciaEsElMunicipio46250DeLaProvincia46() {
		List<String> filas = lineas.stream()
				.filter(linea -> linea.startsWith("INSERT INTO municipio ") && linea.contains("'46250'"))
				.toList();

		assertThat(filas).containsExactly(
				"INSERT INTO municipio (codigo, nombre, provincia_codigo) VALUES ('46250', 'València', '46');");
	}

}
