package es.mestral.proveedores.territorios.internal.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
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

import es.mestral.proveedores.comun.ConflictoDependenciasException;
import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.territorios.internal.application.usecase.BorrarProvinciaUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.CrearProvinciaUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.EditarProvinciaUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarProvinciasConRecuentoUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarProvinciasUseCase;
import es.mestral.proveedores.territorios.internal.controller.mapper.ProvinciaResponseMapper;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;

@WebMvcTest(ProvinciaController.class)
@Import(ProvinciaResponseMapper.class)
class ProvinciaControllerTest {

	private static final ProvinciaConRecuento VALENCIA = new ProvinciaConRecuento(
			new Provincia(new CodigoProvincia("46"), "Valencia/València", new CodigoComunidad("10")),
			new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana"), 266);

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private ListarProvinciasUseCase listarProvincias;
	@MockitoBean
	private ListarProvinciasConRecuentoUseCase listarProvinciasConRecuento;
	@MockitoBean
	private CrearProvinciaUseCase crearProvincia;
	@MockitoBean
	private EditarProvinciaUseCase editarProvincia;
	@MockitoBean
	private BorrarProvinciaUseCase borrarProvincia;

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

	@Test
	void devuelveTodasLasProvinciasConSuComunidadYSuRecuento() {
		when(listarProvinciasConRecuento.ejecutar(null)).thenReturn(List.of(VALENCIA));

		assertThat(mvc.get().uri("/api/provincias")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
				[{
					"codigo": "46",
					"nombre": "Valencia/València",
					"comunidad": { "codigo": "10", "nombre": "Comunitat Valenciana" },
					"municipios": 266
				}]
				""");
	}

	@Test
	void pasaElFiltroDeComunidadYDevuelveUnaListaVaciaSiNoTieneProvincias() {
		when(listarProvinciasConRecuento.ejecutar("80")).thenReturn(List.of());

		assertThat(mvc.get().uri("/api/provincias?comunidad=80")).hasStatusOk().bodyJson().isStrictlyEqualTo("[]");
		verify(listarProvinciasConRecuento).ejecutar("80");
	}

	@Test
	void rechazaUnFiltroQueNoSonDosCifras() {
		assertThat(mvc.get().uri("/api/provincias?comunidad=4x")).hasStatus(HttpStatus.BAD_REQUEST)
				.bodyJson().isStrictlyEqualTo("""
						{"title":"Petición no válida","status":400,"instance":"/api/provincias",
						 "errors":["comunidad: El código de comunidad autónoma son dos cifras"]}
						""");
		verifyNoInteractions(listarProvinciasConRecuento);
	}

	@Test
	void creaConLosCodigosComoTexto() {
		when(crearProvincia.ejecutar("00", "La Peña", "01")).thenReturn(new ProvinciaConRecuento(
				new Provincia(new CodigoProvincia("00"), "La Peña", new CodigoComunidad("01")),
				new Comunidad(new CodigoComunidad("01"), "Andalucía"), 0));

		assertThat(mvc.post().uri("/api/provincias").contentType(MediaType.APPLICATION_JSON).content("""
				{"codigo":"00","nombre":"La Peña","comunidad":"01"}
				""")).hasStatus(HttpStatus.CREATED).bodyJson().isStrictlyEqualTo("""
				{"codigo":"00","nombre":"La Peña","comunidad":{"codigo":"01","nombre":"Andalucía"},"municipios":0}
				""");
	}

	@Test
	void editaElNombreYLaComunidadConservandoElCodigoYElRecuento() {
		when(editarProvincia.ejecutar("46", "Valencia/València", "10")).thenReturn(VALENCIA);

		assertThat(mvc.put().uri("/api/provincias/46").contentType(MediaType.APPLICATION_JSON).content("""
				{"nombre":"Valencia/València","comunidad":"10"}
				""")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
				{"codigo":"46","nombre":"Valencia/València",
				 "comunidad":{"codigo":"10","nombre":"Comunitat Valenciana"},"municipios":266}
				""");
	}

	@Test
	void borraPorCodigo() {
		assertThat(mvc.delete().uri("/api/provincias/60")).hasStatus(HttpStatus.NO_CONTENT);
		verify(borrarProvincia).ejecutar("60");
	}

	@Test
	void rechazaElCodigoElNombreYLaComunidadNoValidos() {
		assertThat(mvc.post().uri("/api/provincias").contentType(MediaType.APPLICATION_JSON).content("""
				{"codigo":"9x","nombre":"La Peña","comunidad":"10"}
				""")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson().isStrictlyEqualTo("""
				{"title":"Petición no válida","status":400,"instance":"/api/provincias",
				 "errors":["codigo: El código de provincia son dos cifras"]}
				""");
		assertThat(mvc.put().uri("/api/provincias/46").contentType(MediaType.APPLICATION_JSON).content("""
				{"nombre":"   ","comunidad":"10"}
				""")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson().isStrictlyEqualTo("""
				{"title":"Petición no válida","status":400,"instance":"/api/provincias/46",
				 "errors":["nombre: El nombre es obligatorio"]}
				""");
		assertThat(mvc.put().uri("/api/provincias/46").contentType(MediaType.APPLICATION_JSON).content("""
				{"nombre":"La Peña","comunidad":"1"}
				""")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson().isStrictlyEqualTo("""
				{"title":"Petición no válida","status":400,"instance":"/api/provincias/46",
				 "errors":["comunidad: El código de comunidad autónoma son dos cifras"]}
				""");
		verifyNoInteractions(crearProvincia, editarProvincia);
	}

	@Test
	void respondeUn409ConElCampoRepetido() {
		when(crearProvincia.ejecutar("46", "La Peña", "10"))
				.thenThrow(new ConflictoUnicidadException("codigo", "Ya existe una provincia con ese código"));

		assertThat(mvc.post().uri("/api/provincias").contentType(MediaType.APPLICATION_JSON).content("""
				{"codigo":"46","nombre":"La Peña","comunidad":"10"}
				""")).hasStatus(HttpStatus.CONFLICT).hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{"title":"Conflicto","status":409,"detail":"Ya existe una provincia con ese código",
						 "instance":"/api/provincias","tipo":"unicidad","campo":"codigo"}
						""");
	}

	@Test
	void respondeUn409ConElNumeroDeMunicipiosQueImpidenElBorrado() {
		doThrow(new ConflictoDependenciasException("municipios", 266, "Tiene 266 municipios"))
				.when(borrarProvincia).ejecutar("46");

		assertThat(mvc.delete().uri("/api/provincias/46")).hasStatus(HttpStatus.CONFLICT)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{"title":"Conflicto","status":409,"detail":"Tiene 266 municipios",
						 "instance":"/api/provincias/46","tipo":"dependencias","dependiente":"municipios","cantidad":266}
						""");
	}

}
