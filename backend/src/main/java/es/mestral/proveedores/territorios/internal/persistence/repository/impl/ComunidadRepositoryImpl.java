package es.mestral.proveedores.territorios.internal.persistence.repository.impl;

import java.util.List;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.persistence.dao.ComunidadDao;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ComunidadEntityMapper;

@Repository
public class ComunidadRepositoryImpl implements ComunidadRepository {

	private final ComunidadDao comunidadDao;
	private final ComunidadEntityMapper mapper;

	public ComunidadRepositoryImpl(ComunidadDao comunidadDao, ComunidadEntityMapper mapper) {
		this.comunidadDao = comunidadDao;
		this.mapper = mapper;
	}

	@Override
	public List<Comunidad> listar() {
		return comunidadDao.listar().stream().map(mapper::toModel).toList();
	}

	@Override
	public boolean existe(CodigoComunidad codigo) {
		return comunidadDao.existe(codigo.valor());
	}

}
