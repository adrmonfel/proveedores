package es.mestral.proveedores.territorios.internal.persistence.dao;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;

public interface MunicipioDao {

	/** Los de la provincia, ordenados por nombre. Su provincia no viene cargada. */
	List<MunicipioEntity> listarPorProvincia(String provinciaCodigo);

	/** El municipio con su provincia ya cargada. */
	Optional<MunicipioEntity> buscarPorCodigo(String codigo);

}
