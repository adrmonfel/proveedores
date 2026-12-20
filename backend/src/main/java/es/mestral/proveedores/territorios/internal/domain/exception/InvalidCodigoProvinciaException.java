package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.BusinessException;

public class InvalidCodigoProvinciaException extends BusinessException {

	public InvalidCodigoProvinciaException() {
		super("El código de provincia son dos cifras");
	}

}
