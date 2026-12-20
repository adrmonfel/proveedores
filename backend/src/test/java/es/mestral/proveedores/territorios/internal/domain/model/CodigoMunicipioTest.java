package es.mestral.proveedores.territorios.internal.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidCodigoMunicipioException;

class CodigoMunicipioTest {

	@ParameterizedTest
	@ValueSource(strings = { "03014", "46250", "52001" })
	void guardaUnCodigoDeCincoCifras(String valor) {
		assertThat(new CodigoMunicipio(valor).valor()).isEqualTo(valor);
	}

	/** `٤٦٢٥٠` y `４６２５０` son cifras de otros alfabetos: Unicode las cuenta como cifras, pero el INE no las usa. */
	@ParameterizedTest
	@NullAndEmptySource
	@ValueSource(strings = { "46", "4625", "046250", "4625x", "x6250", "     ", " 46250", "46250 ", "46250\n", "-4625",
			"٤٦٢٥٠", "４６２５０" })
	void rechazaLoQueNoSonCincoCifras(String valor) {
		assertThatThrownBy(() -> new CodigoMunicipio(valor))
				.isInstanceOf(InvalidCodigoMunicipioException.class)
				.hasMessage("El código de municipio son cinco cifras");
	}

	@ParameterizedTest
	@CsvSource({ "03014, 03", "46250, 46", "52001, 52" })
	void deduceLaProvinciaDeSusDosPrimerasCifras(String municipio, String provincia) {
		assertThat(new CodigoMunicipio(municipio).provincia()).isEqualTo(new CodigoProvincia(provincia));
	}

}
