package es.mestral.proveedores.territorios.internal.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import es.mestral.proveedores.territorios.internal.application.usecase.ListarComunidadesUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.CrearComunidadUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.EditarComunidadUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.BorrarComunidadUseCase;
import es.mestral.proveedores.territorios.internal.controller.mapper.ComunidadResponseMapper;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;

@WebMvcTest(ComunidadController.class)
@Import(ComunidadResponseMapper.class)
class ComunidadControllerTest {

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
	void devuelveLasComunidadesEnElOrdenDelCasoDeUso() {
		when(listarComunidades.ejecutar()).thenReturn(List.of(
				new ComunidadConRecuentos(new Comunidad(new CodigoComunidad("18"), "Ceuta"), 1, 1),
				new ComunidadConRecuentos(new Comunidad(new CodigoComunidad("10"), "Comunitat Valenciana"), 3, 542)));

		assertThat(mvc.get().uri("/api/comunidades"))
				.hasStatusOk()
				.hasContentType(MediaType.APPLICATION_JSON)
				.bodyJson().isStrictlyEqualTo("""
						[
							{ "codigo": "18", "nombre": "Ceuta", "provincias": 1, "municipios": 1 },
							{ "codigo": "10", "nombre": "Comunitat Valenciana", "provincias": 3, "municipios": 542 }
						]
						""");
	}

	@Test
	void creaConCodigoDeTextoYNombreNatural() {
		when(crearComunidad.ejecutar("00", "La Peña")).thenReturn(
				new ComunidadConRecuentos(new Comunidad(new CodigoComunidad("00"), "La Peña"), 0, 0));
		assertThat(mvc.post().uri("/api/comunidades").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"codigo":"00","nombre":"La Peña"}
						"""))
				.hasStatus(HttpStatus.CREATED).bodyJson().isStrictlyEqualTo("""
						{"codigo":"00","nombre":"La Peña","provincias":0,"municipios":0}
						""");
	}

	@Test
	void editaElNombreYDevuelveLosRecuentos() {
		when(editarComunidad.ejecutar("10", "La Peña")).thenReturn(
				new ComunidadConRecuentos(new Comunidad(new CodigoComunidad("10"), "La Peña"), 3, 542));
		assertThat(mvc.put().uri("/api/comunidades/10").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"nombre":"La Peña"}
						"""))
				.hasStatusOk().bodyJson().isStrictlyEqualTo("""
						{"codigo":"10","nombre":"La Peña","provincias":3,"municipios":542}
						""");
	}

	@Test
	void borraPorCodigo() {
		assertThat(mvc.delete().uri("/api/comunidades/00")).hasStatus(HttpStatus.NO_CONTENT);
		verify(borrarComunidad).ejecutar("00");
	}

	@Test
	void rechazaCodigoInvalidoYNombreVacio() {
		assertThat(mvc.post().uri("/api/comunidades").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"codigo":"9x","nombre":"La Peña"}
						"""))
				.hasStatus(HttpStatus.BAD_REQUEST).bodyJson().isStrictlyEqualTo("""
						{"title":"Petición no válida","status":400,"instance":"/api/comunidades",
						 "errors":["codigo: El código de comunidad autónoma son dos cifras"]}
						""");
		assertThat(mvc.put().uri("/api/comunidades/10").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"nombre":"   "}
						"""))
				.hasStatus(HttpStatus.BAD_REQUEST).bodyJson().isStrictlyEqualTo("""
						{"title":"Petición no válida","status":400,"instance":"/api/comunidades/10",
						 "errors":["nombre: El nombre es obligatorio"]}
						""");
		verifyNoInteractions(crearComunidad, editarComunidad);
	}

}
