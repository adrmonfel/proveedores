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

import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.application.usecase.BorrarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.BuscarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.CrearMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.EditarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarMunicipiosPaginadosUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarMunicipiosUseCase;
import es.mestral.proveedores.territorios.internal.controller.mapper.MunicipioResponseMapper;
import es.mestral.proveedores.territorios.internal.domain.exception.CambioCodigoMunicipioException;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.MunicipioNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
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
	private ListarMunicipiosPaginadosUseCase listarMunicipiosPaginados;

	@MockitoBean
	private BuscarMunicipioUseCase buscarMunicipio;

	@MockitoBean
	private CrearMunicipioUseCase crearMunicipio;

	@MockitoBean
	private EditarMunicipioUseCase editarMunicipio;

	@MockitoBean
	private BorrarMunicipioUseCase borrarMunicipio;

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

	@Test
	void respondeUn400EnEspanolSiLosFiltrosOLaPaginaDelListadoNoSonValidos() {
		assertThat(mvc.get().uri("/api/municipios?comunidad=1&provincia=4x&pagina=0"))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.errors").asArray().containsExactlyInAnyOrder(
						"comunidad: El código de comunidad autónoma son dos cifras",
						"provincia: El código de provincia son dos cifras",
						"pagina: La primera página es la 1");
		verifyNoInteractions(listarMunicipiosPaginados);
	}

	@Test
	void devuelveLaPaginaPedidaConLaBusquedaYLosFiltros() {
		when(listarMunicipiosPaginados.ejecutar("las rozas", "13", "28", 2)).thenReturn(new Pagina<>(List.of(
				new MunicipioCompleto(new Municipio(new CodigoMunicipio("28127"), "Las Rozas de Madrid"),
						new Provincia(new CodigoProvincia("28"), "Madrid", new CodigoComunidad("13")),
						new Comunidad(new CodigoComunidad("13"), "Comunidad de Madrid"))), 21, 2, 20));

		assertThat(mvc.get().uri("/api/municipios?busqueda={busqueda}&comunidad=13&provincia=28&pagina=2", "las rozas"))
				.hasStatusOk()
				.hasContentType(MediaType.APPLICATION_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"elementos": [
								{
									"codigo": "28127",
									"nombre": "Las Rozas de Madrid",
									"provincia": { "codigo": "28", "nombre": "Madrid" },
									"comunidad": { "codigo": "13", "nombre": "Comunidad de Madrid" }
								}
							],
							"total": 21,
							"pagina": 2,
							"tamano": 20
						}
						""");
	}

	@Test
	void sinParametrosPideLaPrimeraPaginaDeTodos() {
		when(listarMunicipiosPaginados.ejecutar(null, null, null, 1)).thenReturn(new Pagina<>(List.of(), 0, 1, 20));

		assertThat(mvc.get().uri("/api/municipios"))
				.hasStatusOk()
				.bodyJson().isStrictlyEqualTo("""
						{ "elementos": [], "total": 0, "pagina": 1, "tamano": 20 }
						""");
	}

	@Test
	void respondeUn404SiNoExisteLaComunidadPorLaQueSeFiltra() {
		when(listarMunicipiosPaginados.ejecutar(null, "99", null, 1))
				.thenThrow(new ComunidadNotFoundException(new CodigoComunidad("99")));

		assertThat(mvc.get().uri("/api/municipios?comunidad=99"))
				.hasStatus(HttpStatus.NOT_FOUND)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "No encontrado",
							"status": 404,
							"detail": "No existe ninguna comunidad autónoma con el código 99",
							"instance": "/api/municipios"
						}
						""");
	}

	@Test
	void respondeUn400SiElAltaNoLlevaUnCodigoDeCincoCifrasYUnNombre() {
		assertThat(mvc.post().uri("/api/municipios").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{ "codigo": "4690", "nombre": " " }
						"""))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.errors").asArray().containsExactlyInAnyOrder(
						"codigo: El código de municipio son cinco cifras",
						"nombre: El nombre es obligatorio");
		verifyNoInteractions(crearMunicipio);
	}

	@Test
	void respondeUn400SiLaEdicionLlevaUnCodigoDeDestinoOUnNombreNoValidos() {
		assertThat(mvc.put().uri("/api/municipios/12902").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{ "codigo": "469021", "nombre": "" }
						"""))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.errors").asArray().contains(
						"codigo: El código de municipio son cinco cifras",
						"nombre: El nombre es obligatorio");
		verifyNoInteractions(editarMunicipio);
	}

	@Test
	void respondeUn400SiElCodigoDelMunicipioQueSeBorraNoSonCincoCifras() {
		assertThat(mvc.delete().uri("/api/municipios/4625x"))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.errors").asArray()
				.containsExactly("codigo: El código de municipio son cinco cifras");
		verifyNoInteractions(borrarMunicipio);
	}

	@Test
	void creaConElCodigoComoTexto() {
		when(crearMunicipio.ejecutar("03902", "La Peña")).thenReturn(completo("03902", "La Peña", "03", "Alicante/Alacant"));

		assertThat(mvc.post().uri("/api/municipios").contentType(MediaType.APPLICATION_JSON).content("""
				{ "codigo": "03902", "nombre": "La Peña" }
				""")).hasStatus(HttpStatus.CREATED).bodyJson().isStrictlyEqualTo("""
				{
					"codigo": "03902",
					"nombre": "La Peña",
					"provincia": { "codigo": "03", "nombre": "Alicante/Alacant" },
					"comunidad": { "codigo": "10", "nombre": "Comunitat Valenciana" }
				}
				""");
	}

	@Test
	void editaSinCodigoEnElCuerpo() {
		when(editarMunicipio.ejecutar("03902", null, "La Peña"))
				.thenReturn(completo("03902", "La Peña", "03", "Alicante/Alacant"));

		assertThat(mvc.put().uri("/api/municipios/03902").contentType(MediaType.APPLICATION_JSON).content("""
				{ "nombre": "La Peña" }
				""")).hasStatusOk().bodyJson().extractingPath("$.codigo").isEqualTo("03902");
	}

	@Test
	void trasladaYDevuelveElCodigoYLaProvinciaQueLeQuedan() {
		when(editarMunicipio.ejecutar("03902", "46902", "La Peña"))
				.thenReturn(completo("46902", "La Peña", "46", "Valencia/València"));

		assertThat(mvc.put().uri("/api/municipios/03902").contentType(MediaType.APPLICATION_JSON).content("""
				{ "codigo": "46902", "nombre": "La Peña" }
				""")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
				{
					"codigo": "46902",
					"nombre": "La Peña",
					"provincia": { "codigo": "46", "nombre": "Valencia/València" },
					"comunidad": { "codigo": "10", "nombre": "Comunitat Valenciana" }
				}
				""");
	}

	@Test
	void respondeUn422SiCambiaElCodigoDentroDeLaProvincia() {
		when(editarMunicipio.ejecutar("03902", "03903", "La Peña")).thenThrow(new CambioCodigoMunicipioException());

		assertThat(mvc.put().uri("/api/municipios/03902").contentType(MediaType.APPLICATION_JSON).content("""
				{ "codigo": "03903", "nombre": "La Peña" }
				""")).hasStatus(HttpStatus.UNPROCESSABLE_CONTENT)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Operación no permitida",
							"status": 422,
							"detail": "El código de un municipio solo cambia al trasladarlo a otra provincia",
							"instance": "/api/municipios/03902"
						}
						""");
	}

	@Test
	void respondeUn409ConElCampoRepetido() {
		when(crearMunicipio.ejecutar("46250", "La Peña"))
				.thenThrow(new ConflictoUnicidadException("codigo", "Ya existe un municipio con ese código"));

		assertThat(mvc.post().uri("/api/municipios").contentType(MediaType.APPLICATION_JSON).content("""
				{ "codigo": "46250", "nombre": "La Peña" }
				""")).hasStatus(HttpStatus.CONFLICT).hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isStrictlyEqualTo("""
						{
							"title": "Conflicto",
							"status": 409,
							"detail": "Ya existe un municipio con ese código",
							"instance": "/api/municipios",
							"tipo": "unicidad",
							"campo": "codigo"
						}
						""");
	}

	@Test
	void borraPorCodigo() {
		assertThat(mvc.delete().uri("/api/municipios/03902")).hasStatus(HttpStatus.NO_CONTENT);
		verify(borrarMunicipio).ejecutar("03902");
	}

	@Test
	void respondeUn404SiElMunicipioQueSeBorraNoExiste() {
		doThrow(new MunicipioNotFoundException(new CodigoMunicipio("99999"))).when(borrarMunicipio).ejecutar("99999");

		assertThat(mvc.delete().uri("/api/municipios/99999")).hasStatus(HttpStatus.NOT_FOUND)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.detail").isEqualTo("No existe ningún municipio con el código 99999");
	}

	private static MunicipioCompleto completo(String codigo, String nombre, String provincia, String nombreProvincia) {
		CodigoComunidad comunidad = new CodigoComunidad("10");
		return new MunicipioCompleto(new Municipio(new CodigoMunicipio(codigo), nombre),
				new Provincia(new CodigoProvincia(provincia), nombreProvincia, comunidad),
				new Comunidad(comunidad, "Comunitat Valenciana"));
	}

}
