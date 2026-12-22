package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import java.util.List;
import java.util.Optional;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.persistence.dao.ComunidadDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.ComunidadRecuento;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;

@Repository
public class ComunidadDaoImpl implements ComunidadDao {
	private static final RestriccionesUnicidad UNICIDAD = new RestriccionesUnicidad("uk_comunidad_autonoma_nombre",
			"una comunidad autónoma");
	private static final String CONSULTA_RECUENTOS = """
			select new es.mestral.proveedores.territorios.internal.persistence.dao.ComunidadRecuento(
				c, count(distinct p.codigo), count(m.codigo))
			from ComunidadEntity c
			left join ProvinciaEntity p on p.comunidad = c
			left join MunicipioEntity m on m.provincia = p
			""";

	@PersistenceContext
	private EntityManager entityManager;

	@Override
	public List<ComunidadRecuento> listar() {
		return entityManager.createQuery(CONSULTA_RECUENTOS + " group by c.codigo, c.nombre order by c.nombre, c.codigo",
				ComunidadRecuento.class).getResultList();
	}

	@Override
	public boolean existe(String codigo) {
		return entityManager.find(ComunidadEntity.class, codigo) != null;
	}

	@Override
	public boolean existeNombre(String nombreIne, String excluir) {
		return !entityManager.createQuery("""
				select c.codigo from ComunidadEntity c
				where c.nombre = :nombre and (:excluir is null or c.codigo <> :excluir)
				""", String.class).setParameter("nombre", nombreIne).setParameter("excluir", excluir)
				.setMaxResults(1).getResultList().isEmpty();
	}

	@Override
	public Optional<ComunidadEntity> bloquear(String codigo) {
		return Optional.ofNullable(entityManager.find(ComunidadEntity.class, codigo, LockModeType.PESSIMISTIC_WRITE));
	}

	@Override
	public ComunidadEntity referencia(String codigo) {
		return entityManager.getReference(ComunidadEntity.class, codigo);
	}

	@Override
	public ComunidadRecuento crear(ComunidadEntity comunidad) {
		try {
			entityManager.persist(comunidad);
			entityManager.flush();
		} catch (ConstraintViolationException ex) {
			throw UNICIDAD.traducir(ex);
		}
		return new ComunidadRecuento(comunidad, 0, 0);
	}

	@Override
	public ComunidadRecuento editar(ComunidadEntity comunidad) {
		ComunidadEntity existente = entityManager.find(ComunidadEntity.class, comunidad.getCodigo());
		existente.setNombre(comunidad.getNombre());
		try {
			entityManager.flush();
		} catch (ConstraintViolationException ex) {
			throw UNICIDAD.traducir(ex);
		}
		return entityManager.createQuery(CONSULTA_RECUENTOS + " where c.codigo = :codigo group by c.codigo, c.nombre",
				ComunidadRecuento.class).setParameter("codigo", comunidad.getCodigo()).getSingleResult();
	}

	@Override
	public long contarProvincias(String codigo) {
		return entityManager.createQuery("select count(p) from ProvinciaEntity p where p.comunidad.codigo = :codigo",
				Long.class).setParameter("codigo", codigo).getSingleResult();
	}

	@Override
	public void borrar(String codigo) {
		// El servicio bloquea el padre antes de contar. La FK restrictiva también impide insertar hijos
		// concurrentemente mientras se mantiene el bloqueo exclusivo de la comunidad.
		entityManager.remove(entityManager.find(ComunidadEntity.class, codigo));
		entityManager.flush();
	}
}
