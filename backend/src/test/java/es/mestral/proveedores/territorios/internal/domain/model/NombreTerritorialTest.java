package es.mestral.proveedores.territorios.internal.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidNombreTerritorialException;

class NombreTerritorialTest {
	@ParameterizedTest
	@CsvSource({ "comunidad_autonoma, 19", "provincia, 52", "municipio, 8132" })
	void conservaExactamenteLosNombresOficiales(String tabla, int cantidad) throws IOException {
		Pattern insert = Pattern.compile("^INSERT INTO " + tabla + " .* VALUES \\('([0-9]+)', '((?:''|[^'])*)'[,)]");
		try (InputStream sql = getClass().getResourceAsStream("/db/migration/V1__crear_territorios.sql")) {
			assertThat(sql).isNotNull();
			int filas = 0;
			for (String linea : new String(sql.readAllBytes(), StandardCharsets.UTF_8).lines().toList()) {
				if (linea.startsWith("INSERT INTO " + tabla + " ")) {
					var matcher = insert.matcher(linea);
					assertThat(matcher.find()).as(linea).isTrue();
					String nombreIne = matcher.group(2).replace("''", "'");
					String nombreNatural = NombreTerritorial.aNatural(nombreIne);
					assertThat(NombreTerritorial.aIne(nombreNatural)).as("%s %s", tabla, matcher.group(1)).isEqualTo(nombreIne);
					filas++;
				}
			}
			assertThat(filas).isEqualTo(cantidad);
		}
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', quoteCharacter = '"', textBlock = """
			Coruña, A|A Coruña
			Alfàs del Pi, l'|l'Alfàs del Pi
			Vila Joiosa, la/Villajoyosa|la Vila Joiosa/Villajoyosa
			Balears, Illes|Illes Balears
			Asturias, Principado de|Principado de Asturias
			Madrid, Comunidad de|Comunidad de Madrid
			Murcia, Región de|Región de Murcia
			Navarra, Comunidad Foral de|Comunidad Foral de Navarra
			Os de Balaguer|Os de Balaguer
			Blancos, Os|Os Blancos
			Saus, Camallera i Llampaies|Saus, Camallera i Llampaies
			Castell d'Aro, Platja d'Aro i s'Agaró|Castell d'Aro, Platja d'Aro i s'Agaró
			Cruïlles, Monells i Sant Sadurní de l'Heura|Cruïlles, Monells i Sant Sadurní de l'Heura
			Rozas de Madrid, Las|Las Rozas de Madrid
			MURCIA, REGION DE|REGION DE MURCIA
			PEÑA, LA|LA PEÑA
			""")
	void convierteEnAmbosSentidos(String ine, String natural) {
		assertThat(NombreTerritorial.aNatural(ine)).isEqualTo(natural);
		assertThat(NombreTerritorial.aIne(natural)).isEqualTo(ine);
	}

	@ParameterizedTest
	@NullAndEmptySource
	@ValueSource(strings = { " ", "\t" })
	void rechazaNombresVacios(String nombre) {
		assertThatThrownBy(() -> NombreTerritorial.aIne(nombre)).isInstanceOf(InvalidNombreTerritorialException.class);
		assertThatThrownBy(() -> NombreTerritorial.aNatural(nombre)).isInstanceOf(InvalidNombreTerritorialException.class);
		assertThatThrownBy(() -> new Comunidad(new CodigoComunidad("01"), nombre)).isInstanceOf(InvalidNombreTerritorialException.class);
		assertThatThrownBy(() -> new Provincia(new CodigoProvincia("01"), nombre, new CodigoComunidad("01"))).isInstanceOf(InvalidNombreTerritorialException.class);
		assertThatThrownBy(() -> new Municipio(new CodigoMunicipio("01001"), nombre)).isInstanceOf(InvalidNombreTerritorialException.class);
	}

	@Test
	void compruebaLongitudAntesYDespuesDeConvertir() {
		assertThat(NombreTerritorial.aIne("x".repeat(100))).hasSize(100);
		assertThat(NombreTerritorial.aIne("La " + "x".repeat(96))).hasSize(100);
		assertThatThrownBy(() -> NombreTerritorial.aIne("x".repeat(101))).isInstanceOf(InvalidNombreTerritorialException.class);
		assertThatThrownBy(() -> NombreTerritorial.aIne("La " + "x".repeat(97))).isInstanceOf(InvalidNombreTerritorialException.class);
		assertThatThrownBy(() -> NombreTerritorial.aNatural("x".repeat(101))).isInstanceOf(InvalidNombreTerritorialException.class);
	}

	/** Con la tilde como un carácter aparte, que MariaDB no compara como la letra acentuada. */
	@ParameterizedTest
	@CsvSource(delimiter = '|', textBlock = """
			Pen\u0303a|Peña
			Ga\u0301tova|Gátova
			La Pen\u0303a Ro\u0301ja|Peña Rója, La
			Regio\u0301n de Murcia|Murcia, Región de
			""")
	void juntaLasTildesConSuLetraAlPasarAlIne(String conTildesSueltas, String ine) {
		assertThat(NombreTerritorial.aIne(conTildesSueltas)).isEqualTo(ine);
	}

}
