package es.mestral.proveedores.territorios.internal.domain.repository;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;

public interface ProvinciaRepository {

	/** Las de la comunidad, ordenadas por nombre. */
	List<Provincia> listarPorComunidad(CodigoComunidad comunidad);

	/** Todas, o las de la comunidad si no es null, ordenadas por nombre INE. */
	List<ProvinciaConRecuento> listarConRecuento(CodigoComunidad comunidad);

	boolean existe(CodigoProvincia codigo);

	boolean existeNombre(String nombre, CodigoProvincia excluir);

	/** Bloqueo de escritura sobre la provincia hasta el fin de la transacción, también para cambios de sus municipios. */
	Optional<Provincia> bloquear(CodigoProvincia codigo);

	/** Su comunidad tiene que estar bloqueada. */
	ProvinciaConRecuento crear(Provincia provincia);

	/** La provincia y su comunidad tienen que estar bloqueadas. */
	ProvinciaConRecuento editar(Provincia provincia);

	long contarMunicipios(CodigoProvincia codigo);

	void borrar(CodigoProvincia codigo);

}
