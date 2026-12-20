package es.mestral.proveedores.territorios.internal.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import es.mestral.proveedores.territorios.internal.application.usecase.ListarProvinciasUseCase;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaResponse;
import es.mestral.proveedores.territorios.internal.controller.mapper.ProvinciaResponseMapper;

@RestController
public class ProvinciaController implements ProvinciasApi {

	private final ListarProvinciasUseCase listarProvincias;
	private final ProvinciaResponseMapper mapper;

	public ProvinciaController(ListarProvinciasUseCase listarProvincias, ProvinciaResponseMapper mapper) {
		this.listarProvincias = listarProvincias;
		this.mapper = mapper;
	}

	/** El nombre del parámetro sale en los `errors` del 400: tiene que ser el del contrato. */
	@Override
	public ResponseEntity<List<ProvinciaResponse>> listarProvincias(String codigo) {
		return ResponseEntity.ok(listarProvincias.ejecutar(codigo).stream().map(mapper::toResponse).toList());
	}

}
