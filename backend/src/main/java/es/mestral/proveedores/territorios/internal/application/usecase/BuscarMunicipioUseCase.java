package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.exception.MunicipioNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Component
public class BuscarMunicipioUseCase {

	private final MunicipioService municipioService;

	public BuscarMunicipioUseCase(MunicipioService municipioService) {
		this.municipioService = municipioService;
	}

	/** El municipio y su provincia. Si el municipio no existe, lanza `MunicipioNotFoundException`. */
	public MunicipioConProvincia ejecutar(String municipioCodigo) {
		CodigoMunicipio codigo = new CodigoMunicipio(municipioCodigo);
		return municipioService.buscarPorCodigo(codigo).orElseThrow(() -> new MunicipioNotFoundException(codigo));
	}

}
