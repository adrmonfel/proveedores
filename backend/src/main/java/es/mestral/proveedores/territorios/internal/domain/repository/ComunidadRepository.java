package es.mestral.proveedores.territorios.internal.domain.repository;

import java.util.List;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;

public interface ComunidadRepository {

	/** Todas, ordenadas por nombre. */
	List<Comunidad> listar();

	boolean existe(CodigoComunidad codigo);

}
