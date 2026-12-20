package es.mestral.proveedores.territorios.internal.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidCodigoProvinciaException;

class CodigoProvinciaTest {

	@ParameterizedTest
	@ValueSource(strings = { "03", "46", "52" })
	void guardaUnCodigoDeDosCifras(String valor) {
		assertThat(new CodigoProvincia(valor).valor()).isEqualTo(valor);
	}

	/** `٤٦` y `４６` son cifras de otros alfabetos: Unicode las cuenta como cifras, pero el INE no las usa. */
	@ParameterizedTest
	@NullAndEmptySource
	@ValueSource(strings = { "4", "046", "4x", "xx", "  ", " 46", "46 ", "46\n", "-4", "٤٦", "４６" })
	void rechazaLoQueNoSonDosCifras(String valor) {
		assertThatThrownBy(() -> new CodigoProvincia(valor))
				.isInstanceOf(InvalidCodigoProvinciaException.class)
				.hasMessage("El código de provincia son dos cifras");
	}

}
