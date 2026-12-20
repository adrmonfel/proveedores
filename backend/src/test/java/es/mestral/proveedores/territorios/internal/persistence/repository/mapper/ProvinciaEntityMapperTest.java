package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

class ProvinciaEntityMapperTest {

	private final ProvinciaEntityMapper mapper = new ProvinciaEntityMapper();

	@Test
	void convierteTodosLosCampos() {
		Provincia provincia = mapper.toModel(new ProvinciaEntity("46", "Valencia/València", new ComunidadEntity("10", "Comunitat Valenciana")));

		assertThat(provincia.codigo()).isEqualTo(new CodigoProvincia("46"));
		assertThat(provincia.nombre()).isEqualTo("Valencia/València");
		assertThat(provincia.comunidad()).isEqualTo(new CodigoComunidad("10"));
	}

}
