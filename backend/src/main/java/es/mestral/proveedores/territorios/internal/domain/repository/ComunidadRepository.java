package es.mestral.proveedores.territorios.internal.domain.repository;

import java.util.List;
import java.util.Optional;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;

public interface ComunidadRepository {

	/** Todas, ordenadas por nombre INE. */
	List<ComunidadConRecuentos> listar();

	boolean existe(CodigoComunidad codigo);

	boolean existeNombre(String nombre, CodigoComunidad excluir);

	/** Bloqueo de escritura sobre la comunidad hasta el fin de la transacción, también para cambios de sus provincias. */
	Optional<Comunidad> bloquear(CodigoComunidad codigo);

	ComunidadConRecuentos crear(Comunidad comunidad);

	ComunidadConRecuentos editar(Comunidad comunidad);

	long contarProvincias(CodigoComunidad codigo);

	void borrar(CodigoComunidad codigo);
}
