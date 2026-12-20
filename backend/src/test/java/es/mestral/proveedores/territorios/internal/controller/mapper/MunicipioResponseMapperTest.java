package es.mestral.proveedores.territorios.internal.controller.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioResponse;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

class MunicipioResponseMapperTest {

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

}
