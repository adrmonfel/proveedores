package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.service.ComunidadService;

@Component
public class BorrarComunidadUseCase {
	private final ComunidadService comunidadService;

	public BorrarComunidadUseCase(ComunidadService comunidadService) {
		this.comunidadService = comunidadService;
	}

	public void ejecutar(String codigo) {
		comunidadService.borrar(new CodigoComunidad(codigo));
	}
}
