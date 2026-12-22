package es.mestral.proveedores.territorios.internal.application.usecase;

import java.util.List;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;
import es.mestral.proveedores.territorios.internal.domain.service.ProvinciaService;

@Component
public class ListarProvinciasConRecuentoUseCase {

	private final ProvinciaService provinciaService;

	public ListarProvinciasConRecuentoUseCase(ProvinciaService provinciaService) {
		this.provinciaService = provinciaService;
	}

	/**
	 * Todas, o las de la comunidad si no es null, ordenadas por nombre INE. Si la comunidad no existe, lanza
	 * `ComunidadNotFoundException`.
	 */
	public List<ProvinciaConRecuento> ejecutar(String comunidadCodigo) {
		return provinciaService.listarConRecuento(
				comunidadCodigo == null ? null : new CodigoComunidad(comunidadCodigo));
	}

}
