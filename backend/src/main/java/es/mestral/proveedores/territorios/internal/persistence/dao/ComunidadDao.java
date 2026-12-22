package es.mestral.proveedores.territorios.internal.persistence.dao;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;

public interface ComunidadDao {

	/** Todas, ordenadas por nombre INE. */
	List<ComunidadRecuento> listar();

	boolean existe(String codigo);

	boolean existeNombre(String nombreIne, String excluir);

	Optional<ComunidadEntity> bloquear(String codigo);

	/** Una comunidad que se sabe que existe, para relacionarla con una provincia. */
	ComunidadEntity referencia(String codigo);

	ComunidadRecuento crear(ComunidadEntity comunidad);

	ComunidadRecuento editar(ComunidadEntity comunidad);

	long contarProvincias(String codigo);

	void borrar(String codigo);
}
