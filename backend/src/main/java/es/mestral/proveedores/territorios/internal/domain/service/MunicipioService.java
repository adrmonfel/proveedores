package es.mestral.proveedores.territorios.internal.domain.service;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;

public interface MunicipioService {

	/** Los de la provincia, ordenados por nombre. Si la provincia no existe, lanza `ProvinciaNotFoundException`. */
	List<Municipio> listarPorProvincia(CodigoProvincia provincia);

	Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo);

}
