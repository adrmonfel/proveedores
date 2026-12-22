package es.mestral.proveedores.territorios.internal.persistence.dao;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;

public interface MunicipioDao {

	/** Los de la provincia, ordenados por nombre. Su provincia no viene cargada. */
	List<MunicipioEntity> listarPorProvincia(String provinciaCodigo);

	/** Cuántos cumplen la búsqueda en su nombre natural y los filtros. Los que son null no se aplican. */
	long contar(String busqueda, String comunidadCodigo, String provinciaCodigo);

	/**
	 * De los que cuenta `contar`, ordenados por nombre INE y por código, los `maximo` que siguen a los `anteriores`
	 * primeros. Su provincia y su comunidad vienen cargadas.
	 */
	List<MunicipioEntity> listar(String busqueda, String comunidadCodigo, String provinciaCodigo, int anteriores,
			int maximo);

	/** El municipio con su provincia ya cargada. */
	Optional<MunicipioEntity> buscarPorCodigo(String codigo);

	boolean existe(String codigo);

	boolean existeNombre(String nombreIne, String provinciaCodigo, String excluir);

	Optional<MunicipioEntity> bloquear(String codigo);

	MunicipioEntity crear(MunicipioEntity municipio);

	/** Cambia sus nombres. */
	MunicipioEntity editar(MunicipioEntity municipio);

	/** Crea el de destino y borra el de origen, porque el código es la clave y no se puede cambiar. */
	MunicipioEntity trasladar(String origen, MunicipioEntity destino);

	void borrar(String codigo);

}
