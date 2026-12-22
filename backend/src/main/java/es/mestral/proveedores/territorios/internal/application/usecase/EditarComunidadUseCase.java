package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;
import es.mestral.proveedores.territorios.internal.domain.service.ComunidadService;

@Component
public class EditarComunidadUseCase {
	private final ComunidadService comunidadService;

	public EditarComunidadUseCase(ComunidadService comunidadService) {
		this.comunidadService = comunidadService;
	}

	public ComunidadConRecuentos ejecutar(String codigo, String nombre) {
		return comunidadService.editar(new Comunidad(new CodigoComunidad(codigo), nombre));
	}
}
