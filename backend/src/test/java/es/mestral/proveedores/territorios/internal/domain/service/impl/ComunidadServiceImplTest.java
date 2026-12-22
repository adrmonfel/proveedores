package es.mestral.proveedores.territorios.internal.domain.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.comun.ConflictoDependenciasException;
import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;

@ExtendWith(MockitoExtension.class)
class ComunidadServiceImplTest {
	private static final CodigoComunidad CODIGO = new CodigoComunidad("00");
	private static final Comunidad COMUNIDAD = new Comunidad(CODIGO, "La Peña");
	private static final ComunidadConRecuentos CREADA = new ComunidadConRecuentos(COMUNIDAD, 0, 0);

	@Mock
	private ComunidadRepository comunidadRepository;
	@InjectMocks
	private ComunidadServiceImpl service;

	@Test
	void listaLasComunidadesEnElOrdenDelRepositorio() {
		var ceuta = new ComunidadConRecuentos(new Comunidad(new CodigoComunidad("18"), "Ceuta"), 1, 1);
		var valenciana = new ComunidadConRecuentos(new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana"), 3, 542);
		when(comunidadRepository.listar()).thenReturn(List.of(ceuta, valenciana));
		assertThat(service.listar()).containsExactly(ceuta, valenciana);
	}

	@Test
	void creaUnaComunidadSiCodigoYNombreEstanLibres() {
		when(comunidadRepository.crear(COMUNIDAD)).thenReturn(CREADA);
		assertThat(service.crear(COMUNIDAD)).isEqualTo(CREADA);
		var orden = inOrder(comunidadRepository);
		orden.verify(comunidadRepository).existe(CODIGO);
		orden.verify(comunidadRepository).existeNombre(COMUNIDAD.nombre(), null);
		orden.verify(comunidadRepository).crear(COMUNIDAD);
	}

	@Test
	void rechazaCodigoDuplicado() {
		when(comunidadRepository.existe(CODIGO)).thenReturn(true);
		assertThatThrownBy(() -> service.crear(COMUNIDAD)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("codigo"));
		verify(comunidadRepository, never()).crear(COMUNIDAD);
	}

	@Test
	void rechazaNombreDuplicado() {
		when(comunidadRepository.existeNombre(COMUNIDAD.nombre(), null)).thenReturn(true);
		assertThatThrownBy(() -> service.crear(COMUNIDAD)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("nombre"));
		verify(comunidadRepository, never()).crear(COMUNIDAD);
	}

	@Test
	void editaConBloqueoYExcluyeElCodigoPropio() {
		when(comunidadRepository.bloquear(CODIGO)).thenReturn(Optional.of(COMUNIDAD));
		when(comunidadRepository.editar(COMUNIDAD)).thenReturn(CREADA);
		assertThat(service.editar(COMUNIDAD)).isEqualTo(CREADA);
		var orden = inOrder(comunidadRepository);
		orden.verify(comunidadRepository).bloquear(CODIGO);
		orden.verify(comunidadRepository).existeNombre(COMUNIDAD.nombre(), CODIGO);
		orden.verify(comunidadRepository).editar(COMUNIDAD);
	}

	@Test
	void rechazaElNombreDuplicadoAlEditar() {
		when(comunidadRepository.bloquear(CODIGO)).thenReturn(Optional.of(COMUNIDAD));
		when(comunidadRepository.existeNombre(COMUNIDAD.nombre(), CODIGO)).thenReturn(true);
		assertThatThrownBy(() -> service.editar(COMUNIDAD)).isInstanceOfSatisfying(ConflictoUnicidadException.class,
				ex -> assertThat(ex.getCampo()).isEqualTo("nombre"));
		verify(comunidadRepository, never()).editar(COMUNIDAD);
	}

	@Test
	void rechazaEdicionYBorradoDeUnaComunidadInexistente() {
		when(comunidadRepository.bloquear(CODIGO)).thenReturn(Optional.empty());
		assertThatThrownBy(() -> service.editar(COMUNIDAD)).isInstanceOf(ComunidadNotFoundException.class);
		assertThatThrownBy(() -> service.borrar(CODIGO)).isInstanceOf(ComunidadNotFoundException.class);
		verify(comunidadRepository, never()).editar(COMUNIDAD);
		verify(comunidadRepository, never()).borrar(CODIGO);
	}

	@Test
	void bloqueaElPadreAntesDeComprobarLasProvinciasYBorraSiEstaVacio() {
		when(comunidadRepository.bloquear(CODIGO)).thenReturn(Optional.of(COMUNIDAD));
		service.borrar(CODIGO);
		var orden = inOrder(comunidadRepository);
		orden.verify(comunidadRepository).bloquear(CODIGO);
		orden.verify(comunidadRepository).contarProvincias(CODIGO);
		orden.verify(comunidadRepository).borrar(CODIGO);
	}

	@Test
	void noBorraSiTieneProvincias() {
		when(comunidadRepository.bloquear(CODIGO)).thenReturn(Optional.of(COMUNIDAD));
		when(comunidadRepository.contarProvincias(CODIGO)).thenReturn(2L);
		assertThatThrownBy(() -> service.borrar(CODIGO)).isInstanceOfSatisfying(ConflictoDependenciasException.class,
				ex -> {
					assertThat(ex.getDependiente()).isEqualTo("provincias");
					assertThat(ex.getCantidad()).isEqualTo(2);
				});
		verify(comunidadRepository, never()).borrar(CODIGO);
	}
}
