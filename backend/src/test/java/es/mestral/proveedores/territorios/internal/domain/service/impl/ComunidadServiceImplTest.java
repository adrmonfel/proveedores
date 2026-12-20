package es.mestral.proveedores.territorios.internal.domain.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;

@ExtendWith(MockitoExtension.class)
class ComunidadServiceImplTest {

	@Mock
	private ComunidadRepository comunidadRepository;

	@InjectMocks
	private ComunidadServiceImpl service;

	@Test
	void listaLasComunidadesEnElOrdenDelRepositorio() {
		Comunidad ceuta = new Comunidad(new CodigoComunidad("18"), "Ceuta");
		Comunidad valenciana = new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana");
		when(comunidadRepository.listar()).thenReturn(List.of(ceuta, valenciana));

		assertThat(service.listar()).containsExactly(ceuta, valenciana);
	}

}
