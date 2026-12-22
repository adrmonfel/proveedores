package es.mestral.proveedores.territorios.internal.domain.service;

import java.util.List;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;

public interface ComunidadService {

	/** Todas, ordenadas por nombre INE. */
	List<ComunidadConRecuentos> listar();

	ComunidadConRecuentos crear(Comunidad comunidad);

	ComunidadConRecuentos editar(Comunidad comunidad);

	void borrar(CodigoComunidad codigo);
}
