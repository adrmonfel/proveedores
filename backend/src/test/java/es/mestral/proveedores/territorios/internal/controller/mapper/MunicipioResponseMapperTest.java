package es.mestral.proveedores.territorios.internal.controller.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResumenResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioCompletoResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.PaginaMunicipiosResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaResponse;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

class MunicipioResponseMapperTest {

	private static final MunicipioCompleto LAS_ROZAS = new MunicipioCompleto(new Municipio(new CodigoMunicipio("28127"), "Las Rozas de Madrid"),
			new Provincia(new CodigoProvincia("28"), "Madrid", new CodigoComunidad("13")),
			new Comunidad(new CodigoComunidad("13"), "Comunidad de Madrid"));

	private final MunicipioResponseMapper mapper = new MunicipioResponseMapper();

	@Test
	void convierteTodosLosCampos() {
		MunicipioResponse response = mapper.toResponse(new Municipio(new CodigoMunicipio("46250"), "València"));

		assertThat(response.codigo()).isEqualTo("46250");
		assertThat(response.nombre()).isEqualTo("València");
	}

	@Test
	void convierteTodosLosCamposDelDetalle() {
		MunicipioDetalleResponse response = mapper.toDetalleResponse(new MunicipioConProvincia(
				new Municipio(new CodigoMunicipio("46250"), "València"),
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10"))));

		assertThat(response.codigo()).isEqualTo("46250");
		assertThat(response.nombre()).isEqualTo("València");
		assertThat(response.provincia()).isEqualTo("46");
		assertThat(response.comunidad()).isEqualTo("10");
	}

	@Test
	void convierteTodosLosCamposDelMunicipioCompleto() {
		MunicipioCompletoResponse response = mapper.toCompletoResponse(LAS_ROZAS);

		assertThat(response.codigo()).isEqualTo("28127");
		assertThat(response.nombre()).isEqualTo("Las Rozas de Madrid");
		assertThat(response.provincia()).isEqualTo(new ProvinciaResponse("28", "Madrid"));
		assertThat(response.comunidad()).isEqualTo(new ComunidadResumenResponse("13", "Comunidad de Madrid"));
	}

	@Test
	void convierteTodosLosCamposDeLaPagina() {
		PaginaMunicipiosResponse response = mapper.toPaginaResponse(new Pagina<>(List.of(LAS_ROZAS), 41, 3, 20));

		assertThat(response.elementos()).containsExactly(mapper.toCompletoResponse(LAS_ROZAS));
		assertThat(response.total()).isEqualTo(41);
		assertThat(response.pagina()).isEqualTo(3);
		assertThat(response.tamano()).isEqualTo(20);
	}

}
