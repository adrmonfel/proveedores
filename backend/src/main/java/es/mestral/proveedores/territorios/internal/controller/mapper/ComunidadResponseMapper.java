package es.mestral.proveedores.territorios.internal.controller.mapper;

import org.springframework.stereotype.Component;
import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResponse;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;

@Component
public class ComunidadResponseMapper {
	public ComunidadResponse toResponse(ComunidadConRecuentos recuento) {
		Comunidad comunidad = recuento.comunidad();
		return new ComunidadResponse(comunidad.codigo().valor(), comunidad.nombre(), recuento.provincias(), recuento.municipios());
	}
}
