package es.mestral.proveedores.territorios.internal.domain.service;

import java.util.List;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

public interface ProvinciaService {

	/** Las de la comunidad, ordenadas por nombre. Si la comunidad no existe, lanza `ComunidadNotFoundException`. */
	List<Provincia> listarPorComunidad(CodigoComunidad comunidad);

}
