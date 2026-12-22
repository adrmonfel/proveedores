package es.mestral.proveedores.territorios.internal.controller.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResumenResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaResponse;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;

@Component
public class ProvinciaResponseMapper {

	public ProvinciaResponse toResponse(Provincia provincia) {
		return new ProvinciaResponse(provincia.codigo().valor(), provincia.nombre());
	}

	public ProvinciaDetalleResponse toDetalleResponse(ProvinciaConRecuento recuento) {
		Provincia provincia = recuento.provincia();
		Comunidad comunidad = recuento.comunidad();
		return new ProvinciaDetalleResponse(provincia.codigo().valor(), provincia.nombre(),
				new ComunidadResumenResponse(comunidad.codigo().valor(), comunidad.nombre()), recuento.municipios());
	}

}
