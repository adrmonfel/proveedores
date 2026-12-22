package es.mestral.proveedores.territorios.internal.application.usecase;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidCodigoMunicipioException;
import es.mestral.proveedores.territorios.internal.domain.exception.InvalidNombreTerritorialException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@ExtendWith(MockitoExtension.class)
class EditarMunicipioUseCaseTest {

	@Mock
	private MunicipioService municipioService;

	@InjectMocks
	private EditarMunicipioUseCase editarMunicipio;

	/** Sin código nuevo, conserva el que tiene. */
	@ParameterizedTest
	@CsvSource({ ", 03902", "03902, 03902", "46902, 46902" })
	void editaConElCodigoNuevoOConElActualSiNoSeDa(String nuevo, String resultante) {
		editarMunicipio.ejecutar("03902", nuevo, "Gátova");

		verify(municipioService).editar(new CodigoMunicipio("03902"),
				new Municipio(new CodigoMunicipio(resultante), "Gátova"));
	}

	@Test
	void noEditaConDatosNoValidos() {
		assertThatThrownBy(() -> editarMunicipio.ejecutar("0390", null, "Gátova"))
				.isInstanceOf(InvalidCodigoMunicipioException.class);
		assertThatThrownBy(() -> editarMunicipio.ejecutar("03902", "902", "Gátova"))
				.isInstanceOf(InvalidCodigoMunicipioException.class);
		assertThatThrownBy(() -> editarMunicipio.ejecutar("03902", "46902", " "))
				.isInstanceOf(InvalidNombreTerritorialException.class);
		verifyNoInteractions(municipioService);
	}

}
