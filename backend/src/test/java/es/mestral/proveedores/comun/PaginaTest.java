package es.mestral.proveedores.comun;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

class PaginaTest {
	@Test
	void conservaLosElementosYLosMetadatosDeLaConsulta() {
		List<String> elementos = new ArrayList<>(List.of("A", "B"));
		Pagina<String> pagina = new Pagina<>(elementos, 12, 2, 2);
		elementos.clear();

		assertThat(pagina.elementos()).containsExactly("A", "B");
		assertThat(pagina.total()).isEqualTo(12);
		assertThat(pagina.pagina()).isEqualTo(2);
		assertThat(pagina.tamano()).isEqualTo(2);
		assertThatThrownBy(() -> pagina.elementos().add("C")).isInstanceOf(UnsupportedOperationException.class);
	}

	@Test
	void admiteResultadosVaciosYUltimaPaginaParcial() {
		assertThat(new Pagina<>(List.of(), 0, 1, 20).elementos()).isEmpty();
		assertThat(new Pagina<>(List.of(), 20, 2, 20).elementos()).isEmpty();
		assertThat(new Pagina<>(List.of("Último"), 21, 2, 20).elementos()).containsExactly("Último");
	}

	@Test
	void rechazaMetadatosIncoherentes() {
		assertThatThrownBy(() -> new Pagina<>(List.of(), 0, 0, 20)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new Pagina<>(List.of(), 0, 1, 0)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new Pagina<>(List.of(), -1, 1, 20)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new Pagina<>(List.of("A", "B"), 2, 1, 1)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new Pagina<>(List.of("A"), 0, 1, 20)).isInstanceOf(IllegalArgumentException.class);
	}
}
