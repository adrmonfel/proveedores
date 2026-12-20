package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.ResourceNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;

public class ProvinciaNotFoundException extends ResourceNotFoundException {

	public ProvinciaNotFoundException(CodigoProvincia codigo) {
		super("No existe ninguna provincia con el código " + codigo.valor());
	}

}
