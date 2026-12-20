package es.mestral.proveedores.territorios.internal.persistence.dao;

import java.util.List;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

public interface ProvinciaDao {

	/** Las de la comunidad, ordenadas por nombre. */
	List<ProvinciaEntity> listarPorComunidad(String comunidadCodigo);

	boolean existe(String codigo);

}
