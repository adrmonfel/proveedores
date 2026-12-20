package es.mestral.proveedores.territorios.internal.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import es.mestral.proveedores.territorios.internal.application.usecase.ListarComunidadesUseCase;
import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResponse;
import es.mestral.proveedores.territorios.internal.controller.mapper.ComunidadResponseMapper;

@RestController
public class ComunidadController implements ComunidadesApi {

	private final ListarComunidadesUseCase listarComunidades;
	private final ComunidadResponseMapper mapper;

	public ComunidadController(ListarComunidadesUseCase listarComunidades, ComunidadResponseMapper mapper) {
		this.listarComunidades = listarComunidades;
		this.mapper = mapper;
	}

	@Override
	public ResponseEntity<List<ComunidadResponse>> listarComunidades() {
		return ResponseEntity.ok(listarComunidades.ejecutar().stream().map(mapper::toResponse).toList());
	}

}
