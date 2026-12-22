package es.mestral.proveedores.territorios.internal.controller.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResponse;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;

class ComunidadResponseMapperTest {

	private final ComunidadResponseMapper mapper = new ComunidadResponseMapper();

	@Test
	void convierteTodosLosCampos() {
		ComunidadResponse response = mapper.toResponse(
				new ComunidadConRecuentos(new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana"), 3, 542));

		assertThat(response.codigo()).isEqualTo("10");
		assertThat(response.nombre()).isEqualTo("Comunitat Valenciana");
		assertThat(response.provincias()).isEqualTo(3);
		assertThat(response.municipios()).isEqualTo(542);
	}

}
