package es.mestral.proveedores.territorios.internal.persistence.repository.impl;

import java.util.List;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;
import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaDao;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ProvinciaEntityMapper;

@Repository
public class ProvinciaRepositoryImpl implements ProvinciaRepository {

	private final ProvinciaDao provinciaDao;
	private final ProvinciaEntityMapper mapper;

	public ProvinciaRepositoryImpl(ProvinciaDao provinciaDao, ProvinciaEntityMapper mapper) {
		this.provinciaDao = provinciaDao;
		this.mapper = mapper;
	}

	@Override
	public List<Provincia> listarPorComunidad(CodigoComunidad comunidad) {
		return provinciaDao.listarPorComunidad(comunidad.valor()).stream().map(mapper::toModel).toList();
	}

	@Override
	public boolean existe(CodigoProvincia codigo) {
		return provinciaDao.existe(codigo.valor());
	}

}
