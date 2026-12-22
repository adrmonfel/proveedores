package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.sql.SQLException;

import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;
import jakarta.persistence.EntityManager;

/** Las consultas las prueban los tests de API, con la base de datos de verdad. */
@ExtendWith(MockitoExtension.class)
class MunicipioDaoImplTest {

	private static final ProvinciaEntity PROVINCIA = new ProvinciaEntity("46", "Valencia/València",
			new ComunidadEntity("10", "Comunitat Valenciana"));

	private final MunicipioEntity origen = new MunicipioEntity("12902", "Gátova", "Gátova", null);
	private final MunicipioEntity destino = new MunicipioEntity("46902", "Gátova", "Gátova", PROVINCIA);

	@Mock
	private EntityManager entityManager;

	@InjectMocks
	private MunicipioDaoImpl dao;

	/** El servicio pone en fila las escrituras de una provincia, y la restricción queda como última defensa. */
	@ParameterizedTest
	@CsvSource({ "PRIMARY, codigo, código", "uk_municipio_provincia_nombre, nombre, nombre" })
	void traduceLasRestriccionesDeSuTablaAlCampoRepetido(String restriccion, String campo, String enElMensaje) {
		doThrow(new ConstraintViolationException("", new SQLException(), restriccion)).when(entityManager).flush();

		assertThatThrownBy(() -> dao.crear(destino))
				.hasMessage("Ya existe un municipio con ese " + enElMensaje)
				.isInstanceOfSatisfying(ConflictoUnicidadException.class,
						ex -> assertThat(ex.getCampo()).isEqualTo(campo));
	}

	/** El código de una entidad manejada no se puede cambiar. */
	@Test
	void trasladaCreandoElDestinoYBorrandoElOrigenSinTocarlo() {
		when(entityManager.find(MunicipioEntity.class, "12902")).thenReturn(origen);

		assertThat(dao.trasladar("12902", destino)).isSameAs(destino);
		verify(entityManager).persist(destino);
		verify(entityManager).remove(origen);
		verify(entityManager).flush();
		assertThat(origen.getCodigo()).isEqualTo("12902");
	}

}
