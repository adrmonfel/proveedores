package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;

class ComunidadEntityMapperTest {

	private final ComunidadEntityMapper mapper = new ComunidadEntityMapper();

	@Test
	void convierteTodosLosCampos() {
		Comunidad comunidad = mapper.toModel(new ComunidadEntity("10", "Comunitat Valenciana"));

		assertThat(comunidad.codigo()).isEqualTo(new CodigoComunidad("10"));
		assertThat(comunidad.nombre()).isEqualTo("Comunitat Valenciana");
	}

}
