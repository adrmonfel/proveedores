package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import java.util.List;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.persistence.dao.ComunidadDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Repository
public class ComunidadDaoImpl implements ComunidadDao {

	@PersistenceContext
	private EntityManager entityManager;

	@Override
	public List<ComunidadEntity> listar() {
		return entityManager.createQuery("""
				select c from ComunidadEntity c
				order by c.nombre
				""", ComunidadEntity.class)
				.getResultList();
	}

	@Override
	public boolean existe(String codigo) {
		return entityManager.find(ComunidadEntity.class, codigo) != null;
	}

}
