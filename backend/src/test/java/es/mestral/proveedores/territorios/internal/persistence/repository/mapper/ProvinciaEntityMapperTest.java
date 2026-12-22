package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;
import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaRecuento;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

class ProvinciaEntityMapperTest {

	private final ProvinciaEntityMapper mapper = new ProvinciaEntityMapper(new ComunidadEntityMapper());

	@Test
	void convierteTodosLosCampos() {
		Provincia provincia = mapper.toModel(new ProvinciaEntity("46", "Valencia/València", new ComunidadEntity("10", "Comunitat Valenciana")));

		assertThat(provincia.codigo()).isEqualTo(new CodigoProvincia("46"));
		assertThat(provincia.nombre()).isEqualTo("Valencia/València");
		assertThat(provincia.comunidad()).isEqualTo(new CodigoComunidad("10"));
	}

	@Test
	void convierteElNombreEnAmbosSentidos() {
		ComunidadEntity comunidad = new ComunidadEntity("04", "Balears, Illes");
		ProvinciaEntity entity = new ProvinciaEntity("07", "Balears, Illes", comunidad);
		Provincia modelo = mapper.toModel(entity);
		assertThat(modelo.nombre()).isEqualTo("Illes Balears");
		assertThat(mapper.toEntity(modelo, comunidad).getNombre()).isEqualTo("Balears, Illes");
		assertThat(mapper.toEntity(modelo, comunidad).getCodigo()).isEqualTo(entity.getCodigo());
	}

	@Test
	void convierteElRecuentoConSuComunidad() {
		ComunidadEntity comunidad = new ComunidadEntity("04", "Balears, Illes");
		ProvinciaConRecuento recuento = mapper.toModel(
				new ProvinciaRecuento(new ProvinciaEntity("07", "Balears, Illes", comunidad), comunidad, 67));

		assertThat(recuento.provincia())
				.isEqualTo(new Provincia(new CodigoProvincia("07"), "Illes Balears", new CodigoComunidad("04")));
		assertThat(recuento.comunidad()).isEqualTo(new Comunidad(new CodigoComunidad("04"), "Illes Balears"));
		assertThat(recuento.municipios()).isEqualTo(67);
	}

}
