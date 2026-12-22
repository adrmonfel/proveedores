package es.mestral.proveedores.territorios.internal.persistence.repository.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.NombreTerritorial;
import es.mestral.proveedores.territorios.internal.domain.repository.MunicipioRepository;
import es.mestral.proveedores.territorios.internal.persistence.dao.MunicipioDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaDao;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ComunidadEntityMapper;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.MunicipioEntityMapper;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.ProvinciaEntityMapper;

@Repository
public class MunicipioRepositoryImpl implements MunicipioRepository {

	private final MunicipioDao municipioDao;
	private final ProvinciaDao provinciaDao;
	private final MunicipioEntityMapper municipioMapper;
	private final ProvinciaEntityMapper provinciaMapper;
	private final ComunidadEntityMapper comunidadMapper;

	public MunicipioRepositoryImpl(MunicipioDao municipioDao, ProvinciaDao provinciaDao,
			MunicipioEntityMapper municipioMapper, ProvinciaEntityMapper provinciaMapper,
			ComunidadEntityMapper comunidadMapper) {
		this.municipioDao = municipioDao;
		this.provinciaDao = provinciaDao;
		this.municipioMapper = municipioMapper;
		this.provinciaMapper = provinciaMapper;
		this.comunidadMapper = comunidadMapper;
	}

	@Override
	public List<Municipio> listarPorProvincia(CodigoProvincia provincia) {
		return municipioDao.listarPorProvincia(provincia.valor()).stream().map(municipioMapper::toModel).toList();
	}

	@Override
	public Pagina<MunicipioCompleto> listar(ConsultaMunicipios consulta) {
		String comunidad = consulta.comunidad() == null ? null : consulta.comunidad().valor();
		String provincia = consulta.provincia() == null ? null : consulta.provincia().valor();
		long total = municipioDao.contar(consulta.busqueda(), comunidad, provincia);
		// Después de la última página no hay nada que pedir, y sus anteriores podrían no caber en el int de JPA.
		List<MunicipioCompleto> elementos = consulta.anteriores() >= total ? List.of()
				: municipioDao.listar(consulta.busqueda(), comunidad, provincia,
						Math.toIntExact(consulta.anteriores()), ConsultaMunicipios.TAMANO)
						.stream().map(this::completar).toList();
		return new Pagina<>(elementos, total, consulta.pagina(), ConsultaMunicipios.TAMANO);
	}

	@Override
	public Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo) {
		return municipioDao.buscarPorCodigo(codigo.valor())
				.map(entity -> new MunicipioConProvincia(municipioMapper.toModel(entity),
						provinciaMapper.toModel(entity.getProvincia())));
	}

	@Override
	public boolean existe(CodigoMunicipio codigo) {
		return municipioDao.existe(codigo.valor());
	}

	@Override
	public boolean existeNombre(String nombre, CodigoProvincia provincia, CodigoMunicipio excluir) {
		return municipioDao.existeNombre(NombreTerritorial.aIne(nombre), provincia.valor(),
				excluir == null ? null : excluir.valor());
	}

	@Override
	public Optional<Municipio> bloquear(CodigoMunicipio codigo) {
		return municipioDao.bloquear(codigo.valor()).map(municipioMapper::toModel);
	}

	@Override
	public MunicipioCompleto crear(Municipio municipio) {
		return completar(municipioDao.crear(toEntity(municipio)));
	}

	@Override
	public MunicipioCompleto editar(Municipio municipio) {
		return completar(municipioDao.editar(toEntity(municipio)));
	}

	@Override
	public MunicipioCompleto trasladar(CodigoMunicipio origen, Municipio destino) {
		return completar(municipioDao.trasladar(origen.valor(), toEntity(destino)));
	}

	@Override
	public void borrar(CodigoMunicipio codigo) {
		municipioDao.borrar(codigo.valor());
	}

	private MunicipioEntity toEntity(Municipio municipio) {
		return municipioMapper.toEntity(municipio, provinciaDao.referencia(municipio.codigo().provincia().valor()));
	}

	private MunicipioCompleto completar(MunicipioEntity entity) {
		ProvinciaEntity provincia = entity.getProvincia();
		return new MunicipioCompleto(municipioMapper.toModel(entity), provinciaMapper.toModel(provincia),
				comunidadMapper.toModel(provincia.getComunidad()));
	}

}
