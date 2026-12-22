package es.mestral.proveedores.territorios.internal.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import es.mestral.proveedores.territorios.internal.application.usecase.BorrarProvinciaUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.CrearProvinciaUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.EditarProvinciaUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarProvinciasConRecuentoUseCase;
import es.mestral.proveedores.territorios.internal.application.usecase.ListarProvinciasUseCase;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaAltaRequest;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaEdicionRequest;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaResponse;
import es.mestral.proveedores.territorios.internal.controller.mapper.ProvinciaResponseMapper;

@RestController
public class ProvinciaController implements ProvinciasApi {

	private final ListarProvinciasUseCase listarProvincias;
	private final ListarProvinciasConRecuentoUseCase listarProvinciasConRecuento;
	private final CrearProvinciaUseCase crearProvincia;
	private final EditarProvinciaUseCase editarProvincia;
	private final BorrarProvinciaUseCase borrarProvincia;
	private final ProvinciaResponseMapper mapper;

	public ProvinciaController(ListarProvinciasUseCase listarProvincias,
			ListarProvinciasConRecuentoUseCase listarProvinciasConRecuento, CrearProvinciaUseCase crearProvincia,
			EditarProvinciaUseCase editarProvincia, BorrarProvinciaUseCase borrarProvincia,
			ProvinciaResponseMapper mapper) {
		this.listarProvincias = listarProvincias;
		this.listarProvinciasConRecuento = listarProvinciasConRecuento;
		this.crearProvincia = crearProvincia;
		this.editarProvincia = editarProvincia;
		this.borrarProvincia = borrarProvincia;
		this.mapper = mapper;
	}

	/** El nombre del parámetro sale en los `errors` del 400: tiene que ser el del contrato. */
	@Override
	public ResponseEntity<List<ProvinciaResponse>> listarProvincias(String codigo) {
		return ResponseEntity.ok(listarProvincias.ejecutar(codigo).stream().map(mapper::toResponse).toList());
	}

	@Override
	public ResponseEntity<List<ProvinciaDetalleResponse>> listarProvinciasConRecuento(String comunidad) {
		return ResponseEntity.ok(
				listarProvinciasConRecuento.ejecutar(comunidad).stream().map(mapper::toDetalleResponse).toList());
	}

	@Override
	public ResponseEntity<ProvinciaDetalleResponse> crearProvincia(ProvinciaAltaRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDetalleResponse(
				crearProvincia.ejecutar(request.codigo(), request.nombre(), request.comunidad())));
	}

	@Override
	public ResponseEntity<ProvinciaDetalleResponse> editarProvincia(String codigo, ProvinciaEdicionRequest request) {
		return ResponseEntity.ok(mapper.toDetalleResponse(
				editarProvincia.ejecutar(codigo, request.nombre(), request.comunidad())));
	}

	@Override
	public ResponseEntity<Void> borrarProvincia(String codigo) {
		borrarProvincia.ejecutar(codigo);
		return ResponseEntity.noContent().build();
	}

}
