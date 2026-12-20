package es.mestral.proveedores.territorios.internal.domain.service.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.repository.MunicipioRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Service
@Transactional(readOnly = true)
public class MunicipioServiceImpl implements MunicipioService {

	private final MunicipioRepository municipioRepository;
	private final ProvinciaRepository provinciaRepository;

	public MunicipioServiceImpl(MunicipioRepository municipioRepository, ProvinciaRepository provinciaRepository) {
		this.municipioRepository = municipioRepository;
		this.provinciaRepository = provinciaRepository;
	}

	@Override
	public List<Municipio> listarPorProvincia(CodigoProvincia provincia) {
		if (!provinciaRepository.existe(provincia)) {
			throw new ProvinciaNotFoundException(provincia);
		}
		return municipioRepository.listarPorProvincia(provincia);
	}

	@Override
	public Optional<MunicipioConProvincia> buscarPorCodigo(CodigoMunicipio codigo) {
		return municipioRepository.buscarPorCodigo(codigo);
	}

}
