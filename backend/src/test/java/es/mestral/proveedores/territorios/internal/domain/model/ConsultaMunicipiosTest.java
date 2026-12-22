package es.mestral.proveedores.territorios.internal.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class ConsultaMunicipiosTest {

	@ParameterizedTest
	@NullSource
	@ValueSource(strings = { "", "   ", "\t" })
	void sinBusquedaOEnBlancoNoSeBusca(String busqueda) {
		assertThat(new ConsultaMunicipios(busqueda, null, null, 1).busqueda()).isNull();
	}

	@Test
	void conservaLosEspaciosExterioresDeLaBusqueda() {
		assertThat(new ConsultaMunicipios(" las Rozas ", null, null, 1).busqueda()).isEqualTo(" las Rozas ");
	}

	@Test
	void juntaCadaLetraConSuTilde() {
		assertThat(new ConsultaMunicipios("Pen\u0303a", null, null, 1).busqueda()).isEqualTo("Pe\u00f1a");
	}

	/** La última es la mayor página que admite el contrato: en un int se desbordaría y saldría negativo. */
	@ParameterizedTest
	@CsvSource({ "1, 0", "2, 20", "407, 8120", "2147483647, 42949672920" })
	void cuentaLosQueHayAntesDeLaPagina(int pagina, long anteriores) {
		assertThat(new ConsultaMunicipios(null, null, null, pagina).anteriores()).isEqualTo(anteriores);
	}

	@ParameterizedTest
	@ValueSource(ints = { 0, -1 })
	void laPrimeraPaginaEsLa1(int pagina) {
		assertThatThrownBy(() -> new ConsultaMunicipios(null, null, null, pagina))
				.isInstanceOf(IllegalArgumentException.class);
	}

}
