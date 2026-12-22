package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.service.ProvinciaService;

@Component
public class BorrarProvinciaUseCase {

	private final ProvinciaService provinciaService;

	public BorrarProvinciaUseCase(ProvinciaService provinciaService) {
		this.provinciaService = provinciaService;
	}

	public void ejecutar(String codigo) {
		provinciaService.borrar(new CodigoProvincia(codigo));
	}

}
