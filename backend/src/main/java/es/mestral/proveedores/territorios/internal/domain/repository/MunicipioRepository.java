package es.mestral.proveedores.territorios.internal.domain.repository;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;

public interface MunicipioRepository {

	/** Los de la provincia, ordenados por nombre. */
	List<Municipio> listarPorProvincia(CodigoProvincia provincia);

	Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo);

}
