package es.mestral.proveedores.territorios.internal.persistence.dao;

import java.util.List;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;

public interface ComunidadDao {

	/** Todas, ordenadas por nombre. */
	List<ComunidadEntity> listar();

	boolean existe(String codigo);

}
