package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.ResourceNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;

public class ComunidadNotFoundException extends ResourceNotFoundException {

	public ComunidadNotFoundException(CodigoComunidad codigo) {
		super("No existe ninguna comunidad autónoma con el código " + codigo.valor());
	}

}
