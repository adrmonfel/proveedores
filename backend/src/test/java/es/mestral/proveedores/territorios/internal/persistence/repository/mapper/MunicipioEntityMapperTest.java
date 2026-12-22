package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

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

		Municipio municipio = mapper.toModel(new MunicipioEntity("46250", "València", "València", provincia));

		assertThat(municipio.codigo()).isEqualTo(new CodigoMunicipio("46250"));
		assertThat(municipio.nombre()).isEqualTo("València");
	}

	@Test
	void convierteElNombreEnAmbosSentidos() {
		ProvinciaEntity provincia = new ProvinciaEntity("03", "Alicante/Alacant", new ComunidadEntity("10", "Comunitat Valenciana"));
		MunicipioEntity entity = new MunicipioEntity("03011", "Alfàs del Pi, l'", "l'Alfàs del Pi", provincia);
		Municipio modelo = mapper.toModel(entity);
		assertThat(modelo.nombre()).isEqualTo("l'Alfàs del Pi");
		assertThat(mapper.toEntity(modelo, provincia).getNombre()).isEqualTo("Alfàs del Pi, l'");
		assertThat(mapper.toEntity(modelo, provincia).getCodigo()).isEqualTo(entity.getCodigo());
		assertThat(mapper.toEntity(modelo, provincia).getNombreNatural()).isEqualTo(entity.getNombreNatural());
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', textBlock = """
			Las Rozas de Madrid|Rozas de Madrid, Las|Las Rozas de Madrid
			Rozas de Madrid, Las|Rozas de Madrid, Las|Las Rozas de Madrid
			Os de Balaguer|Os de Balaguer|Os de Balaguer
			""")
	void guardaElNombreDelIneYElNaturalQueSaleDeEl(String escrito, String ine, String natural) {
		ProvinciaEntity provincia = new ProvinciaEntity("28", "Madrid", new ComunidadEntity("13", "Madrid, Comunidad de"));

		MunicipioEntity entity = mapper.toEntity(new Municipio(new CodigoMunicipio("28127"), escrito), provincia);

		assertThat(entity.getNombre()).isEqualTo(ine);
		assertThat(entity.getNombreNatural()).isEqualTo(natural);
		assertThat(entity.getProvincia()).isSameAs(provincia);
	}

	/** Si no, la búsqueda, que las junta, no encontraría el municipio. */
	@Test
	void guardaLosDosNombresConLasTildesJuntas() {
		ProvinciaEntity provincia = new ProvinciaEntity("46", "Valencia/València", new ComunidadEntity("10", "Comunitat Valenciana"));

		MunicipioEntity entity = mapper.toEntity(new Municipio(new CodigoMunicipio("46902"), "La Pen\u0303a"), provincia);

		assertThat(entity.getNombre()).isEqualTo("Peña, La");
		assertThat(entity.getNombreNatural()).isEqualTo("La Peña");
	}

}
