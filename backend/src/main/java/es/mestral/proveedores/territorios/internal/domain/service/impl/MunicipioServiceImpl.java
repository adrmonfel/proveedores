package es.mestral.proveedores.territorios.internal.domain.service.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.exception.CambioCodigoMunicipioException;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.MunicipioNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.MunicipioRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

/**
 * Orden de los bloqueos: siempre primero la provincia y después el municipio, y cada escritura bloquea como mucho uno
 * de cada. La provincia es la que recibe el código o el nombre: así no se puede borrar mientras lo recibe, y las
 * escrituras que podrían repetirlo van en fila. Dos traslados cruzados no se esperan el uno al otro, porque la provincia
 * de origen no se bloquea: perder un municipio nunca impide ni invalida su borrado.
 */
@Service
@Transactional(readOnly = true)
public class MunicipioServiceImpl implements MunicipioService {

	private final MunicipioRepository municipioRepository;
	private final ProvinciaRepository provinciaRepository;
	private final ComunidadRepository comunidadRepository;

	public MunicipioServiceImpl(MunicipioRepository municipioRepository, ProvinciaRepository provinciaRepository,
			ComunidadRepository comunidadRepository) {
		this.municipioRepository = municipioRepository;
		this.provinciaRepository = provinciaRepository;
		this.comunidadRepository = comunidadRepository;
	}

	@Override
	public List<Municipio> listarPorProvincia(CodigoProvincia provincia) {
		if (!provinciaRepository.existe(provincia)) {
			throw new ProvinciaNotFoundException(provincia);
		}
		return municipioRepository.listarPorProvincia(provincia);
	}

	@Override
	public Pagina<MunicipioCompleto> listar(ConsultaMunicipios consulta) {
		if (consulta.comunidad() != null && !comunidadRepository.existe(consulta.comunidad())) {
			throw new ComunidadNotFoundException(consulta.comunidad());
		}
		if (consulta.provincia() != null && !provinciaRepository.existe(consulta.provincia())) {
			throw new ProvinciaNotFoundException(consulta.provincia());
		}
		return municipioRepository.listar(consulta);
	}

	@Override
	public Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo) {
		return municipioRepository.buscarPorCodigo(codigo);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public MunicipioCompleto crear(Municipio municipio) {
		CodigoProvincia provincia = municipio.codigo().provincia();
		if (provinciaRepository.bloquear(provincia).isEmpty()) {
			throw new ProvinciaNotFoundException(provincia);
		}
		comprobarCodigo(municipio.codigo());
		comprobarNombre(municipio, null);
		return municipioRepository.crear(municipio);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public MunicipioCompleto editar(CodigoMunicipio codigo, Municipio municipio) {
		// Se comprueba después de los dos bloqueos: si faltan ambos, se avisa del municipio, que es el que se edita.
		CodigoProvincia destino = municipio.codigo().provincia();
		boolean existeDestino = provinciaRepository.bloquear(destino).isPresent();
		bloquearMunicipio(codigo);
		if (municipio.codigo().equals(codigo)) {
			comprobarNombre(municipio, codigo);
			return municipioRepository.editar(municipio);
		}
		if (destino.equals(codigo.provincia())) {
			throw new CambioCodigoMunicipioException();
		}
		if (!existeDestino) {
			throw new ProvinciaNotFoundException(destino);
		}
		comprobarCodigo(municipio.codigo());
		comprobarNombre(municipio, null);
		return municipioRepository.trasladar(codigo, municipio);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public void borrar(CodigoMunicipio codigo) {
		bloquearMunicipio(codigo);
		municipioRepository.borrar(codigo);
	}

	private void bloquearMunicipio(CodigoMunicipio codigo) {
		if (municipioRepository.bloquear(codigo).isEmpty()) {
			throw new MunicipioNotFoundException(codigo);
		}
	}

	private void comprobarCodigo(CodigoMunicipio codigo) {
		if (municipioRepository.existe(codigo)) {
			throw new ConflictoUnicidadException("codigo", "Ya existe un municipio con ese código");
		}
	}

	private void comprobarNombre(Municipio municipio, CodigoMunicipio excluir) {
		if (municipioRepository.existeNombre(municipio.nombre(), municipio.codigo().provincia(), excluir)) {
			throw new ConflictoUnicidadException("nombre", "Ya existe un municipio con ese nombre");
		}
	}

}
