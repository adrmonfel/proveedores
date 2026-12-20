package es.mestral.proveedores.territorios.internal.controller.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaResponse;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

@Component
public class ProvinciaResponseMapper {

	public ProvinciaResponse toResponse(Provincia provincia) {
		return new ProvinciaResponse(provincia.codigo().valor(), provincia.nombre());
	}

}
