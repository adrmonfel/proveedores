package es.mestral.proveedores.territorios.internal.domain.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;
import es.mestral.proveedores.territorios.internal.domain.service.ProvinciaService;

@Service
@Transactional(readOnly = true)
public class ProvinciaServiceImpl implements ProvinciaService {

	private final ProvinciaRepository provinciaRepository;
	private final ComunidadRepository comunidadRepository;

	public ProvinciaServiceImpl(ProvinciaRepository provinciaRepository, ComunidadRepository comunidadRepository) {
		this.provinciaRepository = provinciaRepository;
		this.comunidadRepository = comunidadRepository;
	}

	@Override
	public List<Provincia> listarPorComunidad(CodigoComunidad comunidad) {
		if (!comunidadRepository.existe(comunidad)) {
			throw new ComunidadNotFoundException(comunidad);
		}
		return provinciaRepository.listarPorComunidad(comunidad);
	}

}
