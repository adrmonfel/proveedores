package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.SQLException;

import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import es.mestral.proveedores.comun.ConflictoUnicidadException;

class RestriccionesUnicidadTest {

	private final RestriccionesUnicidad unicidad = new RestriccionesUnicidad("uk_provincia_nombre", "una provincia");

	@ParameterizedTest
	@CsvSource({ "PRIMARY, codigo, código", "provincia.PRIMARY, codigo, código",
			"uk_provincia_nombre, nombre, nombre", "provincia.uk_provincia_nombre, nombre, nombre" })
	void identificaElCampoPorLaRestriccion(String restriccion, String campo, String enElMensaje) {
		assertThat(unicidad.traducir(incumplimiento(restriccion)))
				.hasMessage("Ya existe una provincia con ese " + enElMensaje)
				.isInstanceOfSatisfying(ConflictoUnicidadException.class,
						ex -> assertThat(ex.getCampo()).isEqualTo(campo));
	}

	@ParameterizedTest
	@NullSource
	@ValueSource(strings = "fk_provincia_comunidad_autonoma")
	void conservaElErrorDeOtrasRestricciones(String restriccion) {
		ConstraintViolationException ex = incumplimiento(restriccion);

		assertThat(unicidad.traducir(ex)).isSameAs(ex);
	}

	private static ConstraintViolationException incumplimiento(String restriccion) {
		return new ConstraintViolationException("", new SQLException(), restriccion);
	}

}
