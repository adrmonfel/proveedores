package es.mestral.proveedores.territorios.internal.controller.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioResponse;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;

@Component
public class MunicipioResponseMapper {

	public MunicipioResponse toResponse(Municipio municipio) {
		return new MunicipioResponse(municipio.codigo().valor(), municipio.nombre());
	}

	public MunicipioDetalleResponse toDetalleResponse(MunicipioConProvincia encontrado) {
		Municipio municipio = encontrado.municipio();
		Provincia provincia = encontrado.provincia();
		return new MunicipioDetalleResponse(municipio.codigo().valor(), municipio.nombre(), provincia.codigo().valor(),
				provincia.comunidad().valor());
	}

}
