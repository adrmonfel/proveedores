package es.mestral.proveedores.territorios.internal.application.usecase;

import java.util.List;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.service.ProvinciaService;

@Component
public class ListarProvinciasUseCase {

	private final ProvinciaService provinciaService;

	public ListarProvinciasUseCase(ProvinciaService provinciaService) {
		this.provinciaService = provinciaService;
	}

	/** Las de la comunidad, ordenadas por nombre. Si la comunidad no existe, lanza `ComunidadNotFoundException`. */
	public List<Provincia> ejecutar(String comunidadCodigo) {
		return provinciaService.listarPorComunidad(new CodigoComunidad(comunidadCodigo));
	}

}
