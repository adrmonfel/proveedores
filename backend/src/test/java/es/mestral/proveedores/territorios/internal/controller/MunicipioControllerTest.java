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

import es.mestral.proveedores.territorios.internal.application.usecase.BuscarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarMunicipiosUseCase;
import es.mestral.proveedores.territorios.internal.controller.mapper.MunicipioResponseMapper;
import es.mestral.proveedores.territorios.internal.domain.exception.MunicipioNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

@WebMvcTest(MunicipioController.class)
@Import(MunicipioResponseMapper.class)
class MunicipioControllerTest {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private ListarMunicipiosUseCase listarMunicipios;

	@MockitoBean
	private BuscarMunicipioUseCase buscarMunicipio;

	@Test
	void devuelveLosMunicipiosEnElOrdenDelCasoDeUso() {
		when(listarMunicipios.ejecutar("46")).thenReturn(List.of(
				new Municipio(new CodigoMunicipio("46250"), "València"),
				new Municipio(new CodigoMunicipio("46145"), "Xàtiva")));

		assertThat(mvc.get().uri("/api/provincias/46/municipios"))
				.hasStatusOk()
				.hasContentType(MediaType.APPLICATION_JSON)
				.bodyJson().isStrictlyEqualTo("""
						[
							{ "codigo": "46250", "nombre": "València" },
							{ "codigo": "46145", "nombre": "Xàtiva" }
						]
						""");
	}

	/** El mensaje es el `x-pattern-message` del contrato. Los demás formatos los prueba `CodigoProvinciaTest`. */
	@Test
	void respondeUn400EnEspanolSiElCodigoNoSonDosCifras() {
		assertThat(mvc.get().uri("/api/provincias/4x/municipios"))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Petición no válida",
							"status": 400,
							"instance": "/api/provincias/4x/municipios",
							"errors": ["codigo: El código de provincia son dos cifras"]
						}
						""");
		verifyNoInteractions(listarMunicipios);
	}

	@Test
	void respondeUn404SiLaProvinciaNoExiste() {
		when(listarMunicipios.ejecutar("99")).thenThrow(new ProvinciaNotFoundException(new CodigoProvincia("99")));

		assertThat(mvc.get().uri("/api/provincias/99/municipios"))
				.hasStatus(HttpStatus.NOT_FOUND)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "No encontrado",
							"status": 404,
							"detail": "No existe ninguna provincia con el código 99",
							"instance": "/api/provincias/99/municipios"
						}
						""");
	}

	@Test
	void devuelveElMunicipioConLosCodigosDeSuProvinciaYDeSuComunidad() {
		when(buscarMunicipio.ejecutar("46250")).thenReturn(new MunicipioConProvincia(
				new Municipio(new CodigoMunicipio("46250"), "València"),
				new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10"))));

		assertThat(mvc.get().uri("/api/municipios/46250"))
				.hasStatusOk()
				.hasContentType(MediaType.APPLICATION_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{ "codigo": "46250", "nombre": "València", "provincia": "46", "comunidad": "10" }
						""");
	}

	/** El mensaje es el `x-pattern-message` del contrato. Los demás formatos los prueba `CodigoMunicipioTest`. */
	@Test
	void respondeUn400EnEspanolSiElCodigoNoSonCincoCifras() {
		assertThat(mvc.get().uri("/api/municipios/4625x"))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Petición no válida",
							"status": 400,
							"instance": "/api/municipios/4625x",
							"errors": ["codigo: El código de municipio son cinco cifras"]
						}
						""");
		verifyNoInteractions(buscarMunicipio);
	}

	@Test
	void respondeUn404SiElMunicipioNoExiste() {
		when(buscarMunicipio.ejecutar("99999"))
				.thenThrow(new MunicipioNotFoundException(new CodigoMunicipio("99999")));

		assertThat(mvc.get().uri("/api/municipios/99999"))
				.hasStatus(HttpStatus.NOT_FOUND)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "No encontrado",
							"status": 404,
							"detail": "No existe ningún municipio con el código 99999",
							"instance": "/api/municipios/99999"
						}
						""");
	}

}
