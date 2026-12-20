package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.ResourceNotFoundException;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;

public class MunicipioNotFoundException extends ResourceNotFoundException {

	public MunicipioNotFoundException(CodigoMunicipio codigo) {
		super("No existe ningún municipio con el código " + codigo.valor());
	}

}
