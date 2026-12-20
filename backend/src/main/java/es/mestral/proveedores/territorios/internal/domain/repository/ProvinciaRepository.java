package es.mestral.proveedores.territorios.internal.domain.repository;

import java.util.List;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

public interface ProvinciaRepository {

	/** Las de la comunidad, ordenadas por nombre. */
	List<Provincia> listarPorComunidad(CodigoComunidad comunidad);

	boolean existe(CodigoProvincia codigo);

}
