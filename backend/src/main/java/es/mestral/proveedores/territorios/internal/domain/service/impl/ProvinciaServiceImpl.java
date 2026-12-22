package es.mestral.proveedores.territorios.internal.domain.service.impl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import es.mestral.proveedores.comun.ConflictoDependenciasException;
import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.exception.ProvinciaNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;
import es.mestral.proveedores.territorios.internal.domain.repository.ComunidadRepository;
import es.mestral.proveedores.territorios.internal.domain.repository.ProvinciaRepository;
import es.mestral.proveedores.territorios.internal.domain.service.ProvinciaService;

/**
 * Orden de los bloqueos: siempre primero la comunidad y después la provincia. Así dos escrituras no se esperan la una
 * a la otra, y la comunidad de destino no se puede borrar mientras recibe la provincia.
 */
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

	@Override
	public List<ProvinciaConRecuento> listarConRecuento(CodigoComunidad comunidad) {
		if (comunidad != null && !comunidadRepository.existe(comunidad)) {
			throw new ComunidadNotFoundException(comunidad);
		}
		return provinciaRepository.listarConRecuento(comunidad);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public ProvinciaConRecuento crear(Provincia provincia) {
		if (comunidadRepository.bloquear(provincia.comunidad()).isEmpty()) {
			throw new ComunidadNotFoundException(provincia.comunidad());
		}
		if (provinciaRepository.existe(provincia.codigo())) {
			throw new ConflictoUnicidadException("codigo", "Ya existe una provincia con ese código");
		}
		comprobarNombre(provincia.nombre(), null);
		return provinciaRepository.crear(provincia);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public ProvinciaConRecuento editar(Provincia provincia) {
		// Se comprueban después de los dos bloqueos: si faltan ambas, se avisa de la provincia, que es la que se edita.
		// La comunidad de origen no se bloquea, porque perder una provincia nunca impide ni invalida su borrado.
		Optional<Comunidad> destino = comunidadRepository.bloquear(provincia.comunidad());
		bloquearProvincia(provincia.codigo());
		if (destino.isEmpty()) {
			throw new ComunidadNotFoundException(provincia.comunidad());
		}
		comprobarNombre(provincia.nombre(), provincia.codigo());
		return provinciaRepository.editar(provincia);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public void borrar(CodigoProvincia codigo) {
		Provincia provincia = bloquearProvincia(codigo);
		long municipios = provinciaRepository.contarMunicipios(codigo);
		if (municipios > 0) {
			String dependientes = municipios == 1 ? "1 municipio" : municipios + " municipios";
			throw new ConflictoDependenciasException("municipios", municipios,
					provincia.nombre() + " no se puede borrar porque tiene " + dependientes);
		}
		provinciaRepository.borrar(codigo);
	}

	private Provincia bloquearProvincia(CodigoProvincia codigo) {
		return provinciaRepository.bloquear(codigo).orElseThrow(() -> new ProvinciaNotFoundException(codigo));
	}

	private void comprobarNombre(String nombre, CodigoProvincia excluir) {
		if (provinciaRepository.existeNombre(nombre, excluir)) {
			throw new ConflictoUnicidadException("nombre", "Ya existe una provincia con ese nombre");
		}
	}

}
