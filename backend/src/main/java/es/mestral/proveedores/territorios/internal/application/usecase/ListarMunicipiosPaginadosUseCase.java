package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.comun.Pagina;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.ConsultaMunicipios;
import es.mestral.proveedores.territorios.internal.domain.model.MunicipioCompleto;
import es.mestral.proveedores.territorios.internal.domain.service.MunicipioService;

@Component
public class ListarMunicipiosPaginadosUseCase {

	private final MunicipioService municipioService;

	public ListarMunicipiosPaginadosUseCase(MunicipioService municipioService) {
		this.municipioService = municipioService;
	}

	/**
	 * La página de los municipios que cumplen la búsqueda y los filtros que no son null, ordenados por nombre INE. Si
	 * la comunidad o la provincia no existe, lanza `ComunidadNotFoundException` o `ProvinciaNotFoundException`.
	 */
	public Pagina<MunicipioCompleto> ejecutar(String busqueda, String comunidadCodigo, String provinciaCodigo,
			int pagina) {
		return municipioService.listar(new ConsultaMunicipios(busqueda,
				comunidadCodigo == null ? null : new CodigoComunidad(comunidadCodigo),
				provinciaCodigo == null ? null : new CodigoProvincia(provinciaCodigo), pagina));
	}

}
