package es.mestral.proveedores.comun.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import es.mestral.proveedores.comun.BusinessException;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarComunidadesUseCase;
import es.mestral.proveedores.territorios.internal.controller.ComunidadController;
import es.mestral.proveedores.territorios.internal.controller.mapper.ComunidadResponseMapper;

/**
 * El 422, que ningún endpoint puede dar todavía: por eso lo lanza un caso de uso simulado. El 400 y el 404 los
 * prueba `MunicipioControllerTest`.
 */
@WebMvcTest(ComunidadController.class)
@Import(ComunidadResponseMapper.class)
class GlobalExceptionHandlerTest {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private ListarComunidadesUseCase listarComunidades;

	@Test
	void respondeUn422SiNoSeCumpleUnaReglaDeNegocio() {
		when(listarComunidades.ejecutar()).thenThrow(new BusinessException("La comunidad tiene provincias"));

		assertThat(mvc.get().uri("/api/comunidades"))
				.hasStatus(HttpStatus.UNPROCESSABLE_CONTENT)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Operación no permitida",
							"status": 422,
							"detail": "La comunidad tiene provincias",
							"instance": "/api/comunidades"
						}
						""");
	}

}
