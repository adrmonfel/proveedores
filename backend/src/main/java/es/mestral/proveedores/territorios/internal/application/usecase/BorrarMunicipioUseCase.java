package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Component
public class BorrarMunicipioUseCase {

	private final MunicipioService municipioService;

	public BorrarMunicipioUseCase(MunicipioService municipioService) {
		this.municipioService = municipioService;
	}

	public void ejecutar(String codigo) {
		municipioService.borrar(new CodigoMunicipio(codigo));
	}

}
