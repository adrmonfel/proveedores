package es.mestral.proveedores.territorios.internal.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import es.mestral.proveedores.territorios.internal.application.usecase.BuscarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarMunicipiosUseCase;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioResponse;
import es.mestral.proveedores.territorios.internal.controller.mapper.MunicipioResponseMapper;

@RestController
public class MunicipioController implements MunicipiosApi {

	private final ListarMunicipiosUseCase listarMunicipios;
	private final BuscarMunicipioUseCase buscarMunicipio;
	private final MunicipioResponseMapper mapper;

	public MunicipioController(ListarMunicipiosUseCase listarMunicipios, BuscarMunicipioUseCase buscarMunicipio,
			MunicipioResponseMapper mapper) {
		this.listarMunicipios = listarMunicipios;
		this.buscarMunicipio = buscarMunicipio;
		this.mapper = mapper;
	}

	/** El nombre del parámetro sale en los `errors` del 400: tiene que ser el del contrato. */
	@Override
	public ResponseEntity<List<MunicipioResponse>> listarMunicipios(String codigo) {
		return ResponseEntity.ok(listarMunicipios.ejecutar(codigo).stream().map(mapper::toResponse).toList());
	}

	/** El nombre del parámetro sale en los `errors` del 400: tiene que ser el del contrato. */
	@Override
	public ResponseEntity<MunicipioDetalleResponse> buscarMunicipio(String codigo) {
		return ResponseEntity.ok(mapper.toDetalleResponse(buscarMunicipio.ejecutar(codigo)));
	}

}
