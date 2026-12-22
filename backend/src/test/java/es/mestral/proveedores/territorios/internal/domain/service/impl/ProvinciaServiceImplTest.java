package es.mestral.proveedores.territorios.internal.domain.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.comun.ConflictoDependenciasException;
import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;

@ExtendWith(MockitoExtension.class)
class ProvinciaServiceImplTest {

	private static final CodigoProvincia CODIGO = new CodigoProvincia("60");
	private static final CodigoComunidad DESTINO = new CodigoComunidad("80");
	private static final Comunidad COMUNIDAD = new Comunidad(DESTINO, "Comunidad de Prueba");
	private static final Provincia PROVINCIA = new Provincia(CODIGO, "La Peña", DESTINO);
	private static final Provincia EN_ORIGEN = new Provincia(CODIGO, "La Peña", new CodigoComunidad("10"));
	private static final ProvinciaConRecuento GUARDADA = new ProvinciaConRecuento(PROVINCIA, COMUNIDAD, 0);

	@Mock
	private ProvinciaRepository provinciaRepository;

	@Mock
	private ComunidadRepository comunidadRepository;

	@InjectMocks
	private ProvinciaServiceImpl service;

	@Test
	void listaLasProvinciasDeLaComunidadEnElOrdenDelRepositorio() {
		CodigoComunidad comunidad = new CodigoComunidad("10");
		Provincia alicante = new Provincia(new CodigoProvincia("03"), "Alicante/Alacant", comunidad);
		Provincia valencia = new Provincia(new CodigoProvincia("46"), "Valencia/València", comunidad);
		when(comunidadRepository.existe(comunidad)).thenReturn(true);
		when(provinciaRepository.listarPorComunidad(comunidad)).thenReturn(List.of(alicante, valencia));

		assertThat(service.listarPorComunidad(comunidad)).containsExactly(alicante, valencia);
	}

	@Test
	void noListaLasProvinciasDeUnaComunidadQueNoExiste() {
		CodigoComunidad comunidad = new CodigoComunidad("99");
		when(comunidadRepository.existe(comunidad)).thenReturn(false);

		assertThatThrownBy(() -> service.listarPorComunidad(comunidad))
				.isInstanceOf(ComunidadNotFoundException.class)
				.hasMessage("No existe ninguna comunidad autónoma con el código 99");
		verifyNoInteractions(provinciaRepository);
	}

	@Test
	void listaConRecuentoTodasLasProvinciasSiNoHayFiltro() {
		when(provinciaRepository.listarConRecuento(null)).thenReturn(List.of(GUARDADA));

		assertThat(service.listarConRecuento(null)).containsExactly(GUARDADA);
		verifyNoInteractions(comunidadRepository);
	}

	@Test
	void listaConRecuentoLasProvinciasDeLaComunidadDelFiltro() {
		when(comunidadRepository.existe(DESTINO)).thenReturn(true);
		when(provinciaRepository.listarConRecuento(DESTINO)).thenReturn(List.of(GUARDADA));

		assertThat(service.listarConRecuento(DESTINO)).containsExactly(GUARDADA);
	}

	@Test
	void noListaConRecuentoSiLaComunidadDelFiltroNoExiste() {
		assertThatThrownBy(() -> service.listarConRecuento(DESTINO)).isInstanceOf(ComunidadNotFoundException.class);
		verifyNoInteractions(provinciaRepository);
	}

	@Test
	void creaConLaComunidadBloqueadaAntesDeComprobarCodigoYNombre() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.of(COMUNIDAD));
		when(provinciaRepository.crear(PROVINCIA)).thenReturn(GUARDADA);

		assertThat(service.crear(PROVINCIA)).isEqualTo(GUARDADA);
		var orden = inOrder(comunidadRepository, provinciaRepository);
		orden.verify(comunidadRepository).bloquear(DESTINO);
		orden.verify(provinciaRepository).existe(CODIGO);
		orden.verify(provinciaRepository).existeNombre(PROVINCIA.nombre(), null);
		orden.verify(provinciaRepository).crear(PROVINCIA);
	}

	@Test
	void noCreaEnUnaComunidadQueNoExiste() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.crear(PROVINCIA)).isInstanceOf(ComunidadNotFoundException.class);
		verifyNoInteractions(provinciaRepository);
	}

	@Test
	void rechazaElCodigoDuplicadoAlCrear() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.of(COMUNIDAD));
		when(provinciaRepository.existe(CODIGO)).thenReturn(true);

		assertThatThrownBy(() -> service.crear(PROVINCIA)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("codigo"));
		verify(provinciaRepository, never()).crear(PROVINCIA);
	}

	@Test
	void rechazaElNombreDuplicadoAlCrear() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.of(COMUNIDAD));
		when(provinciaRepository.existeNombre(PROVINCIA.nombre(), null)).thenReturn(true);

		assertThatThrownBy(() -> service.crear(PROVINCIA)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("nombre"));
		verify(provinciaRepository, never()).crear(PROVINCIA);
	}

	/** La provincia estaba en otra comunidad: se bloquea la de destino, siempre antes que la provincia. */
	@Test
	void cambiaDeComunidadConLosBloqueosEnOrdenYExcluyeElCodigoPropio() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.of(COMUNIDAD));
		when(provinciaRepository.bloquear(CODIGO)).thenReturn(Optional.of(EN_ORIGEN));
		when(provinciaRepository.editar(PROVINCIA)).thenReturn(GUARDADA);

		assertThat(service.editar(PROVINCIA)).isEqualTo(GUARDADA);
		var orden = inOrder(comunidadRepository, provinciaRepository);
		orden.verify(comunidadRepository).bloquear(DESTINO);
		orden.verify(provinciaRepository).bloquear(CODIGO);
		orden.verify(provinciaRepository).existeNombre(PROVINCIA.nombre(), CODIGO);
		orden.verify(provinciaRepository).editar(PROVINCIA);
	}

	@Test
	void rechazaElNombreDuplicadoAlEditar() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.of(COMUNIDAD));
		when(provinciaRepository.bloquear(CODIGO)).thenReturn(Optional.of(EN_ORIGEN));
		when(provinciaRepository.existeNombre(PROVINCIA.nombre(), CODIGO)).thenReturn(true);

		assertThatThrownBy(() -> service.editar(PROVINCIA)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("nombre"));
		verify(provinciaRepository, never()).editar(PROVINCIA);
	}

	@Test
	void noCambiaAUnaComunidadQueNoExiste() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.empty());
		when(provinciaRepository.bloquear(CODIGO)).thenReturn(Optional.of(EN_ORIGEN));

		assertThatThrownBy(() -> service.editar(PROVINCIA)).isInstanceOf(ComunidadNotFoundException.class);
		verify(provinciaRepository, never()).editar(PROVINCIA);
	}

	@Test
	void avisaDeLaProvinciaSiNoExistenNiEllaNiLaComunidad() {
		when(comunidadRepository.bloquear(DESTINO)).thenReturn(Optional.empty());
		when(provinciaRepository.bloquear(CODIGO)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.editar(PROVINCIA)).isInstanceOf(ProvinciaNotFoundException.class);
	}

	@Test
	void bloqueaLaProvinciaAntesDeContarSusMunicipiosYLaBorraSiNoTiene() {
		when(provinciaRepository.bloquear(CODIGO)).thenReturn(Optional.of(PROVINCIA));

		service.borrar(CODIGO);
		var orden = inOrder(provinciaRepository);
		orden.verify(provinciaRepository).bloquear(CODIGO);
		orden.verify(provinciaRepository).contarMunicipios(CODIGO);
		orden.verify(provinciaRepository).borrar(CODIGO);
	}

	@ParameterizedTest
	@CsvSource({ "1, 1 municipio", "2, 2 municipios" })
	void noBorraSiTieneMunicipios(long municipios, String dependientes) {
		when(provinciaRepository.bloquear(CODIGO)).thenReturn(Optional.of(PROVINCIA));
		when(provinciaRepository.contarMunicipios(CODIGO)).thenReturn(municipios);

		assertThatThrownBy(() -> service.borrar(CODIGO))
				.hasMessage("La Peña no se puede borrar porque tiene " + dependientes)
				.isInstanceOfSatisfying(ConflictoDependenciasException.class, ex -> {
					assertThat(ex.getDependiente()).isEqualTo("municipios");
					assertThat(ex.getCantidad()).isEqualTo(municipios);
				});
		verify(provinciaRepository, never()).borrar(CODIGO);
	}

	@Test
	void noBorraUnaProvinciaQueNoExiste() {
		when(provinciaRepository.bloquear(CODIGO)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.borrar(CODIGO)).isInstanceOf(ProvinciaNotFoundException.class);
		verify(provinciaRepository, never()).borrar(CODIGO);
	}

}
