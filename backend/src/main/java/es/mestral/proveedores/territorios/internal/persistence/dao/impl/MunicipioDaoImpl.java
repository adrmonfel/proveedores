package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.persistence.dao.MunicipioDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Repository
public class MunicipioDaoImpl implements MunicipioDao {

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

}
