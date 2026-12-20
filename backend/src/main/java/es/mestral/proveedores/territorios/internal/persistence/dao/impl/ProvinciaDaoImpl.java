package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import java.util.List;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Repository
public class ProvinciaDaoImpl implements ProvinciaDao {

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
	public boolean existe(String codigo) {
		return entityManager.find(ProvinciaEntity.class, codigo) != null;
	}

}
