package es.mestral.proveedores.territorios.internal.controller.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResponse;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;

class ComunidadResponseMapperTest {

	private final ComunidadResponseMapper mapper = new ComunidadResponseMapper();

	@Test
	void convierteTodosLosCampos() {
		ComunidadResponse response = mapper.toResponse(
				new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana"));

		assertThat(response.codigo()).isEqualTo("10");
		assertThat(response.nombre()).isEqualTo("Comunitat Valenciana");
	}

}
