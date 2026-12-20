package es.mestral.proveedores.territorios.internal.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import es.mestral.proveedores.territorios.internal.application.usecase.ListarComunidadesUseCase;
import es.mestral.proveedores.territorios.internal.controller.mapper.ComunidadResponseMapper;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;

/** No hay 400 ni 404: esta petición no lleva datos, y el contrato solo declara el 200. */
@WebMvcTest(ComunidadController.class)
@Import(ComunidadResponseMapper.class)
class ComunidadControllerTest {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private ListarComunidadesUseCase listarComunidades;

	@Test
	void devuelveLasComunidadesEnElOrdenDelCasoDeUso() {
		when(listarComunidades.ejecutar()).thenReturn(List.of(
				new Comunidad(new CodigoComunidad("18"), "Ceuta"),
				new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana")));

		assertThat(mvc.get().uri("/api/comunidades"))
				.hasStatusOk()
				.hasContentType(MediaType.APPLICATION_JSON)
				.bodyJson().isStrictlyEqualTo("""
						[
							{ "codigo": "18", "nombre": "Ceuta" },
							{ "codigo": "10", "nombre": "Comunitat Valenciana" }
						]
						""");
	}

}
