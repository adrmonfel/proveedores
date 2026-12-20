package es.mestral.proveedores.territorios.internal.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.territorios.dto.MunicipioResumen;
import es.mestral.proveedores.territorios.internal.domain.exception.InvalidCodigoMunicipioException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@ExtendWith(MockitoExtension.class)
class TerritoriosModuleImplTest {

	@Mock
	private MunicipioService municipioService;

	@InjectMocks
	private TerritoriosModuleImpl territoriosModule;

	@Test
	void resumeElMunicipioYSuProvincia() {
		CodigoMunicipio codigo = new CodigoMunicipio("30043");
		when(municipioService.buscarPorCodigo(codigo)).thenReturn(Optional.of(new MunicipioConProvincia(
				new Municipio(codigo, "Yecla"),
				new Provincia(new CodigoProvincia("30"), "Murcia", new CodigoComunidad("14")))));

		assertThat(territoriosModule.buscarMunicipio("30043"))
				.contains(new MunicipioResumen("30043", "Yecla", "30", "Murcia"));
	}

	@Test
	void devuelveVacioSiElMunicipioNoExiste() {
		when(municipioService.buscarPorCodigo(new CodigoMunicipio("46999"))).thenReturn(Optional.empty());

		assertThat(territoriosModule.buscarMunicipio("46999")).isEmpty();
	}

	/** Los demás formatos incorrectos los prueba `CodigoMunicipioTest`. */
	@ParameterizedTest
	@NullSource
	@ValueSource(strings = "4625x")
	void rechazaUnCodigoMalFormado(String codigo) {
		assertThatThrownBy(() -> territoriosModule.buscarMunicipio(codigo))
				.isInstanceOf(InvalidCodigoMunicipioException.class);
		verifyNoInteractions(municipioService);
	}

}
