package es.mestral.proveedores.territorios.internal.persistence.repository.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.repository.MunicipioRepository;
import es.mestral.proveedores.territorios.internal.persistence.dao.MunicipioDao;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.MunicipioEntityMapper;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ProvinciaEntityMapper;

@Repository
public class MunicipioRepositoryImpl implements MunicipioRepository {

	private final MunicipioDao municipioDao;
	private final MunicipioEntityMapper municipioMapper;
	private final ProvinciaEntityMapper provinciaMapper;

	public MunicipioRepositoryImpl(MunicipioDao municipioDao, MunicipioEntityMapper municipioMapper,
			ProvinciaEntityMapper provinciaMapper) {
		this.municipioDao = municipioDao;
		this.municipioMapper = municipioMapper;
		this.provinciaMapper = provinciaMapper;
	}

	@Override
	public List<Municipio> listarPorProvincia(CodigoProvincia provincia) {
		return municipioDao.listarPorProvincia(provincia.valor()).stream().map(municipioMapper::toModel).toList();
	}

	@Override
	public Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo) {
		return municipioDao.buscarPorCodigo(codigo.valor())
				.map(entity -> new MunicipioConProvincia(municipioMapper.toModel(entity),
						provinciaMapper.toModel(entity.getProvincia())));
	}

}
