package es.mestral.proveedores.territorios.internal.application;

import java.util.Optional;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.TerritoriosModule;
import es.mestral.proveedores.territorios.dto.MunicipioResumen;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioConProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Component
public class TerritoriosModuleImpl implements TerritoriosModule {

	private final MunicipioService municipioService;

	public TerritoriosModuleImpl(MunicipioService municipioService) {
		this.municipioService = municipioService;
	}

	@Override
	public Optional<MunicipioResumen> buscarMunicipio(String codigo) {
		return municipioService.buscarPorCodigo(new CodigoMunicipio(codigo)).map(TerritoriosModuleImpl::resumir);
	}

	private static MunicipioResumen resumir(MunicipioConProvincia encontrado) {
		Municipio municipio = encontrado.municipio();
		Provincia provincia = encontrado.provincia();
		return new MunicipioResumen(municipio.codigo().valor(), municipio.nombre(), provincia.codigo().valor(),
				provincia.nombre());
	}

}
