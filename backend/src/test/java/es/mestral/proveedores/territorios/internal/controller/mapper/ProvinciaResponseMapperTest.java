package es.mestral.proveedores.territorios.internal.controller.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaResponse;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;

class ProvinciaResponseMapperTest {

	private final ProvinciaResponseMapper mapper = new ProvinciaResponseMapper();

	@Test
	void convierteTodosLosCampos() {
		ProvinciaResponse response = mapper.toResponse(
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10")));

		assertThat(response.codigo()).isEqualTo("46");
		assertThat(response.nombre()).isEqualTo("Valencia/València");
	}

	@Test
	void convierteTodosLosCamposDelDetalle() {
		ProvinciaDetalleResponse response = mapper.toDetalleResponse(new ProvinciaConRecuento(
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10")),
				new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana"), 266));

		assertThat(response.codigo()).isEqualTo("46");
		assertThat(response.nombre()).isEqualTo("Valencia/València");
		assertThat(response.comunidad().codigo()).isEqualTo("10");
		assertThat(response.comunidad().nombre()).isEqualTo("Comunitat Valenciana");
		assertThat(response.municipios()).isEqualTo(266);
	}

}
