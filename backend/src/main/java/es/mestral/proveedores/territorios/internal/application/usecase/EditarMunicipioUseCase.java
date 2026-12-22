package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Component
public class EditarMunicipioUseCase {

	private final MunicipioService municipioService;

	public EditarMunicipioUseCase(MunicipioService municipioService) {
		this.municipioService = municipioService;
	}

	/** Si el código nuevo es null, el municipio conserva el suyo. Si es de otra provincia, se traslada a ella. */
	public MunicipioCompleto ejecutar(String codigo, String codigoNuevo, String nombre) {
		CodigoMunicipio actual = new CodigoMunicipio(codigo);
		CodigoMunicipio nuevo = codigoNuevo == null ? actual : new CodigoMunicipio(codigoNuevo);
		return municipioService.editar(actual, new Municipio(nuevo, nombre));
	}

}
