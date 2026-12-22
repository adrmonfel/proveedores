package es.mestral.proveedores.territorios.internal.persistence.repository.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.persistence.dao.MunicipioDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ComunidadEntityMapper;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.MunicipioEntityMapper;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ProvinciaEntityMapper;

@ExtendWith(MockitoExtension.class)
class MunicipioRepositoryImplTest {

	@Mock
	private MunicipioDao municipioDao;

	@Mock
	private ProvinciaDao provinciaDao;

	private MunicipioRepositoryImpl repository;

	@BeforeEach
	void crear() {
		ComunidadEntityMapper comunidadMapper = new ComunidadEntityMapper();
		repository = new MunicipioRepositoryImpl(municipioDao, provinciaDao, new MunicipioEntityMapper(),
				new ProvinciaEntityMapper(comunidadMapper), comunidadMapper);
	}

	@Test
	void devuelveLaPaginaConElTotalYLosTresNombresNaturales() {
		ProvinciaEntity provincia = new ProvinciaEntity("07", "Balears, Illes",
				new ComunidadEntity("04", "Balears, Illes"));
		when(municipioDao.contar("salines", "04", "07")).thenReturn(21L);
		when(municipioDao.listar("salines", "04", "07", 20, 20)).thenReturn(List.of(
				new MunicipioEntity("07059", "Salines, Ses", "Ses Salines", provincia)));

		Pagina<MunicipioCompleto> pagina = repository.listar(new ConsultaMunicipios("salines",
				new CodigoComunidad("04"), new CodigoProvincia("07"), 2));

		assertThat(pagina).isEqualTo(new Pagina<>(List.of(new MunicipioCompleto(
				new Municipio(new CodigoMunicipio("07059"), "Ses Salines"),
				new Provincia(new CodigoProvincia("07"), "Illes Balears", new CodigoComunidad("04")),
				new Comunidad(new CodigoComunidad("04"), "Illes Balears"))), 21, 2, 20));
	}

	/** La mayor página posible también: lo que hay antes de ella no cabe en el int que admite JPA. */
	@ParameterizedTest
	@ValueSource(ints = { 3, 2147483647 })
	void despuesDeLaUltimaPaginaDaElTotalSinPedirFilas(int numero) {
		when(municipioDao.contar(null, null, null)).thenReturn(40L);

		assertThat(repository.listar(new ConsultaMunicipios(null, null, null, numero)))
				.isEqualTo(new Pagina<>(List.of(), 40, numero, 20));
		verify(municipioDao, never()).listar(any(), any(), any(), anyInt(), anyInt());
	}

	/** La provincia es la de las dos primeras cifras del código de destino, no la que tenía el municipio. */
	@Test
	void trasladaALaProvinciaDelCodigoDeDestinoConLosDosNombres() {
		ProvinciaEntity provincia = new ProvinciaEntity("07", "Balears, Illes",
				new ComunidadEntity("04", "Balears, Illes"));
		when(provinciaDao.referencia("07")).thenReturn(provincia);
		when(municipioDao.trasladar(eq("46902"), any())).thenAnswer(llamada -> llamada.getArgument(1));

		MunicipioCompleto trasladado = repository.trasladar(new CodigoMunicipio("46902"),
				new Municipio(new CodigoMunicipio("07902"), "Ses Salines Noves"));

		ArgumentCaptor<MunicipioEntity> guardado = ArgumentCaptor.captor();
		verify(municipioDao).trasladar(eq("46902"), guardado.capture());
		assertThat(guardado.getValue().getCodigo()).isEqualTo("07902");
		assertThat(guardado.getValue().getNombre()).isEqualTo("Salines Noves, Ses");
		assertThat(guardado.getValue().getNombreNatural()).isEqualTo("Ses Salines Noves");
		assertThat(guardado.getValue().getProvincia()).isSameAs(provincia);
		assertThat(trasladado).isEqualTo(new MunicipioCompleto(
				new Municipio(new CodigoMunicipio("07902"), "Ses Salines Noves"),
				new Provincia(new CodigoProvincia("07"), "Illes Balears", new CodigoComunidad("04")),
				new Comunidad(new CodigoComunidad("04"), "Illes Balears")));
	}

	@Test
	void comparaElNombreEnFormaIneDentroDeLaProvincia() {
		when(municipioDao.existeNombre("Salines, Ses", "07", "07902")).thenReturn(true);

		assertThat(repository.existeNombre("Ses Salines", new CodigoProvincia("07"), new CodigoMunicipio("07902")))
				.isTrue();
		assertThat(repository.existeNombre("Ses Salines", new CodigoProvincia("07"), null)).isFalse();
		verify(municipioDao).existeNombre("Salines, Ses", "07", null);
	}

}
