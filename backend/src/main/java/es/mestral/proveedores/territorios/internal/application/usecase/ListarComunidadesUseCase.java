package es.mestral.proveedores.territorios.internal.application.usecase;

import java.util.List;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.service.ComunidadService;

@Component
public class ListarComunidadesUseCase {

	private final ComunidadService comunidadService;

	public ListarComunidadesUseCase(ComunidadService comunidadService) {
		this.comunidadService = comunidadService;
	}

	/** Todas, ordenadas por nombre. */
	public List<Comunidad> ejecutar() {
		return comunidadService.listar();
	}

}
