package es.mestral.proveedores.territorios.internal.persistence.repository.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.NombreTerritorial;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;
import es.mestral.proveedores.territorios.internal.persistence.dao.ComunidadDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ProvinciaEntityMapper;

@Repository
public class ProvinciaRepositoryImpl implements ProvinciaRepository {

	private final ProvinciaDao provinciaDao;
	private final ComunidadDao comunidadDao;
	private final ProvinciaEntityMapper mapper;

	public ProvinciaRepositoryImpl(ProvinciaDao provinciaDao, ComunidadDao comunidadDao, ProvinciaEntityMapper mapper) {
		this.provinciaDao = provinciaDao;
		this.comunidadDao = comunidadDao;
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

	@Override
	public List<ProvinciaConRecuento> listarConRecuento(CodigoComunidad comunidad) {
		return provinciaDao.listarConRecuento(comunidad == null ? null : comunidad.valor()).stream()
				.map(mapper::toModel)
				.toList();
	}

	@Override
	public boolean existeNombre(String nombre, CodigoProvincia excluir) {
		return provinciaDao.existeNombre(NombreTerritorial.aIne(nombre), excluir == null ? null : excluir.valor());
	}

	@Override
	public Optional<Provincia> bloquear(CodigoProvincia codigo) {
		return provinciaDao.bloquear(codigo.valor()).map(mapper::toModel);
	}

	@Override
	public ProvinciaConRecuento crear(Provincia provincia) {
		return mapper.toModel(provinciaDao.crear(toEntity(provincia)));
	}

	@Override
	public ProvinciaConRecuento editar(Provincia provincia) {
		return mapper.toModel(provinciaDao.editar(toEntity(provincia)));
	}

	@Override
	public long contarMunicipios(CodigoProvincia codigo) {
		return provinciaDao.contarMunicipios(codigo.valor());
	}

	@Override
	public void borrar(CodigoProvincia codigo) {
		provinciaDao.borrar(codigo.valor());
	}

	private ProvinciaEntity toEntity(Provincia provincia) {
		return mapper.toEntity(provincia, comunidadDao.referencia(provincia.comunidad().valor()));
	}

}
