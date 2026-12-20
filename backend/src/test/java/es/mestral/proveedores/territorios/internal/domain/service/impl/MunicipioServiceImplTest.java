package es.mestral.proveedores.territorios.internal.domain.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.repository.MunicipioRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;

@ExtendWith(MockitoExtension.class)
class MunicipioServiceImplTest {

	private static final Municipio VALENCIA = new Municipio(new CodigoMunicipio("46250"), "València");

	@Mock
	private MunicipioRepository municipioRepository;

	@Mock
	private ProvinciaRepository provinciaRepository;

	@InjectMocks
	private MunicipioServiceImpl service;

	@Test
	void listaLosMunicipiosDeLaProvinciaEnElOrdenDelRepositorio() {
		CodigoProvincia provincia = new CodigoProvincia("46");
		Municipio xativa = new Municipio(new CodigoMunicipio("46145"), "Xàtiva");
		when(provinciaRepository.existe(provincia)).thenReturn(true);
		when(municipioRepository.listarPorProvincia(provincia)).thenReturn(List.of(VALENCIA, xativa));

		assertThat(service.listarPorProvincia(provincia)).containsExactly(VALENCIA, xativa);
	}

	@Test
	void noListaLosMunicipiosDeUnaProvinciaQueNoExiste() {
		CodigoProvincia provincia = new CodigoProvincia("99");
		when(provinciaRepository.existe(provincia)).thenReturn(false);

		assertThatThrownBy(() -> service.listarPorProvincia(provincia))
				.isInstanceOf(ProvinciaNotFoundException.class)
				.hasMessage("No existe ninguna provincia con el código 99");
		verifyNoInteractions(municipioRepository);
	}

	@Test
	void buscaUnMunicipioConSuProvincia() {
		MunicipioConProvincia encontrado = new MunicipioConProvincia(VALENCIA,
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10")));
		when(municipioRepository.buscarPorCodigo(VALENCIA.codigo())).thenReturn(Optional.of(encontrado));

		assertThat(service.buscarPorCodigo(VALENCIA.codigo())).contains(encontrado);
	}

	@Test
	void noEncuentraUnMunicipioQueNoExiste() {
		CodigoMunicipio codigo = new CodigoMunicipio("46999");
		when(municipioRepository.buscarPorCodigo(codigo)).thenReturn(Optional.empty());

		assertThat(service.buscarPorCodigo(codigo)).isEmpty();
	}

}
