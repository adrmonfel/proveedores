package es.mestral.proveedores.territorios.internal.domain.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import es.mestral.proveedores.comun.ConflictoDependenciasException;
import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.territorios.internal.domain.exception.ComunidadNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;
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
	public List<ComunidadConRecuentos> listar() {
		return comunidadRepository.listar();
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public ComunidadConRecuentos crear(Comunidad comunidad) {
		if (comunidadRepository.existe(comunidad.codigo())) {
			throw new ConflictoUnicidadException("codigo", "Ya existe una comunidad autónoma con ese código");
		}
		comprobarNombre(comunidad.nombre(), null);
		return comunidadRepository.crear(comunidad);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public ComunidadConRecuentos editar(Comunidad comunidad) {
		bloquearComunidad(comunidad.codigo());
		comprobarNombre(comunidad.nombre(), comunidad.codigo());
		return comunidadRepository.editar(comunidad);
	}

	@Override
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public void borrar(CodigoComunidad codigo) {
		Comunidad comunidad = bloquearComunidad(codigo);
		long provincias = comunidadRepository.contarProvincias(codigo);
		if (provincias > 0) {
			String dependientes = provincias == 1 ? "1 provincia" : provincias + " provincias";
			throw new ConflictoDependenciasException("provincias", provincias,
					comunidad.nombre() + " no se puede borrar porque tiene " + dependientes);
		}
		comunidadRepository.borrar(codigo);
	}

	private Comunidad bloquearComunidad(CodigoComunidad codigo) {
		return comunidadRepository.bloquear(codigo).orElseThrow(() -> new ComunidadNotFoundException(codigo));
	}

	private void comprobarNombre(String nombre, CodigoComunidad excluir) {
		if (comunidadRepository.existeNombre(nombre, excluir)) {
			throw new ConflictoUnicidadException("nombre", "Ya existe una comunidad autónoma con ese nombre");
		}
	}
}
