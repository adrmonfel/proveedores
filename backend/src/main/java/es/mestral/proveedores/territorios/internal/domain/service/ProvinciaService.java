package es.mestral.proveedores.territorios.internal.domain.service;

import java.util.List;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;

public interface ProvinciaService {

	/** Las de la comunidad, ordenadas por nombre. Si la comunidad no existe, lanza `ComunidadNotFoundException`. */
	List<Provincia> listarPorComunidad(CodigoComunidad comunidad);

	/**
	 * Todas, o las de la comunidad si no es null, ordenadas por nombre INE. Si la comunidad no existe, lanza
	 * `ComunidadNotFoundException`.
	 */
	List<ProvinciaConRecuento> listarConRecuento(CodigoComunidad comunidad);

	ProvinciaConRecuento crear(Provincia provincia);

	/** Cambia el nombre y la comunidad. Los municipios pasan con ella, porque su comunidad es la de su provincia. */
	ProvinciaConRecuento editar(Provincia provincia);

	void borrar(CodigoProvincia codigo);

}
