package es.mestral.proveedores.territorios.internal.controller.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.controller.dto.ComunidadResumenResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioCompletoResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioDetalleResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.MunicipioResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.PaginaMunicipiosResponse;
import es.mestral.proveedores.territorios.internal.controller.dto.ProvinciaResponse;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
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

	public MunicipioCompletoResponse toCompletoResponse(MunicipioCompleto completo) {
		Municipio municipio = completo.municipio();
		Provincia provincia = completo.provincia();
		Comunidad comunidad = completo.comunidad();
		return new MunicipioCompletoResponse(municipio.codigo().valor(), municipio.nombre(),
				new ProvinciaResponse(provincia.codigo().valor(), provincia.nombre()),
				new ComunidadResumenResponse(comunidad.codigo().valor(), comunidad.nombre()));
	}

	public PaginaMunicipiosResponse toPaginaResponse(Pagina<MunicipioCompleto> pagina) {
		return new PaginaMunicipiosResponse(pagina.elementos().stream().map(this::toCompletoResponse).toList(),
				pagina.total(), pagina.pagina(), pagina.tamano());
	}

}
