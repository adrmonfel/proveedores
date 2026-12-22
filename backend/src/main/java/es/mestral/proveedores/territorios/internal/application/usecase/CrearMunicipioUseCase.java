package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Component
public class CrearMunicipioUseCase {

	private final MunicipioService municipioService;

	public CrearMunicipioUseCase(MunicipioService municipioService) {
		this.municipioService = municipioService;
	}

	/** Su provincia es la de las dos primeras cifras. Si no existe, lanza `ProvinciaNotFoundException`. */
	public MunicipioCompleto ejecutar(String codigo, String nombre) {
		return municipioService.crear(new Municipio(new CodigoMunicipio(codigo), nombre));
	}

}
