package es.mestral.proveedores.territorios.internal.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import es.mestral.proveedores.territorios.internal.application.usecase.ListarProvinciasUseCase;
import es.mestral.proveedores.territorios.internal.controller.mapper.ProvinciaResponseMapper;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

@WebMvcTest(ProvinciaController.class)
@Import(ProvinciaResponseMapper.class)
class ProvinciaControllerTest {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private ListarProvinciasUseCase listarProvincias;

	@Test
	void devuelveLasProvinciasEnElOrdenDelCasoDeUso() {
		when(listarProvincias.ejecutar("10")).thenReturn(List.of(
				new Provincia(new CodigoProvincia("03"), "Alicante/Alacant", new CodigoComunidad("10")),
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10"))));

		assertThat(mvc.get().uri("/api/comunidades/10/provincias"))
				.hasStatusOk()
				.hasContentType(MediaType.APPLICATION_JSON)
				.bodyJson().isStrictlyEqualTo("""
						[
							{ "codigo": "03", "nombre": "Alicante/Alacant" },
							{ "codigo": "46", "nombre": "Valencia/València" }
						]
						""");
	}

	/** El mensaje es el `x-pattern-message` del contrato. Los demás formatos los prueba `CodigoComunidadTest`. */
	@Test
	void respondeUn400EnEspanolSiElCodigoNoSonDosCifras() {
		assertThat(mvc.get().uri("/api/comunidades/4x/provincias"))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Petición no válida",
							"status": 400,
							"instance": "/api/comunidades/4x/provincias",
							"errors": ["codigo: El código de comunidad autónoma son dos cifras"]
						}
						""");
		verifyNoInteractions(listarProvincias);
	}

	@Test
	void respondeUn404SiLaComunidadNoExiste() {
		when(listarProvincias.ejecutar("99")).thenThrow(new ComunidadNotFoundException(new CodigoComunidad("99")));

		assertThat(mvc.get().uri("/api/comunidades/99/provincias"))
				.hasStatus(HttpStatus.NOT_FOUND)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "No encontrado",
							"status": 404,
							"detail": "No existe ninguna comunidad autónoma con el código 99",
							"instance": "/api/comunidades/99/provincias"
						}
						""");
	}

}
