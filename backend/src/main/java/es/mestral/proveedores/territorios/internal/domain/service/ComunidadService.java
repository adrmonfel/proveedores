package es.mestral.proveedores.territorios.internal.domain.service;

import java.util.List;

import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;

public interface ComunidadService {

	/** Todas, ordenadas por nombre. */
	List<Comunidad> listar();

}
