package es.mestral.proveedores.territorios.internal.domain.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;

@ExtendWith(MockitoExtension.class)
class ProvinciaServiceImplTest {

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

}
