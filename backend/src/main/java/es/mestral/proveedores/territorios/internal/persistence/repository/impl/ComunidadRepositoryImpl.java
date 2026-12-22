package es.mestral.proveedores.territorios.internal.persistence.repository.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;
import es.mestral.proveedores.territorios.internal.domain.model.NombreTerritorial;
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
	public List<ComunidadConRecuentos> listar() {
		return comunidadDao.listar().stream().map(mapper::toModel).toList();
	}

	@Override
	public boolean existe(CodigoComunidad codigo) {
		return comunidadDao.existe(codigo.valor());
	}

	@Override
	public boolean existeNombre(String nombre, CodigoComunidad excluir) {
		return comunidadDao.existeNombre(NombreTerritorial.aIne(nombre), excluir == null ? null : excluir.valor());
	}

	@Override
	public Optional<Comunidad> bloquear(CodigoComunidad codigo) {
		return comunidadDao.bloquear(codigo.valor()).map(mapper::toModel);
	}

	@Override
	public ComunidadConRecuentos crear(Comunidad comunidad) {
		return mapper.toModel(comunidadDao.crear(mapper.toEntity(comunidad)));
	}

	@Override
	public ComunidadConRecuentos editar(Comunidad comunidad) {
		return mapper.toModel(comunidadDao.editar(mapper.toEntity(comunidad)));
	}

	@Override
	public long contarProvincias(CodigoComunidad codigo) {
		return comunidadDao.contarProvincias(codigo.valor());
	}

	@Override
	public void borrar(CodigoComunidad codigo) {
		comunidadDao.borrar(codigo.valor());
	}
}
