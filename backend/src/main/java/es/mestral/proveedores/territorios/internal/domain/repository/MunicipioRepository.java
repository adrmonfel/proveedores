package es.mestral.proveedores.territorios.internal.domain.repository;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;

public interface MunicipioRepository {

	/** Los de la provincia, ordenados por nombre. */
	List<Municipio> listarPorProvincia(CodigoProvincia provincia);

	/** La página de los que cumplen la consulta, ordenados por nombre INE y por código. */
	Pagina<MunicipioCompleto> listar(ConsultaMunicipios consulta);

	Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo);

	boolean existe(CodigoMunicipio codigo);

	/** Si hay otro con ese nombre en la provincia, sin contar el que se excluye, que puede ser null. */
	boolean existeNombre(String nombre, CodigoProvincia provincia, CodigoMunicipio excluir);

	/** Bloqueo de escritura sobre el municipio hasta el fin de la transacción. */
	Optional<Municipio> bloquear(CodigoMunicipio codigo);

	/** Su provincia tiene que estar bloqueada. */
	MunicipioCompleto crear(Municipio municipio);

	/** Cambia el nombre. El municipio y su provincia tienen que estar bloqueados. */
	MunicipioCompleto editar(Municipio municipio);

	/** Sustituye el de origen por el de destino. El de origen y la provincia de destino tienen que estar bloqueados. */
	MunicipioCompleto trasladar(CodigoMunicipio origen, Municipio destino);

	/** El municipio tiene que estar bloqueado. */
	void borrar(CodigoMunicipio codigo);

}
