package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Que MariaDB busca así, literalmente, lo comprueban los tests de API. */
class PatronLikeTest {

	@ParameterizedTest
	@CsvSource(delimiter = '|', ignoreLeadingAndTrailingWhitespace = false, textBlock = """
			las rozas|%las rozas%
			 de |% de %
			%|%!%%
			_|%!_%
			!|%!!%
			50%_!a|%50!%!_!!a%
			\\|%\\%
			l'Alfàs|%l'Alfàs%
			""", quoteCharacter = '"')
	void buscaElTextoTalCualEnCualquierParteDelNombre(String texto, String patron) {
		assertThat(PatronLike.contiene(texto)).isEqualTo(patron);
	}

}
