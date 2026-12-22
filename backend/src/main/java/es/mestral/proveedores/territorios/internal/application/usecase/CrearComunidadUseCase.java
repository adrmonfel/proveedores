package es.mestral.proveedores.territorios.internal.application.usecase;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;
import es.mestral.proveedores.territorios.internal.domain.service.ComunidadService;

@Component
public class CrearComunidadUseCase {
	private final ComunidadService comunidadService;

	public CrearComunidadUseCase(ComunidadService comunidadService) {
		this.comunidadService = comunidadService;
	}

	public ComunidadConRecuentos ejecutar(String codigo, String nombre) {
		return comunidadService.crear(new Comunidad(new CodigoComunidad(codigo), nombre));
	}
}
