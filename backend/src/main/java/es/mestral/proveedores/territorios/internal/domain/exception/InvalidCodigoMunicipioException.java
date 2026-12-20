package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.BusinessException;

public class InvalidCodigoMunicipioException extends BusinessException {

	public InvalidCodigoMunicipioException() {
		super("El código de municipio son cinco cifras");
	}

}
