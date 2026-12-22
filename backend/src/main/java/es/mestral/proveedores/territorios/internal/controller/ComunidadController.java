package es.mestral.proveedores.territorios.internal.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import es.mestral.proveedores.territorios.internal.application.usecase.BorrarComunidadUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.CrearComunidadUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.EditarComunidadUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarComunidadesUseCase;
import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadAltaRequest;
import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadEdicionRequest;
import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResponse;
import es.mestral.proveedores.territorios.internal.controller.mapper.ComunidadResponseMapper;

@RestController
public class ComunidadController implements ComunidadesApi {

	private final ListarComunidadesUseCase listarComunidades;
	private final CrearComunidadUseCase crearComunidad;
	private final EditarComunidadUseCase editarComunidad;
	private final BorrarComunidadUseCase borrarComunidad;
	private final ComunidadResponseMapper mapper;

	public ComunidadController(ListarComunidadesUseCase listarComunidades, CrearComunidadUseCase crearComunidad,
			EditarComunidadUseCase editarComunidad, BorrarComunidadUseCase borrarComunidad, ComunidadResponseMapper mapper) {
		this.listarComunidades = listarComunidades;
		this.crearComunidad = crearComunidad;
		this.editarComunidad = editarComunidad;
		this.borrarComunidad = borrarComunidad;
		this.mapper = mapper;
	}

	@Override
	public ResponseEntity<List<ComunidadResponse>> listarComunidades() {
		return ResponseEntity.ok(listarComunidades.ejecutar().stream().map(mapper::toResponse).toList());
	}

	@Override
	public ResponseEntity<ComunidadResponse> crearComunidad(ComunidadAltaRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toResponse(crearComunidad.ejecutar(request.codigo(), request.nombre())));
	}

	@Override
	public ResponseEntity<ComunidadResponse> editarComunidad(String codigo, ComunidadEdicionRequest request) {
		return ResponseEntity.ok(mapper.toResponse(editarComunidad.ejecutar(codigo, request.nombre())));
	}

	@Override
	public ResponseEntity<Void> borrarComunidad(String codigo) {
		borrarComunidad.ejecutar(codigo);
		return ResponseEntity.noContent().build();
	}
}
