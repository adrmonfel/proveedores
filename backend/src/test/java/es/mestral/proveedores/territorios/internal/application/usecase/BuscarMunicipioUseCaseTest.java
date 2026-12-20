package es.mestral.proveedores.territorios.internal.application.usecase;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.territorios.internal.domain.exception.MunicipioNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@ExtendWith(MockitoExtension.class)
class BuscarMunicipioUseCaseTest {

	@Mock
	private MunicipioService municipioService;

	@InjectMocks
	private BuscarMunicipioUseCase buscarMunicipio;

	@Test
	void devuelveElMunicipioConSuProvincia() {
		CodigoMunicipio codigo = new CodigoMunicipio("46250");
		MunicipioConProvincia encontrado = new MunicipioConProvincia(new Municipio(codigo, "València"),
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10")));
		when(municipioService.buscarPorCodigo(codigo)).thenReturn(Optional.of(encontrado));

		assertThat(buscarMunicipio.ejecutar("46250")).isEqualTo(encontrado);
	}

	@Test
	void lanzaUnaExcepcionSiElMunicipioNoExiste() {
		when(municipioService.buscarPorCodigo(new CodigoMunicipio("99999"))).thenReturn(Optional.empty());

		assertThatThrownBy(() -> buscarMunicipio.ejecutar("99999"))
				.isInstanceOf(MunicipioNotFoundException.class)
				.hasMessage("No existe ningún municipio con el código 99999");
	}

}
