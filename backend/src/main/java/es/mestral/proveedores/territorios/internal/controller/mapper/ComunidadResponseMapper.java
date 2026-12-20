package es.mestral.proveedores.territorios.internal.controller.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResponse;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;

@Component
public class ComunidadResponseMapper {

	public ComunidadResponse toResponse(Comunidad comunidad) {
		return new ComunidadResponse(comunidad.codigo().valor(), comunidad.nombre());
	}

}
