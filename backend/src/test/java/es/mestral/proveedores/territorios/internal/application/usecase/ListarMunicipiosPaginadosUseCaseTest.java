package es.mestral.proveedores.territorios.internal.application.usecase;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@ExtendWith(MockitoExtension.class)
class ListarMunicipiosPaginadosUseCaseTest {

	@Mock
	private MunicipioService municipioService;

	@InjectMocks
	private ListarMunicipiosPaginadosUseCase listarMunicipios;

	@Test
	void pasaLaBusquedaLosFiltrosYLaPagina() {
		Pagina<MunicipioCompleto> pagina = new Pagina<>(List.of(), 5, 3, 20);
		when(municipioService.listar(new ConsultaMunicipios("rozas", new CodigoComunidad("13"),
				new CodigoProvincia("28"), 3))).thenReturn(pagina);

		assertThat(listarMunicipios.ejecutar("rozas", "13", "28", 3)).isSameAs(pagina);
	}

	@Test
	void loQueNoSePideNoSeAplica() {
		Pagina<MunicipioCompleto> pagina = new Pagina<>(List.of(), 0, 1, 20);
		when(municipioService.listar(new ConsultaMunicipios(null, null, null, 1))).thenReturn(pagina);

		assertThat(listarMunicipios.ejecutar(null, null, null, 1)).isSameAs(pagina);
	}

}
