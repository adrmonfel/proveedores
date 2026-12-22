package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;
import es.mestral.proveedores.territorios.internal.domain.service.ProvinciaService;

@Component
public class EditarProvinciaUseCase {

	private final ProvinciaService provinciaService;

	public EditarProvinciaUseCase(ProvinciaService provinciaService) {
		this.provinciaService = provinciaService;
	}

	public ProvinciaConRecuento ejecutar(String codigo, String nombre, String comunidadCodigo) {
		return provinciaService.editar(
				new Provincia(new CodigoProvincia(codigo), nombre, new CodigoComunidad(comunidadCodigo)));
	}

}
