package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.BusinessException;

public class InvalidNombreTerritorialException extends BusinessException {
	public InvalidNombreTerritorialException(String mensaje) {
		super(mensaje);
	}
}
