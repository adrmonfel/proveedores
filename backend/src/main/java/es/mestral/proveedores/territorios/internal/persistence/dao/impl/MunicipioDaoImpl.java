package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.persistence.dao.MunicipioDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;

@Repository
public class MunicipioDaoImpl implements MunicipioDao {

	private static final RestriccionesUnicidad UNICIDAD = new RestriccionesUnicidad("uk_municipio_provincia_nombre",
			"un municipio");

	@PersistenceContext
	private EntityManager entityManager;

	@Override
	public List<MunicipioEntity> listarPorProvincia(String provinciaCodigo) {
		return entityManager.createQuery("""
				select m from MunicipioEntity m
				where m.provincia.codigo = :provinciaCodigo
				order by m.nombre
				""", MunicipioEntity.class)
				.setParameter("provinciaCodigo", provinciaCodigo)
				.getResultList();
	}

	@Override
	public long contar(String busqueda, String comunidadCodigo, String provinciaCodigo) {
		return consultar("select count(m) from MunicipioEntity m join m.provincia p", "", Long.class, busqueda,
				comunidadCodigo, provinciaCodigo).getSingleResult();
	}

	@Override
	public List<MunicipioEntity> listar(String busqueda, String comunidadCodigo, String provinciaCodigo,
			int anteriores, int maximo) {
		return consultar("select m from MunicipioEntity m join fetch m.provincia p join fetch p.comunidad",
				" order by m.nombre, m.codigo", MunicipioEntity.class, busqueda, comunidadCodigo, provinciaCodigo)
				.setFirstResult(anteriores)
				.setMaxResults(maximo)
				.getResultList();
	}

	/** Los criterios están solo aquí, para que el total sea siempre el de las filas que se listan. */
	private <T> TypedQuery<T> consultar(String seleccion, String orden, Class<T> tipo, String busqueda,
			String comunidadCodigo, String provinciaCodigo) {
		List<String> criterios = new ArrayList<>();
		if (busqueda != null) {
			criterios.add("m.nombreNatural like :patron escape '" + PatronLike.ESCAPE + "'");
		}
		if (comunidadCodigo != null) {
			criterios.add("p.comunidad.codigo = :comunidadCodigo");
		}
		if (provinciaCodigo != null) {
			criterios.add("p.codigo = :provinciaCodigo");
		}
		String filtro = criterios.isEmpty() ? "" : " where " + String.join(" and ", criterios);
		TypedQuery<T> consulta = entityManager.createQuery(seleccion + filtro + orden, tipo);
		if (busqueda != null) {
			consulta.setParameter("patron", PatronLike.contiene(busqueda));
		}
		if (comunidadCodigo != null) {
			consulta.setParameter("comunidadCodigo", comunidadCodigo);
		}
		if (provinciaCodigo != null) {
			consulta.setParameter("provinciaCodigo", provinciaCodigo);
		}
		return consulta;
	}

	@Override
	public Optional<MunicipioEntity> buscarPorCodigo(String codigo) {
		return entityManager.createQuery("""
				select m from MunicipioEntity m
				join fetch m.provincia p
				join fetch p.comunidad
				where m.codigo = :codigo
				""", MunicipioEntity.class)
				.setParameter("codigo", codigo)
				.getResultList()
				.stream()
				.findFirst();
	}

	@Override
	public boolean existe(String codigo) {
		return entityManager.find(MunicipioEntity.class, codigo) != null;
	}

	@Override
	public boolean existeNombre(String nombreIne, String provinciaCodigo, String excluir) {
		return !entityManager.createQuery("""
				select m.codigo from MunicipioEntity m
				where m.provincia.codigo = :provinciaCodigo and m.nombre = :nombre
				and (:excluir is null or m.codigo <> :excluir)
				""", String.class).setParameter("provinciaCodigo", provinciaCodigo).setParameter("nombre", nombreIne)
				.setParameter("excluir", excluir).setMaxResults(1).getResultList().isEmpty();
	}

	@Override
	public Optional<MunicipioEntity> bloquear(String codigo) {
		return Optional.ofNullable(entityManager.find(MunicipioEntity.class, codigo, LockModeType.PESSIMISTIC_WRITE));
	}

	@Override
	public MunicipioEntity crear(MunicipioEntity municipio) {
		entityManager.persist(municipio);
		guardar();
		return municipio;
	}

	@Override
	public MunicipioEntity editar(MunicipioEntity municipio) {
		MunicipioEntity existente = entityManager.find(MunicipioEntity.class, municipio.getCodigo());
		existente.setNombres(municipio.getNombre(), municipio.getNombreNatural());
		guardar();
		return existente;
	}

	@Override
	public MunicipioEntity trasladar(String origen, MunicipioEntity destino) {
		// Son de provincias distintas, así que no chocan entre ellos aunque los dos estén un momento en la tabla.
		entityManager.persist(destino);
		entityManager.remove(entityManager.find(MunicipioEntity.class, origen));
		guardar();
		return destino;
	}

	@Override
	public void borrar(String codigo) {
		entityManager.remove(entityManager.find(MunicipioEntity.class, codigo));
		entityManager.flush();
	}

	private void guardar() {
		try {
			entityManager.flush();
		} catch (ConstraintViolationException ex) {
			throw UNICIDAD.traducir(ex);
		}
	}

}
