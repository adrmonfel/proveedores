package es.mestral.proveedores.territorios.internal.domain.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.domain.service.ComunidadService;

@Service
@Transactional(readOnly = true)
public class ComunidadServiceImpl implements ComunidadService {

	private final ComunidadRepository comunidadRepository;

	public ComunidadServiceImpl(ComunidadRepository comunidadRepository) {
		this.comunidadRepository = comunidadRepository;
	}

	@Override
	public List<Comunidad> listar() {
		return comunidadRepository.listar();
	}

}
