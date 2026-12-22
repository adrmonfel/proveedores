package es.mestral.proveedores.territorios.internal.domain.service;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;

public interface MunicipioService {

	/** Los de la provincia, ordenados por nombre. Si la provincia no existe, lanza `ProvinciaNotFoundException`. */
	List<Municipio> listarPorProvincia(CodigoProvincia provincia);

	/**
	 * La página de los que cumplen la consulta, ordenados por nombre INE y por código. Si no existe la comunidad o la
	 * provincia por la que se filtra, lanza `ComunidadNotFoundException` o `ProvinciaNotFoundException`.
	 */
	Pagina<MunicipioCompleto> listar(ConsultaMunicipios consulta);

	Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo);

	/** Si no existe la provincia de su código, lanza `ProvinciaNotFoundException`. */
	MunicipioCompleto crear(Municipio municipio);

	/**
	 * Deja el municipio que tiene ese código como el que se da. Si este tiene el código de otra provincia, lo traslada a
	 * ella y el código anterior deja de existir. Lanza `MunicipioNotFoundException` si no existe el municipio,
	 * `CambioCodigoMunicipioException` si el código nuevo es de la misma provincia y `ProvinciaNotFoundException` si no
	 * existe la de destino.
	 */
	MunicipioCompleto editar(CodigoMunicipio codigo, Municipio municipio);

	void borrar(CodigoMunicipio codigo);

}
