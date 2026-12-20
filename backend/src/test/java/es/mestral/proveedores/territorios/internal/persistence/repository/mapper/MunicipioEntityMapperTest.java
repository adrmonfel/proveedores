package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

class MunicipioEntityMapperTest {

	private final MunicipioEntityMapper mapper = new MunicipioEntityMapper();

	@Test
	void convierteTodosLosCampos() {
		ProvinciaEntity provincia = new ProvinciaEntity("46", "Valencia/València", new ComunidadEntity("10", "Comunitat Valenciana"));

		Municipio municipio = mapper.toModel(new MunicipioEntity("46250", "València", provincia));

		assertThat(municipio.codigo()).isEqualTo(new CodigoMunicipio("46250"));
		assertThat(municipio.nombre()).isEqualTo("València");
	}

}
