package es.mestral.proveedores.territorios.internal.application.usecase;

import java.util.List;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Component
public class ListarMunicipiosUseCase {

	private final MunicipioService municipioService;

	public ListarMunicipiosUseCase(MunicipioService municipioService) {
		this.municipioService = municipioService;
	}

	/** Los de la provincia, ordenados por nombre. Si la provincia no existe, lanza `ProvinciaNotFoundException`. */
	public List<Municipio> ejecutar(String provinciaCodigo) {
		return municipioService.listarPorProvincia(new CodigoProvincia(provinciaCodigo));
	}

}
