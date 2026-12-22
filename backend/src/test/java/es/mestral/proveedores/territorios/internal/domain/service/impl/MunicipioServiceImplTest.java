package es.mestral.proveedores.territorios.internal.domain.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.exception.CambioCodigoMunicipioException;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.MunicipioNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.MunicipioRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;

@ExtendWith(MockitoExtension.class)
class MunicipioServiceImplTest {

	private static final Municipio VALENCIA = new Municipio(new CodigoMunicipio("46250"), "València");
	private static final CodigoProvincia ORIGEN = new CodigoProvincia("03");
	private static final CodigoProvincia DESTINO = new CodigoProvincia("46");
	private static final Provincia PROVINCIA_ORIGEN = new Provincia(ORIGEN, "Alicante/Alacant", new CodigoComunidad("10"));
	private static final Provincia PROVINCIA_DESTINO = new Provincia(DESTINO, "Valencia/València",
			new CodigoComunidad("10"));
	private static final Municipio MUNICIPIO = new Municipio(new CodigoMunicipio("03902"), "La Peña");
	private static final Municipio RENOMBRADO = new Municipio(MUNICIPIO.codigo(), "La Peña Nueva");
	private static final Municipio TRASLADADO = new Municipio(new CodigoMunicipio("46902"), "La Peña Nueva");

	@Mock
	private MunicipioRepository municipioRepository;

	@Mock
	private ProvinciaRepository provinciaRepository;

	@Mock
	private ComunidadRepository comunidadRepository;

	@InjectMocks
	private MunicipioServiceImpl service;

	@Test
	void listaLosMunicipiosDeLaProvinciaEnElOrdenDelRepositorio() {
		CodigoProvincia provincia = new CodigoProvincia("46");
		Municipio xativa = new Municipio(new CodigoMunicipio("46145"), "Xàtiva");
		when(provinciaRepository.existe(provincia)).thenReturn(true);
		when(municipioRepository.listarPorProvincia(provincia)).thenReturn(List.of(VALENCIA, xativa));

		assertThat(service.listarPorProvincia(provincia)).containsExactly(VALENCIA, xativa);
	}

	@Test
	void noListaLosMunicipiosDeUnaProvinciaQueNoExiste() {
		CodigoProvincia provincia = new CodigoProvincia("99");
		when(provinciaRepository.existe(provincia)).thenReturn(false);

		assertThatThrownBy(() -> service.listarPorProvincia(provincia))
				.isInstanceOf(ProvinciaNotFoundException.class)
				.hasMessage("No existe ninguna provincia con el código 99");
		verifyNoInteractions(municipioRepository);
	}

	@Test
	void buscaUnMunicipioConSuProvincia() {
		MunicipioConProvincia encontrado = new MunicipioConProvincia(VALENCIA,
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10")));
		when(municipioRepository.buscarPorCodigo(VALENCIA.codigo())).thenReturn(Optional.of(encontrado));

		assertThat(service.buscarPorCodigo(VALENCIA.codigo())).contains(encontrado);
	}

	@Test
	void noEncuentraUnMunicipioQueNoExiste() {
		CodigoMunicipio codigo = new CodigoMunicipio("46999");
		when(municipioRepository.buscarPorCodigo(codigo)).thenReturn(Optional.empty());

		assertThat(service.buscarPorCodigo(codigo)).isEmpty();
	}

	@Test
	void devuelveLaPaginaDelRepositorioSiExistenLosFiltros() {
		CodigoComunidad comunidad = new CodigoComunidad("10");
		CodigoProvincia provincia = new CodigoProvincia("46");
		ConsultaMunicipios consulta = new ConsultaMunicipios("valencia", comunidad, provincia, 1);
		Pagina<MunicipioCompleto> pagina = new Pagina<>(List.of(new MunicipioCompleto(VALENCIA,
				new Provincia(provincia, "Valencia/València", comunidad),
				new Comunidad(comunidad, "Comunitat Valenciana"))), 1, 1, 20);
		when(comunidadRepository.existe(comunidad)).thenReturn(true);
		when(provinciaRepository.existe(provincia)).thenReturn(true);
		when(municipioRepository.listar(consulta)).thenReturn(pagina);

		assertThat(service.listar(consulta)).isSameAs(pagina);
	}

	@Test
	void sinFiltrosNoCompruebaSiExisten() {
		ConsultaMunicipios consulta = new ConsultaMunicipios(null, null, null, 1);
		Pagina<MunicipioCompleto> pagina = new Pagina<>(List.of(), 0, 1, 20);
		when(municipioRepository.listar(consulta)).thenReturn(pagina);

		assertThat(service.listar(consulta)).isSameAs(pagina);
		verifyNoInteractions(comunidadRepository, provinciaRepository);
	}

	@Test
	void noListaConUnaComunidadQueNoExiste() {
		CodigoComunidad comunidad = new CodigoComunidad("99");
		ConsultaMunicipios consulta = new ConsultaMunicipios(null, comunidad, new CodigoProvincia("46"), 1);
		when(comunidadRepository.existe(comunidad)).thenReturn(false);

		assertThatThrownBy(() -> service.listar(consulta))
				.isInstanceOf(ComunidadNotFoundException.class)
				.hasMessage("No existe ninguna comunidad autónoma con el código 99");
		verifyNoInteractions(municipioRepository);
	}

	@Test
	void noListaConUnaProvinciaQueNoExiste() {
		CodigoComunidad comunidad = new CodigoComunidad("10");
		CodigoProvincia provincia = new CodigoProvincia("99");
		ConsultaMunicipios consulta = new ConsultaMunicipios(null, comunidad, provincia, 1);
		when(comunidadRepository.existe(comunidad)).thenReturn(true);
		when(provinciaRepository.existe(provincia)).thenReturn(false);

		assertThatThrownBy(() -> service.listar(consulta))
				.isInstanceOf(ProvinciaNotFoundException.class)
				.hasMessage("No existe ninguna provincia con el código 99");
		verifyNoInteractions(municipioRepository);
	}

	@Test
	void creaConLaProvinciaDelCodigoBloqueadaAntesDeComprobarCodigoYNombre() {
		MunicipioCompleto creado = completo(MUNICIPIO, PROVINCIA_ORIGEN);
		when(provinciaRepository.bloquear(ORIGEN)).thenReturn(Optional.of(PROVINCIA_ORIGEN));
		when(municipioRepository.crear(MUNICIPIO)).thenReturn(creado);

		assertThat(service.crear(MUNICIPIO)).isSameAs(creado);
		var orden = inOrder(provinciaRepository, municipioRepository);
		orden.verify(provinciaRepository).bloquear(ORIGEN);
		orden.verify(municipioRepository).existe(MUNICIPIO.codigo());
		orden.verify(municipioRepository).existeNombre(MUNICIPIO.nombre(), ORIGEN, null);
		orden.verify(municipioRepository).crear(MUNICIPIO);
	}

	@Test
	void noCreaEnUnaProvinciaQueNoExiste() {
		when(provinciaRepository.bloquear(ORIGEN)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.crear(MUNICIPIO))
				.isInstanceOf(ProvinciaNotFoundException.class)
				.hasMessage("No existe ninguna provincia con el código 03");
		verifyNoInteractions(municipioRepository);
	}

	@Test
	void rechazaElCodigoDuplicadoAlCrear() {
		when(provinciaRepository.bloquear(ORIGEN)).thenReturn(Optional.of(PROVINCIA_ORIGEN));
		when(municipioRepository.existe(MUNICIPIO.codigo())).thenReturn(true);

		assertThatThrownBy(() -> service.crear(MUNICIPIO)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("codigo"));
		verify(municipioRepository, never()).crear(MUNICIPIO);
	}

	@Test
	void rechazaElNombreDuplicadoEnLaProvinciaAlCrear() {
		when(provinciaRepository.bloquear(ORIGEN)).thenReturn(Optional.of(PROVINCIA_ORIGEN));
		when(municipioRepository.existeNombre(MUNICIPIO.nombre(), ORIGEN, null)).thenReturn(true);

		assertThatThrownBy(() -> service.crear(MUNICIPIO)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("nombre"));
		verify(municipioRepository, never()).crear(MUNICIPIO);
	}

	@Test
	void cambiaElNombreConLosBloqueosEnOrdenYExcluyeElCodigoPropio() {
		MunicipioCompleto editado = completo(RENOMBRADO, PROVINCIA_ORIGEN);
		existenLosDos(PROVINCIA_ORIGEN);
		when(municipioRepository.editar(RENOMBRADO)).thenReturn(editado);

		assertThat(service.editar(MUNICIPIO.codigo(), RENOMBRADO)).isSameAs(editado);
		var orden = inOrder(provinciaRepository, municipioRepository);
		orden.verify(provinciaRepository).bloquear(ORIGEN);
		orden.verify(municipioRepository).bloquear(MUNICIPIO.codigo());
		orden.verify(municipioRepository).existeNombre(RENOMBRADO.nombre(), ORIGEN, MUNICIPIO.codigo());
		orden.verify(municipioRepository).editar(RENOMBRADO);
		verifyNoMoreInteractions(municipioRepository);
	}

	@Test
	void rechazaElNombreDuplicadoAlEditar() {
		existenLosDos(PROVINCIA_ORIGEN);
		when(municipioRepository.existeNombre(RENOMBRADO.nombre(), ORIGEN, MUNICIPIO.codigo())).thenReturn(true);

		assertThatThrownBy(() -> service.editar(MUNICIPIO.codigo(), RENOMBRADO))
				.isInstanceOfSatisfying(ConflictoUnicidadException.class,
						ex -> assertThat(ex.getCampo()).isEqualTo("nombre"));
		verify(municipioRepository, never()).editar(RENOMBRADO);
	}

	/** Solo se bloquea la provincia de destino: la de origen no, para que dos traslados cruzados no se esperen. */
	@Test
	void trasladaConLaProvinciaDeDestinoBloqueadaYComprobandoSuCodigoYSuNombre() {
		MunicipioCompleto trasladado = completo(TRASLADADO, PROVINCIA_DESTINO);
		existenLosDos(PROVINCIA_DESTINO);
		when(municipioRepository.trasladar(MUNICIPIO.codigo(), TRASLADADO)).thenReturn(trasladado);

		assertThat(service.editar(MUNICIPIO.codigo(), TRASLADADO)).isSameAs(trasladado);
		var orden = inOrder(provinciaRepository, municipioRepository);
		orden.verify(provinciaRepository).bloquear(DESTINO);
		orden.verify(municipioRepository).bloquear(MUNICIPIO.codigo());
		orden.verify(municipioRepository).existe(TRASLADADO.codigo());
		orden.verify(municipioRepository).existeNombre(TRASLADADO.nombre(), DESTINO, null);
		orden.verify(municipioRepository).trasladar(MUNICIPIO.codigo(), TRASLADADO);
		verifyNoMoreInteractions(provinciaRepository);
	}

	@Test
	void rechazaElCodigoDuplicadoAlTrasladar() {
		existenLosDos(PROVINCIA_DESTINO);
		when(municipioRepository.existe(TRASLADADO.codigo())).thenReturn(true);

		assertThatThrownBy(() -> service.editar(MUNICIPIO.codigo(), TRASLADADO))
				.isInstanceOfSatisfying(ConflictoUnicidadException.class,
						ex -> assertThat(ex.getCampo()).isEqualTo("codigo"));
		verify(municipioRepository, never()).trasladar(MUNICIPIO.codigo(), TRASLADADO);
	}

	@Test
	void rechazaElNombreDuplicadoEnLaProvinciaDeDestinoAlTrasladar() {
		existenLosDos(PROVINCIA_DESTINO);
		when(municipioRepository.existeNombre(TRASLADADO.nombre(), DESTINO, null)).thenReturn(true);

		assertThatThrownBy(() -> service.editar(MUNICIPIO.codigo(), TRASLADADO))
				.isInstanceOfSatisfying(ConflictoUnicidadException.class,
						ex -> assertThat(ex.getCampo()).isEqualTo("nombre"));
		verify(municipioRepository, never()).trasladar(MUNICIPIO.codigo(), TRASLADADO);
	}

	@Test
	void noCambiaElCodigoDentroDeLaMismaProvincia() {
		existenLosDos(PROVINCIA_ORIGEN);

		assertThatThrownBy(() -> service.editar(MUNICIPIO.codigo(),
				new Municipio(new CodigoMunicipio("03903"), MUNICIPIO.nombre())))
				.isInstanceOf(CambioCodigoMunicipioException.class)
				.hasMessage("El código de un municipio solo cambia al trasladarlo a otra provincia");
		verify(municipioRepository).bloquear(MUNICIPIO.codigo());
		verifyNoMoreInteractions(municipioRepository);
	}

	@Test
	void noTrasladaAUnaProvinciaQueNoExiste() {
		when(provinciaRepository.bloquear(DESTINO)).thenReturn(Optional.empty());
		when(municipioRepository.bloquear(MUNICIPIO.codigo())).thenReturn(Optional.of(MUNICIPIO));

		assertThatThrownBy(() -> service.editar(MUNICIPIO.codigo(), TRASLADADO))
				.isInstanceOf(ProvinciaNotFoundException.class)
				.hasMessage("No existe ninguna provincia con el código 46");
		verify(municipioRepository, never()).trasladar(MUNICIPIO.codigo(), TRASLADADO);
	}

	@Test
	void avisaDelMunicipioSiNoExistenNiElNiLaProvinciaDeDestino() {
		when(provinciaRepository.bloquear(DESTINO)).thenReturn(Optional.empty());
		when(municipioRepository.bloquear(MUNICIPIO.codigo())).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.editar(MUNICIPIO.codigo(), TRASLADADO))
				.isInstanceOf(MunicipioNotFoundException.class)
				.hasMessage("No existe ningún municipio con el código 03902");
	}

	@Test
	void borraElMunicipioBloqueado() {
		when(municipioRepository.bloquear(MUNICIPIO.codigo())).thenReturn(Optional.of(MUNICIPIO));

		service.borrar(MUNICIPIO.codigo());
		var orden = inOrder(municipioRepository);
		orden.verify(municipioRepository).bloquear(MUNICIPIO.codigo());
		orden.verify(municipioRepository).borrar(MUNICIPIO.codigo());
	}

	@Test
	void noBorraUnMunicipioQueNoExiste() {
		when(municipioRepository.bloquear(MUNICIPIO.codigo())).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.borrar(MUNICIPIO.codigo())).isInstanceOf(MunicipioNotFoundException.class);
		verify(municipioRepository, never()).borrar(MUNICIPIO.codigo());
	}

	private void existenLosDos(Provincia provincia) {
		when(provinciaRepository.bloquear(provincia.codigo())).thenReturn(Optional.of(provincia));
		when(municipioRepository.bloquear(MUNICIPIO.codigo())).thenReturn(Optional.of(MUNICIPIO));
	}

	private static MunicipioCompleto completo(Municipio municipio, Provincia provincia) {
		return new MunicipioCompleto(municipio, provincia,
				new Comunidad(provincia.comunidad(), "Comunitat Valenciana"));
	}

}
