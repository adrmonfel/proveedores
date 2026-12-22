package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import java.util.List;
import java.util.Optional;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaRecuento;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;

@Repository
public class ProvinciaDaoImpl implements ProvinciaDao {

	private static final RestriccionesUnicidad UNICIDAD = new RestriccionesUnicidad("uk_provincia_nombre",
			"una provincia");
	private static final String CONSULTA_RECUENTO = """
			select new es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaRecuento(
				p, c, count(m.codigo))
			from ProvinciaEntity p
			join p.comunidad c
			left join MunicipioEntity m on m.provincia = p
			""";
	private static final String AGRUPACION = " group by p.codigo, p.nombre, c.codigo, c.nombre";

	@PersistenceContext
	private EntityManager entityManager;

	@Override
	public List<ProvinciaEntity> listarPorComunidad(String comunidadCodigo) {
		return entityManager.createQuery("""
				select p from ProvinciaEntity p
				join fetch p.comunidad
				where p.comunidad.codigo = :comunidadCodigo
				order by p.nombre
				""", ProvinciaEntity.class)
				.setParameter("comunidadCodigo", comunidadCodigo)
				.getResultList();
	}

	@Override
	public List<ProvinciaRecuento> listarConRecuento(String comunidadCodigo) {
		String filtro = comunidadCodigo == null ? "" : " where c.codigo = :comunidadCodigo";
		var consulta = entityManager.createQuery(
				CONSULTA_RECUENTO + filtro + AGRUPACION + " order by p.nombre, p.codigo", ProvinciaRecuento.class);
		if (comunidadCodigo != null) {
			consulta.setParameter("comunidadCodigo", comunidadCodigo);
		}
		return consulta.getResultList();
	}

	@Override
	public boolean existe(String codigo) {
		return entityManager.find(ProvinciaEntity.class, codigo) != null;
	}

	@Override
	public boolean existeNombre(String nombreIne, String excluir) {
		return !entityManager.createQuery("""
				select p.codigo from ProvinciaEntity p
				where p.nombre = :nombre and (:excluir is null or p.codigo <> :excluir)
				""", String.class).setParameter("nombre", nombreIne).setParameter("excluir", excluir)
				.setMaxResults(1).getResultList().isEmpty();
	}

	@Override
	public Optional<ProvinciaEntity> bloquear(String codigo) {
		return Optional.ofNullable(entityManager.find(ProvinciaEntity.class, codigo, LockModeType.PESSIMISTIC_WRITE));
	}

	@Override
	public ProvinciaEntity referencia(String codigo) {
		return entityManager.getReference(ProvinciaEntity.class, codigo);
	}

	@Override
	public ProvinciaRecuento crear(ProvinciaEntity provincia) {
		try {
			entityManager.persist(provincia);
			entityManager.flush();
		} catch (ConstraintViolationException ex) {
			throw UNICIDAD.traducir(ex);
		}
		return new ProvinciaRecuento(provincia, provincia.getComunidad(), 0);
	}

	@Override
	public ProvinciaRecuento editar(ProvinciaEntity provincia) {
		ProvinciaEntity existente = entityManager.find(ProvinciaEntity.class, provincia.getCodigo());
		existente.setNombre(provincia.getNombre());
		existente.setComunidad(provincia.getComunidad());
		try {
			entityManager.flush();
		} catch (ConstraintViolationException ex) {
			throw UNICIDAD.traducir(ex);
		}
		return entityManager.createQuery(CONSULTA_RECUENTO + " where p.codigo = :codigo" + AGRUPACION,
				ProvinciaRecuento.class).setParameter("codigo", provincia.getCodigo()).getSingleResult();
	}

	@Override
	public long contarMunicipios(String codigo) {
		return entityManager.createQuery("select count(m) from MunicipioEntity m where m.provincia.codigo = :codigo",
				Long.class).setParameter("codigo", codigo).getSingleResult();
	}

	@Override
	public void borrar(String codigo) {
		// El servicio la ha bloqueado antes de contar sus municipios, como en ComunidadDaoImpl.
		entityManager.remove(entityManager.find(ProvinciaEntity.class, codigo));
		entityManager.flush();
	}

}
