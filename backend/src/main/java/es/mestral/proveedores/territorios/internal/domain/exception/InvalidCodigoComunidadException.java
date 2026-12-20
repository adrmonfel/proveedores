package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.BusinessException;

public class InvalidCodigoComunidadException extends BusinessException {

	public InvalidCodigoComunidadException() {
		super("El código de comunidad autónoma son dos cifras");
	}

}
