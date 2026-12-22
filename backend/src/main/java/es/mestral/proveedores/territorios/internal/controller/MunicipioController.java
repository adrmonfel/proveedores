package es.mestral.proveedores.territorios.internal.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import es.mestral.proveedores.territorios.internal.application.usecase.BorrarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.BuscarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.CrearMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.EditarMunicipioUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarMunicipiosPaginadosUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarMunicipiosUseCase;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioAltaRequest;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioCompletoResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioEdicionRequest;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.PaginaMunicipiosResponse;
import es.mestral.proveedores.territorios.internal.controller.mapper.MunicipioResponseMapper;

@RestController
public class MunicipioController implements MunicipiosApi {

	private final ListarMunicipiosUseCase listarMunicipios;
	private final ListarMunicipiosPaginadosUseCase listarMunicipiosPaginados;
	private final BuscarMunicipioUseCase buscarMunicipio;
	private final CrearMunicipioUseCase crearMunicipio;
	private final EditarMunicipioUseCase editarMunicipio;
	private final BorrarMunicipioUseCase borrarMunicipio;
	private final MunicipioResponseMapper mapper;

	public MunicipioController(ListarMunicipiosUseCase listarMunicipios,
			ListarMunicipiosPaginadosUseCase listarMunicipiosPaginados, BuscarMunicipioUseCase buscarMunicipio,
			CrearMunicipioUseCase crearMunicipio, EditarMunicipioUseCase editarMunicipio,
			BorrarMunicipioUseCase borrarMunicipio, MunicipioResponseMapper mapper) {
		this.listarMunicipios = listarMunicipios;
		this.listarMunicipiosPaginados = listarMunicipiosPaginados;
		this.buscarMunicipio = buscarMunicipio;
		this.crearMunicipio = crearMunicipio;
		this.editarMunicipio = editarMunicipio;
		this.borrarMunicipio = borrarMunicipio;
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

	/** Los nombres de los parámetros salen en los `errors` del 400: tienen que ser los del contrato. */
	@Override
	public ResponseEntity<PaginaMunicipiosResponse> listarMunicipiosPaginados(String busqueda, String comunidad,
			String provincia, Integer pagina) {
		return ResponseEntity.ok(mapper.toPaginaResponse(
				listarMunicipiosPaginados.ejecutar(busqueda, comunidad, provincia, pagina)));
	}

	@Override
	public ResponseEntity<MunicipioCompletoResponse> crearMunicipio(MunicipioAltaRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(mapper.toCompletoResponse(crearMunicipio.ejecutar(request.codigo(), request.nombre())));
	}

	@Override
	public ResponseEntity<MunicipioCompletoResponse> editarMunicipio(String codigo, MunicipioEdicionRequest request) {
		return ResponseEntity.ok(mapper.toCompletoResponse(
				editarMunicipio.ejecutar(codigo, request.codigo(), request.nombre())));
	}

	@Override
	public ResponseEntity<Void> borrarMunicipio(String codigo) {
		borrarMunicipio.ejecutar(codigo);
		return ResponseEntity.noContent().build();
	}

}
