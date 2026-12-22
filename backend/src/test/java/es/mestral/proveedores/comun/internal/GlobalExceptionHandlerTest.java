package es.mestral.proveedores.comun.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import es.mestral.proveedores.comun.BusinessException;
import es.mestral.proveedores.comun.ConflictoDependenciasException;
import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarComunidadesUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.CrearComunidadUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.EditarComunidadUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.BorrarComunidadUseCase;
import es.mestral.proveedores.territorios.internal.controller.ComunidadController;
import es.mestral.proveedores.territorios.internal.controller.mapper.ComunidadResponseMapper;

/**
 * El 422 y el 409 se prueban mediante un caso de uso simulado. El 400 y el 404 los
 * prueba `MunicipioControllerTest`.
 */
@WebMvcTest(ComunidadController.class)
@Import(ComunidadResponseMapper.class)
class GlobalExceptionHandlerTest {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private ListarComunidadesUseCase listarComunidades;
	@MockitoBean
	private CrearComunidadUseCase crearComunidad;
	@MockitoBean
	private EditarComunidadUseCase editarComunidad;
	@MockitoBean
	private BorrarComunidadUseCase borrarComunidad;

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

	@ParameterizedTest
	@ValueSource(strings = { "codigo", "nombre" })
	void respondeUn409ConElCampoDuplicado(String campo) {
		when(listarComunidades.ejecutar()).thenThrow(new ConflictoUnicidadException(campo, "Ya existe este valor"));

		assertThat(mvc.get().uri("/api/comunidades"))
				.hasStatus(HttpStatus.CONFLICT)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Conflicto",
							"status": 409,
							"detail": "Ya existe este valor",
							"instance": "/api/comunidades",
							"tipo": "unicidad",
							"campo": "%s"
						}
						""".formatted(campo));
	}

	@Test
	void respondeUn409ConLaCantidadDeDependientes() {
		when(listarComunidades.ejecutar()).thenThrow(new ConflictoDependenciasException("provincias", 2,
				"La comunidad tiene provincias"));

		assertThat(mvc.get().uri("/api/comunidades"))
				.hasStatus(HttpStatus.CONFLICT)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Conflicto",
							"status": 409,
							"detail": "La comunidad tiene provincias",
							"instance": "/api/comunidades",
							"tipo": "dependencias",
							"dependiente": "provincias",
							"cantidad": 2
						}
						""");
	}

}
