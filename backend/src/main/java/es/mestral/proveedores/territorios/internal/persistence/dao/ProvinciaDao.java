package es.mestral.proveedores.territorios.internal.persistence.dao;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

public interface ProvinciaDao {

	/** Las de la comunidad, ordenadas por nombre. */
	List<ProvinciaEntity> listarPorComunidad(String comunidadCodigo);

	/** Todas, o las de la comunidad si no es null, ordenadas por nombre INE. */
	List<ProvinciaRecuento> listarConRecuento(String comunidadCodigo);

	boolean existe(String codigo);

	boolean existeNombre(String nombreIne, String excluir);

	Optional<ProvinciaEntity> bloquear(String codigo);

	/** Una provincia que se sabe que existe, para relacionarla con un municipio. */
	ProvinciaEntity referencia(String codigo);

	ProvinciaRecuento crear(ProvinciaEntity provincia);

	ProvinciaRecuento editar(ProvinciaEntity provincia);

	long contarMunicipios(String codigo);

	void borrar(String codigo);

}
